import { expect, test, type Page } from '@playwright/test';
import {
	button,
	card,
	clickIn,
	editor,
	open,
	save,
	seed,
	startNote,
	storedAttachments,
	storedNotes,
	title
} from './helpers.ts';

const bodyOf = async (page: Page) => (await storedNotes(page))[0].body;
const tasks = (page: Page) => editor(page).locator('li[data-type="taskItem"]');
const bold = (page: Page) => button(page, 'Bold');

test.describe('Editor', () => {
	test('Bold stays inactive after start, hover, click and double-click', async ({ page }) => {
		await startNote(page);
		await expect(bold(page)).toHaveAttribute('aria-pressed', 'false');
		await bold(page).hover();
		await expect(bold(page)).toHaveAttribute('aria-pressed', 'false');

		await editor(page).click({ position: { x: 200, y: 150 } });
		await page.keyboard.type('plain word');
		await expect(bold(page)).toHaveAttribute('aria-pressed', 'false');

		await editor(page).getByText('plain word').dblclick();
		await expect(bold(page)).toHaveAttribute('aria-pressed', 'false');
		await expect(button(page, 'Italic')).toHaveAttribute('aria-pressed', 'false');
		await expect(editor(page).locator('strong, em')).toHaveCount(0);
	});

	test('a formatting button applies to the selection and keeps it', async ({ page }) => {
		await startNote(page);
		await title(page).fill('Format');
		await clickIn(editor(page));
		await page.keyboard.type('strong');
		await page.keyboard.press('Shift+Home');
		await bold(page).click();

		await expect(bold(page)).toHaveAttribute('aria-pressed', 'true');
		await button(page, 'Italic').click();
		await expect(button(page, 'Italic')).toHaveAttribute('aria-pressed', 'true');
		await save(page);
		expect(await bodyOf(page)).toBe('**_strong_**');
	});

	test('a table is saved as Markdown, not HTML', async ({ page }) => {
		await startNote(page);
		await title(page).fill('Table');
		await clickIn(editor(page));
		await button(page, 'Insert table').click();
		await page.keyboard.type('Name');
		await page.keyboard.press('Tab');
		await page.keyboard.type('Quantity');
		await button(page, 'Add column').click();
		await page.keyboard.press('ArrowDown');
		await button(page, 'Delete row').click();
		await button(page, 'Add row').click();
		await save(page);

		const body = await bodyOf(page);
		expect(body).toMatch(/^\| Name \| Quantity \|/);
		expect(body).not.toContain('<');
		await expect(card(page, 'Table')).toContainText('Name · Quantity');
		await open(page, 'Table');
		await expect(editor(page).locator('th')).toHaveCount(3);
		await expect(editor(page).locator('tr')).toHaveCount(3);
	});

	test('raw HTML from the content is not executed', async ({ page }) => {
		const html =
			'<img src="x" onerror="window.__xss = 1">\n\na <script>window.__xss = 2</script> b';
		await seed(page, [{ title: 'Attack', body: html }]);
		await open(page, 'Attack');

		await expect(editor(page)).toContainText('onerror');
		await expect(editor(page).locator('img[src="x"], script')).toHaveCount(0);
		expect(await page.evaluate(() => '__xss' in window)).toBe(false);
	});

	test('advanced options are collapsed by default', async ({ page }) => {
		await startNote(page);

		await expect(button(page, 'Advanced')).toHaveAttribute('aria-expanded', 'false');
		await expect(page.getByRole('checkbox', { name: 'Important note' })).toBeHidden();
	});

	test('user sets a label, importance and due date, and the section opens by itself', async ({
		page
	}) => {
		await startNote(page);
		await title(page).fill('Meeting');
		await button(page, 'Advanced').click();
		await page.getByRole('textbox', { name: 'New label' }).fill('Work');
		await page.keyboard.press('Enter');
		await page.getByRole('checkbox', { name: 'Important note' }).check();
		await page.getByLabel('Reminder').fill('2027-01-15T09:30');
		await page.getByRole('radio', { name: 'green' }).check({ force: true });
		await save(page);

		const meetingCard = card(page, 'Meeting');
		await expect(meetingCard.getByRole('img', { name: 'important note' })).toBeVisible();
		await expect(meetingCard.getByRole('img', { name: 'color green' })).toBeVisible();
		await expect(meetingCard).toContainText('09:30');
		await expect(meetingCard).toContainText('Work');

		await open(page, 'Meeting');
		await expect(button(page, 'Advanced')).toHaveAttribute('aria-expanded', 'true');
		await expect(page.getByLabel('Reminder')).toHaveValue('2027-01-15T09:30');
	});
});

