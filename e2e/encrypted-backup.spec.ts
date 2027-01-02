import { expect, test, type Browser, type Page } from '@playwright/test';
import { readFile } from 'node:fs/promises';
import {
	answer,
	button,
	card,
	errorMessages,
	messages,
	seed,
	storedNotes,
	useSettings
} from './helpers.ts';

interface Saved {
	name: string;
	mimeType: string;
	buffer: Buffer;
}

async function download(page: Page, name: string): Promise<Saved> {
	const waiting = page.waitForEvent('download');
	await button(page, name).click();
	const file = await waiting;
	return {
		name: file.suggestedFilename(),
		mimeType: name === 'Picture' ? 'image/png' : 'application/octet-stream',
		buffer: await readFile(await file.path())
	};
}

async function choose(page: Page, name: string, files: Saved | Saved[]) {
	const chooser = page.waitForEvent('filechooser');
	await button(page, name).click();
	await (await chooser).setFiles(files);
}

const reader = (page: Page) => page.getByRole('dialog', { name: 'This backup is encrypted' });
interface StoredCard {
	code: string;
	used: boolean;
}

const storedCards = (page: Page) =>
	page.evaluate(
		() =>
			(
				JSON.parse(localStorage.getItem('dominikcz/memo:settings') ?? '{}') as {
					keyCards?: StoredCard[];
				}
			).keyCards ?? []
	);
const storedKey = async (page: Page) => (await storedCards(page)).at(0)?.code ?? null;

/** The number of the card in use, as the settings show it. */
const numberInUse = async (page: Page) =>
	/[0-9A-Z]{4}-[0-9A-Z]{4}/.exec(
		(await page.getByText(/^Key card .* will open this backup$/).textContent()) ?? ''
	)![0];

const warning = (page: Page) =>
	page.getByRole('alertdialog', { name: 'You may lose access to your old backups' });
const codeBox = (page: Page, number: number) =>
	page.getByRole('textbox', { name: `Group ${number} of 14` });

async function otherDevice(browser: Browser, baseURL: string | undefined) {
	const context = await browser.newContext({ baseURL });
	const page = await context.newPage();
	await useSettings(page, {});
	await page.goto('./');
	return page;
}

/** The same device after its data were cleared. */
async function clearDevice(page: Page) {
	await page.evaluate(() => void indexedDB.deleteDatabase('dominikcz/memo'));
	await page.goto('./');
	await button(page, 'Or import a backup').waitFor();
}

/** Makes a key card and a backup on a device with one note. */
async function backUp(page: Page) {
	await seed(page, [{ title: 'Secret plan', body: 'Buy a boat' }]);
	await page.getByRole('link', { name: 'Settings' }).click();
	await button(page, 'Create a key card').click();
	const picture = await download(page, 'Picture');
	await expect(page.getByRole('dialog').getByRole('status')).toContainText(picture.name);
	await button(page, 'I’ve stored it safely').click();
	const backup = await download(page, 'Save an encrypted backup');
	return { picture, backup, code: (await storedKey(page))! };
}