test.describe('TODO list', () => {
	test('creates tasks and subtasks, and the card does not show subtasks', async ({ page }) => {
		await startNote(page, 'TODO list');
		await title(page).fill('Shopping');
		await clickIn(tasks(page).locator('p'));
		await page.keyboard.type('Store');
		await page.keyboard.press('Enter');
		await page.keyboard.press('Tab');
		await page.keyboard.type('Milk');
		await page.keyboard.press('Enter');
		await page.keyboard.press('Shift+Tab');
		await page.keyboard.type('Post office');
		await save(page);

		expect(await bodyOf(page)).toBe('- [ ] Store\n  - [ ] Milk\n- [ ] Post office');
		await expect(card(page, 'Shopping')).toContainText('Store');
		await expect(card(page, 'Shopping')).not.toContainText('Milk');
		await open(page, 'Shopping');
		await expect(tasks(page).locator('li[data-type="taskItem"]')).toContainText('Milk');
	});

	test('an empty item stays a checkbox after saving and reopening', async ({ page }) => {
		await startNote(page, 'TODO list');
		await title(page).fill('Empty');
		await clickIn(tasks(page).locator('p'));
		await page.keyboard.type('A');
		await page.keyboard.press('Enter');
		await save(page);
		await open(page, 'Empty');

		await expect(tasks(page).getByRole('checkbox')).toHaveCount(2);
		await expect(editor(page)).not.toContainText('[ ]');
	});

	test('task importance does not change note importance and has a single star', async ({
		page
	}) => {
		await startNote(page, 'TODO list');
		await title(page).fill('Stars');
		await clickIn(tasks(page).locator('p'));
		await page.keyboard.type('Urgent');
		await button(page, 'Important task').click();
		await save(page);

		const starsCard = card(page, 'Stars');
		await expect(starsCard.getByRole('img', { name: 'important', exact: true })).toHaveCount(1);
		await expect(starsCard.getByRole('img', { name: 'important note' })).toHaveCount(0);
		await expect(starsCard).not.toContainText('★');

		await open(page, 'Stars');
		await expect(tasks(page).getByRole('img', { name: 'Important task' })).toHaveCount(1);
		await expect(tasks(page)).not.toContainText('★');
		await clickIn(tasks(page).locator('p'));
		await page.keyboard.press('End');
		await page.keyboard.type('!');
		await save(page);
		expect((await storedNotes(page))[0]).toMatchObject({
			body: '- [ ] ★ Urgent!',
			important: false
		});
	});

	test('a subtask star does not mark the parent task', async ({ page }) => {
		await seed(page, [{ title: 'Tree', type: 'todo', body: '- [ ] parent\n  - [ ] child' }]);
		await open(page, 'Tree');
		await clickIn(editor(page).getByText('child'));
		await button(page, 'Important task').click();
		await save(page);

		expect(await bodyOf(page)).toBe('- [ ] parent\n  - [ ] ★ child');
	});

	test('user sets a task due date and the card does not show the marker', async ({ page }) => {
		await seed(page, [{ title: 'Deadlines', type: 'todo', body: '- [ ] Submit' }]);
		await open(page, 'Deadlines');
		await clickIn(editor(page).getByText('Submit'));
		await button(page, 'Task due date').click();
		await page.locator('.reminder-panel input').fill('2027-01-15T09:30');
		await button(page, 'Set').click();
		await expect(tasks(page)).toContainText('09:30');
		await save(page);

		expect(await bodyOf(page)).toBe('- [ ] Submit [remind:2027-01-15 09:30]');
		await expect(card(page, 'Deadlines')).not.toContainText('remind');
		await expect(card(page, 'Deadlines')).toContainText('09:30');
	});

	test('a done task drops to the bottom only visually', async ({ page }) => {
		await seed(page, [{ title: 'Chores', type: 'todo', body: '- [ ] first\n- [ ] second' }]);
		await open(page, 'Chores');
		await tasks(page).first().getByRole('checkbox').check();

		const done = await tasks(page).filter({ hasText: 'first' }).boundingBox();
		const todo = await tasks(page).filter({ hasText: 'second' }).boundingBox();
		expect(done!.y).toBeGreaterThan(todo!.y);
		await save(page);
		expect(await bodyOf(page)).toBe('- [x] first\n- [ ] second');
		await expect(card(page, 'Chores')).toContainText('Done');
	});

	test('moves a task with its subtasks and deletes tasks', async ({ page }) => {
		await seed(page, [
			{ title: 'Order', type: 'todo', body: '- [ ] A\n  - [ ] a1\n- [ ] B\n- [ ] C' }
		]);
		await open(page, 'Order');
		await clickIn(editor(page).getByText('B', { exact: true }));
		await button(page, 'Move up').click();
		await clickIn(editor(page).getByText('C', { exact: true }));
		await button(page, 'Delete item').click();
		await save(page);

		expect(await bodyOf(page)).toBe('- [ ] B\n- [ ] A\n  - [ ] a1');
	});

	test('swiping right and left changes the task level', async ({ page }) => {
		await seed(page, [{ title: 'Gestures', type: 'todo', body: '- [ ] A\n- [ ] B' }]);
		await open(page, 'Gestures');
		const swipe = async (from: number, to: number) => {
			const target = editor(page).getByText('B', { exact: true });
			const touch = { pointerType: 'touch', clientY: 100, bubbles: true };
			await target.dispatchEvent('pointerdown', { ...touch, clientX: from });
			await target.dispatchEvent('pointerup', { ...touch, clientX: to });
		};

		await swipe(100, 220);
		await expect(tasks(page).locator('li[data-type="taskItem"]')).toHaveText('B');
		await swipe(220, 100);
		await expect(tasks(page).locator('li[data-type="taskItem"]')).toHaveCount(0);
		await expect(tasks(page)).toHaveCount(2);
	});

	test('changing the type turns lists into checkboxes and back', async ({ page }) => {
		await seed(page, [{ title: 'Plan', body: '- one\n- two' }]);
		await open(page, 'Plan');
		await page.getByText('TODO list', { exact: true }).click();
		await expect(tasks(page)).toHaveCount(2);
		await page.getByText('Note', { exact: true }).click();
		await expect(tasks(page)).toHaveCount(0);
		await page.getByText('TODO list', { exact: true }).click();
		await save(page);

		expect((await storedNotes(page))[0]).toMatchObject({
			type: 'todo',
			body: '- [ ] one\n- [ ] two'
		});
	});

	test('the “Important” view collects notes and subtasks and opens the source', async ({
		page
	}) => {
		await seed(page, [
			{ title: 'Project', type: 'todo', body: '- [ ] a\n  - [ ] ★ hidden treasure' },
			{ title: 'Crucial', important: true },
			{ title: 'Ordinary' }
		]);
		await page.getByRole('link', { name: 'Important', exact: true }).click();

		await expect(card(page, 'Crucial')).toBeVisible();
		await expect(page.getByText('Ordinary')).toHaveCount(0);
		await page.getByRole('link').filter({ hasText: 'hidden treasure' }).click();
		await expect(page).toHaveURL('note/seed-0');
		await button(page, 'Back').click();
		await expect(page).toHaveURL('important');
	});
});