test.describe('Encrypted backup', () => {
	// Written again by every load, so a reload also makes the device forget its key card.
	test.beforeEach(({ page }) => useSettings(page, {}));

	test('opens on another device with the picture of the card, which is then used there too', async ({
		page,
		browser,
		baseURL
	}) => {
		const { picture, backup, code } = await backUp(page);
		expect(picture.name).toMatch(/^memo-key-card-[0-9A-Z]{4}-[0-9A-Z]{4}\.png$/);
		expect(backup.name).toMatch(/^memo-backup-\d{4}-\d{2}-\d{2}\.memo$/);
		expect(backup.buffer.includes('Secret')).toBe(false);
		expect(backup.buffer.includes(code)).toBe(false);
		await expect(page.getByText('Last backup: never')).toHaveCount(0);

		const other = await otherDevice(browser, baseURL);
		// The name does not matter, as mail programs may change it.
		await choose(other, 'Or import a backup', { ...backup, name: 'attachment.bin' });
		await expect(reader(other)).toContainText('opens “attachment.bin”');
		await choose(other, 'Choose a file with the card', picture);
		await answer(other, 'Restore settings');

		await expect(card(other, 'Secret plan')).toContainText('Buy a boat');
		expect(await storedKey(other)).toBe(code);
		await other.context().close();
	});

	test('the code can be typed, and mistakes and other cards are explained', async ({ page }) => {
		const { backup, code } = await backUp(page);
		await clearDevice(page);
		await choose(page, 'Or import a backup', backup);

		await expect(codeBox(page, 1)).toHaveCount(0);
		await button(page, 'Enter the code manually').click();
		const wrong = code.slice(0, -1) + (code.endsWith('7') ? '8' : '7');
		// Typing goes on from one box to the next.
		await codeBox(page, 1).click();
		await page.keyboard.type(wrong.toLowerCase());
		await expect(codeBox(page, 14)).toHaveValue(wrong.slice(-4));
		await page.keyboard.press('Enter');
		await expect(reader(page).getByRole('alert')).toContainText('isn’t a valid key card code');
		await codeBox(page, 1).fill('000G40R40M30E209185GR38E1W8124GK2GAHC5RR34D1P70X3RFT2M57');
		await button(page, 'Use the code').click();
		await expect(reader(page).getByRole('alert')).toContainText('This is key card 7YT8-8JH1');
		await codeBox(page, 1).fill(code.replace(/.{4}(?=.)/g, '$&-'));
		await button(page, 'Use the code').click();

		await answer(page, 'Notes only');
		await expect(card(page, 'Secret plan')).toBeVisible();
		// Nothing but the notes was asked for.
		expect(await storedKey(page)).toBeNull();
	});

	test('another card with the same number is told from a damaged file', async ({ page }) => {
		const { backup } = await backUp(page);
		const number = await numberInUse(page);
		await clearDevice(page);
		const text = backup.buffer.toString('latin1').replace(number, '7YT8-8JH1');
		await choose(page, 'Or import a backup', { ...backup, buffer: Buffer.from(text, 'latin1') });
		await button(page, 'Enter the code manually').click();
		await codeBox(page, 1).fill('000G40R40M30E209185GR38E1W8124GK2GAHC5RR34D1P70X3RFT2M57');
		await button(page, 'Use the code').click();
		await expect(reader(page).getByRole('alert')).toContainText(
			'has the right number but won’t open this backup'
		);
	});

	test('the card can be shown to the camera', async ({ page }) => {
		const { picture, backup, code } = await backUp(page);
		await clearDevice(page);
		await page.evaluate(async (base64) => {
			const image = new Image();
			image.src = `data:image/png;base64,${base64}`;
			await image.decode();
			// As held in a hand: small, at an angle, on something dark.
			const canvas = Object.assign(document.createElement('canvas'), { width: 1280, height: 720 });
			const context = canvas.getContext('2d')!;
			const draw = () => {
				context.resetTransform();
				context.fillStyle = '#443322';
				context.fillRect(0, 0, 1280, 720);
				context.translate(640, 360);
				context.rotate(0.2);
				context.drawImage(image, -230, -320, 460, (460 * image.height) / image.width);
			};
			draw();
			setInterval(draw, 50);
			navigator.mediaDevices.getUserMedia = () => Promise.resolve(canvas.captureStream(20));
		}, picture.buffer.toString('base64'));

		await choose(page, 'Or import a backup', backup);
		await button(page, 'Scan with the camera').click();
		await answer(page, 'Restore settings');
		await expect(card(page, 'Secret plan')).toBeVisible();
		expect(await storedKey(page)).toBe(code);
	});

	test('a damaged backup is reported, and closing the question imports nothing', async ({
		page
	}) => {
		const { backup } = await backUp(page);
		await choose(page, 'Import files', { ...backup, buffer: backup.buffer.subarray(0, -1) });
		await expect(errorMessages(page)).toContainText('damaged, or not complete');

		await clearDevice(page);
		await choose(page, 'Or import a backup', backup);
		await reader(page).waitFor();
		await page.keyboard.press('Escape');
		await expect(reader(page)).toHaveCount(0);
		await expect(button(page, 'Or import a backup')).toBeEnabled();
		expect(await storedNotes(page)).toEqual([]);
	});

	test('the card opens a backup as a text file, dropped or pasted too', async ({ page }) => {
		const { backup, code } = await backUp(page);
		await button(page, 'Show the key card').click();
		const text = await download(page, 'Text');
		expect(text.name).toMatch(/^memo-key-card-.*\.txt$/);
		// The message goes away by itself.
		await expect(page.getByRole('dialog').getByRole('status')).toHaveText('', { timeout: 10_000 });
		await button(page, 'Close').click();
		await clearDevice(page);

		await choose(page, 'Or import a backup', backup);
		const give = (type: 'paste' | 'drop', content: string) =>
			reader(page).evaluate(
				(dialog, [type, content]) => {
					const data = new DataTransfer();
					data.items.add(new File([content], 'card.txt', { type: 'text/plain' }));
					const options = { bubbles: true, cancelable: true };
					// Firefox empties the data given to a paste event made by a script, not by the user.
					const paste = new ClipboardEvent('paste', options);
					Object.defineProperty(paste, 'clipboardData', { value: data });
					const drop = new DragEvent('drop', { ...options, dataTransfer: data });
					dialog.dispatchEvent(type === 'paste' ? paste : drop);
				},
				[type, content]
			);
		await give('paste', 'Nothing of the kind');
		await expect(reader(page).getByRole('alert')).toContainText('No key card found');
		await give('drop', text.buffer.toString());
		await answer(page, 'Restore settings');
		await expect(card(page, 'Secret plan')).toBeVisible();
		expect(await storedKey(page)).toBe(code);
	});

	test('the card alone is printed', async ({ page }) => {
		await page.goto('./settings');
		await page.evaluate(() => {
			window.print = () => document.body.setAttribute('data-printed', '');
		});
		await button(page, 'Create a key card').click();
		await button(page, 'Print the card').click();
		await expect(page.locator('body[data-printed]')).toBeAttached();
		const sheet = page.locator('body > .print-sheet');
		await expect(sheet).toBeHidden();
		await page.emulateMedia({ media: 'print' });
		await expect(sheet).toBeVisible();
		await expect(page.getByRole('heading', { name: 'Settings' })).toBeHidden();
		await expect(page.getByRole('dialog')).toBeHidden();
	});

	test('the page does not scroll under a dialog', async ({ page }) => {
		await page.setViewportSize({ width: 390, height: 640 });
		await page.goto('./settings');
		const create = button(page, 'Create a key card');
		await create.scrollIntoViewIfNeeded();
		const before = await page.evaluate(() => scrollY);
		await create.click();
		await page.getByRole('dialog').waitFor();
		// Beside the dialog, on the dimmed page.
		await page.mouse.move(4, 320);
		await page.mouse.wheel(0, 600);
		await page.waitForTimeout(300);
		expect(await page.evaluate(() => scrollY)).toBe(before);

		await button(page, 'Cancel').click();
		await page.mouse.wheel(0, -200);
		await expect.poll(() => page.evaluate(() => scrollY)).toBeLessThan(before);
	});

	test('a card without backups is replaced with no questions', async ({ page }) => {
		await page.goto('./settings');
		await button(page, 'Create a key card').click();
		await button(page, 'Cancel').click();
		expect(await storedCards(page)).toEqual([]);

		await button(page, 'Create a key card').click();
		await button(page, 'I’ve stored it safely').click();
		const first = await numberInUse(page);
		await button(page, 'Make a new card').click();
		await page.getByRole('dialog', { name: 'Your new key card' }).waitFor();
		await button(page, 'I’ve stored it safely').click();
		await expect(page.getByText(first)).toHaveCount(0);
		expect(await storedCards(page)).toMatchObject([{ used: false }]);
	});

	test('replacing a card with backups takes its number, and the old one stays at hand', async ({
		page
	}) => {
		const { backup, code } = await backUp(page);
		const first = await numberInUse(page);
		await button(page, 'Make a new card').click();
		await expect(warning(page)).toContainText('won’t open existing backups');
		const agree = warning(page).getByRole('button', { name: 'Make a new card' });
		await expect(agree).toBeDisabled();
		await warning(page).getByRole('textbox').fill('AAAA-AAAA');
		await page.keyboard.press('Enter');
		await expect(agree).toBeDisabled();
		await warning(page).getByRole('textbox').fill(first.toLowerCase().replace('-', ' '));
		await agree.click();
		// Nothing has changed until the new card is put away.
		expect(await storedKey(page)).toBe(code);
		await button(page, 'I’ve stored it safely').click();
		await expect.poll(() => storedKey(page)).not.toBe(code);

		await page.getByText('Previous cards').click();
		await button(page, first).click();
		await expect(page.getByRole('dialog', { name: 'Key card' })).toBeVisible();
		await button(page, 'Close').click();
		// The backup opens by itself, and the note is here already.
		await choose(page, 'Import files', backup);
		await answer(page, 'Notes only');
		await expect(messages(page).filter({ hasText: 'Skipped 1 note' })).toBeVisible();
	});

	test('a card from elsewhere takes the place of the one in use after the same warning', async ({
		page
	}) => {
		const { code } = await backUp(page);
		const file = (text: string) => ({
			name: 'card.txt',
			mimeType: 'text/plain',
			buffer: Buffer.from(text)
		});
		await button(page, 'Use a different card').click();
		await choose(page, 'Choose a file with the card', file(code));
		await expect(page.getByRole('dialog').getByRole('alert')).toContainText('in use already');
		await choose(
			page,
			'Choose a file with the card',
			file('000G40R40M30E209185GR38E1W8124GK2GAHC5RR34D1P70X3RFT2M57')
		);
		await expect(warning(page)).toContainText('Key card 7YT8-8JH1 will be used from now on');
		await warning(page)
			.getByRole('textbox')
			.fill(await numberInUse(page));
		await button(page, 'Change the card').click();

		expect(await storedCards(page)).toEqual([
			{ code: '000G40R40M30E209185GR38E1W8124GK2GAHC5RR34D1P70X3RFT2M57', used: true },
			{ code, used: true }
		]);
		expect(await numberInUse(page)).toBe('7YT8-8JH1');
	});
});