const PNG = Buffer.from(
	'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
	'base64'
);

test.describe('Attachments', () => {
	async function addImage(page: Page) {
		await button(page, 'Insert image').click();
	}

	async function expectImage(page: Page) {
		const image = editor(page).locator('img[alt="dot"]');
		await expect(image).toHaveAttribute('src', /^blob:/);
		await expect
			.poll(() => image.evaluate((element: HTMLImageElement) => element.naturalWidth))
			.toBe(1);
	}

	async function saveAndReopen(page: Page) {
		await save(page);
		await expect(card(page, 'Picture').getByRole('img', { name: 'dot' })).toHaveAttribute(
			'src',
			/^blob:/
		);
		await open(page, 'Picture');
		await expectImage(page);
		const body = await bodyOf(page);
		expect(body).toMatch(/^!\[dot\]\(memo:\/\/attachments\/[\w-]+\)$/);
	}

	test('without the File System Access API the image is a copy and reopens', async ({ page }) => {
		await page.addInitScript(() => delete window.showOpenFilePicker);
		await startNote(page, 'Photo');
		await title(page).fill('Picture');
		const chooser = page.waitForEvent('filechooser');
		await addImage(page);
		await (await chooser).setFiles({ name: 'dot.png', mimeType: 'image/png', buffer: PNG });
		await expectImage(page);

		await saveAndReopen(page);
		expect(await storedAttachments(page)).toMatchObject([{ source: 'copy' }]);
	});

	test('with the File System Access API a file reference is saved', async ({ page }) => {
		// An OPFS handle behaves like a handle picked by the user.
		await page.addInitScript(
			(bytes) => {
				window.showOpenFilePicker = async () => {
					const root = await navigator.storage.getDirectory();
					const handle = await root.getFileHandle('dot.png', { create: true });
					const writable = await handle.createWritable();
					await writable.write(new Uint8Array(bytes));
					await writable.close();
					return [handle];
				};
			},
			[...PNG]
		);
		await startNote(page, 'Photo');
		await title(page).fill('Picture');
		await addImage(page);
		await expectImage(page);

		await saveAndReopen(page);
		expect(await storedAttachments(page)).toMatchObject([{ source: 'handle' }]);

		// After a reload the browser may require consent again to read the original.
		await page.addInitScript(() => {
			let granted = false;
			FileSystemHandle.prototype.queryPermission = () =>
				Promise.resolve(granted ? 'granted' : 'prompt');
			FileSystemHandle.prototype.requestPermission = () => {
				granted = true;
				return Promise.resolve('granted');
			};
		});
		await page.reload();
		await button(page, 'Restore access to file “dot.png”').click();
		await expectImage(page);
	});

	/** As in Electron: the file dialog exists, but reading the file is forbidden. */
	const blockedPicker = (page: Page) =>
		page.addInitScript(() => {
			const getFile = () => Promise.reject(new DOMException('blocked', 'NotAllowedError'));
			window.showOpenFilePicker = () =>
				Promise.resolve([{ getFile } as unknown as FileSystemFileHandle]);
		});

	async function chooseImage(page: Page) {
		const chooser = page.waitForEvent('filechooser');
		await addImage(page);
		await (await chooser).setFiles({ name: 'dot.png', mimeType: 'image/png', buffer: PNG });
		await expectImage(page);
	}

	test('when the browser blocks reading, the next attempt saves a copy', async ({ page }) => {
		await blockedPicker(page);
		await startNote(page, 'Photo');
		await addImage(page);
		await expect(page.getByRole('alert')).toContainText('select it again');

		await chooseImage(page);
	});

	test.describe('in an Electron-based browser', () => {
		test.use({ userAgent: 'Mozilla/5.0 Chrome/150.0 Electron/43.0 Safari/537.36' });

		test('an image is added right away, without an error message', async ({ page }) => {
			await blockedPicker(page);
			await startNote(page, 'Photo');

			await chooseImage(page);
			await expect(page.getByRole('alert')).toHaveCount(0);
		});
	});

	test('an audio recording has a player and leaves storage when the note is deleted', async ({
		page
	}) => {
		await page.addInitScript(() => delete window.showOpenFilePicker);
		await startNote(page, 'Audio');
		await title(page).fill('Recording');
		const chooser = page.waitForEvent('filechooser');
		await button(page, 'Add audio file').click();
		await (
			await chooser
		).setFiles({ name: 'voice.wav', mimeType: 'audio/wav', buffer: Buffer.from('RIFF') });
		await save(page);
		await open(page, 'Recording');

		await expect(page.locator('audio')).toHaveAttribute('src', /^blob:/);
		page.once('dialog', (dialog) => void dialog.accept());
		await button(page, 'Delete note').click();
		await page.waitForURL('./');
		expect(await storedAttachments(page)).toEqual([]);
	});
});
