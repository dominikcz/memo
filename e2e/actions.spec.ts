import { readFile } from 'node:fs/promises';
import { expect, test, type Locator, type Page } from '@playwright/test';
import packageInfo from '../package.json' with { type: 'json' };
import {
	answer,
	button,
	card,
	errorMessages,
	messages,
	noteAction,
	open,
	question,
	seed,
	seedAttachment,
	showView,
	startNote,
	storedNotes,
	title,
	undoNotice,
	useSettings
} from './helpers.ts';

const cards = (page: Page) => page.getByRole('list', { name: 'Notes' }).getByRole('heading');
const titles = async (page: Page) => (await storedNotes(page)).map((note) => note.title).sort();
const selectionBar = (page: Page) => page.getByRole('toolbar', { name: 'Selection' });

/** Holds the mouse button on a card long enough to start selecting. */
async function hold(page: Page, name: string) {
	const box = (await card(page, name).boundingBox())!;
	await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
	await page.mouse.down();
	await expect(selectionBar(page)).toBeVisible();
	await page.mouse.up();
}

const check = (page: Page, name: string) =>
	page.getByRole('checkbox', { name: `Select “${name}”` });

/** Picks one of the actions kept in the menu of the selection bar. */
async function more(page: Page, name: string) {
	await button(page, 'More actions').click();
	await page.getByRole('menuitem', { name }).click();
}

test.describe('Selecting several notes', () => {
	const notes = [{ title: 'Alfa', body: 'first' }, { title: 'Beta' }, { title: 'Gamma' }];

	test('a long press selects without opening the note', async ({ page }) => {
		await seed(page, notes);
		await hold(page, 'Alfa');

		await expect(page).toHaveURL('./');
		await expect(selectionBar(page)).toContainText('1 selected');
		await check(page, 'Beta').click();
		await expect(selectionBar(page)).toContainText('2 selected');
		await button(page, 'Select all').click();
		await expect(selectionBar(page)).toContainText('3 selected');
		await button(page, 'Deselect all').click();
		await expect(selectionBar(page)).toContainText('0 selected');
		await expect(button(page, 'Archive')).toBeDisabled();
		await button(page, 'Cancel selection').click();
		await expect(selectionBar(page)).toHaveCount(0);
		await expect(card(page, 'Alfa')).toBeVisible();
	});

	test('a long press works on the media of a card too', async ({ page, browserName }) => {
		const body = '[a.webm](memo://attachments/a)\n\n[b.webm](memo://attachments/b)';
		await seed(page, [{ title: 'Film', body }, { title: 'Beta' }]);
		// After the note, or the app would delete them as left over.
		const recording = await readFile('e2e/fixtures/firefox.webm');
		for (const id of ['a', 'b']) {
			await seedAttachment(page, id, `${id}.webm`, 'video/webm', recording);
		}
		await page.reload();

		const holdAt = async (x: number, y: number) => {
			await page.mouse.move(x, y);
			await page.mouse.down();
			await expect(selectionBar(page)).toBeVisible();
			await page.mouse.up();
			await expect(selectionBar(page)).toContainText('1 selected');
			await button(page, 'Cancel selection').click();
			await expect(selectionBar(page)).toHaveCount(0);
		};

		const next = button(page, 'Next media');
		const arrow = (await next.boundingBox())!;
		await holdAt(arrow.x + arrow.width / 2, arrow.y + arrow.height / 2);
		await expect(next).toBeVisible();

		// Firefox keeps everything that happens on a player to the player.
		if (browserName === 'chromium') {
			const video = page.locator('video').first();
			const picture = (await video.boundingBox())!;
			await holdAt(picture.x + picture.width / 3, picture.y + picture.height / 4);
			expect(await video.evaluate((player: HTMLVideoElement) => player.paused)).toBe(true);
		}
		await expect(page).toHaveURL('./');

		// The end of a hold is swallowed, but not the next click.
		await next.click();
		await expect(next).toBeHidden();
	});

	test('a long press works on a picture, and by touch on the controls of a player', async ({
		page
	}) => {
		await seed(page, [
			{ title: 'Photo', body: '![dot](memo://attachments/photo)' },
			{ title: 'Sound', body: '[voice.weba](memo://attachments/voice)' }
		]);
		const dot =
			'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';
		await seedAttachment(page, 'photo', 'dot.png', 'image/png', Buffer.from(dot, 'base64'));
		const recording = await readFile('e2e/fixtures/firefox.webm');
		await seedAttachment(page, 'voice', 'voice.weba', 'audio/webm', recording);
		await page.reload();

		// A hand is never quite still, and a link that can be dragged would be dragged.
		const box = (await page.getByRole('img', { name: 'dot' }).boundingBox())!;
		await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
		await page.mouse.down();
		await page.mouse.move(box.x + box.width / 2 + 7, box.y + box.height / 2, { steps: 7 });
		await expect(check(page, 'Photo')).toHaveAttribute('aria-checked', 'true');
		await page.mouse.up();
		await page.goBack();
		await expect(selectionBar(page)).toHaveCount(0);

		// This is all that Android tells about a hold on the controls.
		const holdPlayer = () =>
			page.locator('audio').evaluate((player) =>
				player.dispatchEvent(
					new PointerEvent('contextmenu', {
						bubbles: true,
						cancelable: true,
						pointerType: 'touch'
					})
				)
			);
		for (let time = 0; time < 2; time++) {
			await holdPlayer();
			await expect(check(page, 'Sound')).toHaveAttribute('aria-checked', 'true');
			await page.goBack();
			await expect(selectionBar(page)).toHaveCount(0);
		}
	});

	test('the Space key starts selecting and Escape stops', async ({ page }) => {
		await seed(page, notes);
		await card(page, 'Beta').focus();
		await page.keyboard.press('Space');

		await expect(check(page, 'Beta')).toBeFocused();
		await expect(check(page, 'Beta')).toHaveAttribute('aria-checked', 'true');
		await page.keyboard.press('Escape');
		await expect(selectionBar(page)).toHaveCount(0);
	});

	test('Back ends selecting and only then leaves the list', async ({ page }) => {
		await seed(page, notes);
		await page.getByRole('link', { name: 'Settings' }).click();
		await button(page, 'Back').click();
		await hold(page, 'Alfa');
		await button(page, 'Delete').click();
		await question(page).waitFor();
		await page.goBack();

		// Declines the question too.
		await expect(question(page)).toHaveCount(0);
		await expect(selectionBar(page)).toHaveCount(0);
		await expect(cards(page)).toHaveText(['Alfa', 'Beta', 'Gamma']);

		// Selecting that ended in another way leaves nothing behind for Back to go through.
		const entries = () =>
			page.evaluate(
				() =>
					(window as unknown as { navigation: { currentEntry: { index: number } } }).navigation
						.currentEntry.index
			);
		const before = await entries();
		await hold(page, 'Beta');
		await expect.poll(entries).toBe(before + 1);
		await button(page, 'Cancel selection').click();
		await expect.poll(entries).toBe(before);
		await hold(page, 'Beta');
		await button(page, 'Archive').click();
		await expect(cards(page)).toHaveText(['Alfa', 'Gamma']);
		await expect.poll(entries).toBe(before);
		await expect(page).toHaveURL('./');
	});

	test('notes are archived together and brought back', async ({ page }) => {
		await seed(page, notes);
		await hold(page, 'Alfa');
		await check(page, 'Beta').click();
		await button(page, 'Archive').click();

		await expect(cards(page)).toHaveText(['Gamma']);
		await expect(undoNotice(page)).toContainText('2 notes have been moved to the archive');
		await showView(page, 'Archived');
		await expect(cards(page)).toHaveText(['Alfa', 'Beta']);
		await hold(page, 'Beta');
		await button(page, 'Restore from archive').click();
		await expect(cards(page)).toHaveText(['Alfa']);
		await showView(page, 'Notes');
		await expect(cards(page)).toHaveText(['Beta', 'Gamma']);
	});

	test('notes go to the trash, come back and can be deleted for good', async ({ page }) => {
		await seed(page, notes);
		await hold(page, 'Alfa');
		await check(page, 'Beta').click();
		await button(page, 'Delete').click();
		await answer(page, 'Move to trash');
		await expect(cards(page)).toHaveText(['Gamma']);
		await undoNotice(page).getByRole('button', { name: 'Undo' }).click();
		await expect(cards(page)).toHaveText(['Alfa', 'Beta', 'Gamma']);

		await hold(page, 'Alfa');
		await check(page, 'Beta').click();
		await button(page, 'Delete').click();
		await answer(page, 'Move to trash');
		await expect(cards(page)).toHaveText(['Gamma']);

		await showView(page, 'Deleted');
		await hold(page, 'Alfa');
		await button(page, 'Restore').click();
		await expect(cards(page)).toHaveText(['Beta']);
		await hold(page, 'Beta');
		await button(page, 'Delete permanently').click();
		await answer(page, 'Delete');
		await expect(page.getByText('The trash is empty')).toBeVisible();
		expect(await titles(page)).toEqual(['Alfa', 'Gamma']);
	});

	test('labels are added to all selected notes', async ({ page }) => {
		await seed(page, [{ title: 'Alfa', labels: ['Old'] }, { title: 'Beta' }]);
		await hold(page, 'Alfa');
		await check(page, 'Beta').click();
		await more(page, 'Add labels');
		const dialog = page.getByRole('dialog');
		await dialog.getByRole('button', { name: 'Old' }).click();
		await dialog.getByRole('textbox', { name: 'New label' }).fill('New');
		await dialog.getByRole('button', { name: 'Apply' }).click();

		await expect(selectionBar(page)).toHaveCount(0);
		await expect
			.poll(async () => (await storedNotes(page)).map((note) => note.labels))
			.toEqual([
				['Old', 'New'],
				['Old', 'New']
			]);
		await expect(button(page, 'New')).toBeVisible();
	});

	test('duplicates get “(copy)” in their titles', async ({ page }) => {
		await seed(page, [{ title: 'Alfa' }, { title: '', body: 'untitled' }]);
		await hold(page, 'Alfa');
		await button(page, 'Select all').click();
		await more(page, 'Duplicate');

		await expect(cards(page)).toHaveText(['Alfa (copy)', '(copy)', 'Alfa']);
		await hold(page, 'Alfa');
		await more(page, 'Duplicate');
		await expect(cards(page).first()).toHaveText('Alfa (copy 2)');
	});

	test('one note is exported as Markdown, several as a ZIP', async ({ page }) => {
		await seed(page, notes);
		await hold(page, 'Alfa');
		let download = page.waitForEvent('download');
		await more(page, 'Export');
		let file = await download;
		expect(file.suggestedFilename()).toBe('Alfa.md');
		expect(await readFile(await file.path(), 'utf8')).toMatch(
			/^---\ntype: note\nid: seed-0\ncreated: [\dT:.-]+Z\nupdated: [\dT:.-]+Z\n---\n\n# Alfa\n\nfirst\n$/
		);

		await hold(page, 'Alfa');
		await check(page, 'Beta').click();
		download = page.waitForEvent('download');
		await more(page, 'Export');
		file = await download;
		expect(file.suggestedFilename()).toMatch(/^memo-export-[\d-]+\.zip$/);
	});

	test('selected notes are shared as Markdown', async ({ page }) => {
		await page.addInitScript(() => {
			navigator.share = (data) => {
				document.body.dataset.shared = data?.text;
				return Promise.resolve();
			};
		});
		await seed(page, notes);
		await hold(page, 'Alfa');
		await check(page, 'Beta').click();
		await more(page, 'Share');

		await expect
			.poll(() => page.evaluate(() => document.body.dataset.shared))
			.toBe('# Alfa\n\nfirst\n\n---\n\n# Beta');
	});

	test('the bar fits one row of finger-sized buttons on a narrow phone', async ({ page }) => {
		await page.setViewportSize({ width: 320, height: 700 });
		await seed(page, notes);
		const cardTop = async () => (await card(page, 'Gamma').boundingBox())!.y;
		const before = await cardTop();
		await hold(page, 'Alfa');

		const boxes = await selectionBar(page)
			.getByRole('button')
			.evaluateAll((all) =>
				all.map((b) => {
					const { x, y, width, height, right } = b.getBoundingClientRect();
					return { x, y, width, height, right };
				})
			);
		expect(boxes).toHaveLength(5);
		expect(new Set(boxes.map((box) => box.y)).size).toBe(1);
		expect(Math.min(...boxes.map((box) => Math.min(box.width, box.height)))).toBe(44);
		expect(Math.max(...boxes.map((box) => box.right))).toBeLessThanOrEqual(320);
		// The card under the finger must not move when the bar appears.
		await page.keyboard.press('Escape');
		await expect(selectionBar(page)).toHaveCount(0);
		await hold(page, 'Alfa');
		expect(await cardTop()).toBe(before);

		await button(page, 'More actions').click();
		await expect(page.getByRole('menuitem')).toHaveText([
			'Add labels',
			'Share',
			'Copy formatted',
			'Export',
			'Duplicate'
		]);
		await page.keyboard.press('Escape');
		await expect(page.getByRole('menu')).toHaveCount(0);
		await expect(selectionBar(page)).toContainText('1');
		await expect(button(page, 'More actions')).toBeFocused();
	});

	test('sharing without a share sheet offers the attachments as files', async ({
		page,
		browserName
	}) => {
		await page.addInitScript(() => {
			delete window.showOpenFilePicker;
			Object.defineProperty(navigator, 'share', { value: undefined });
		});
		if (browserName === 'chromium') {
			await page.context().grantPermissions(['clipboard-read', 'clipboard-write']);
		}
		await startNote(page);
		await title(page).fill('Picture');
		const chooser = page.waitForEvent('filechooser');
		await button(page, 'Add photo').click();
		await (
			await chooser
		).setFiles({ name: 'dot.png', mimeType: 'image/png', buffer: Buffer.from('png') });
		await expect.poll(async () => (await storedNotes(page))[0]?.body).toContain('dot');

		await noteAction(page, 'Share');
		await expect(messages(page)).toContainText(
			'Text copied. Attach the file to your message yourself'
		);
		const download = page.waitForEvent('download');
		await messages(page).getByRole('button', { name: 'Download file' }).click();
		expect((await download).suggestedFilename()).toBe('dot.png');
		await expect(messages(page).filter({ hasText: 'Saved dot.png' })).toBeVisible();
		await expect(errorMessages(page)).toHaveCount(0);

		await noteAction(page, 'Copy formatted');
		await expect(messages(page).filter({ hasText: 'Formatted text copied.' })).toBeVisible();
		const copied = await page.evaluate(async () => {
			const [item] = await navigator.clipboard.read();
			const read = async (type: string) => (await item.getType(type)).text();
			return { html: await read('text/html'), text: await read('text/plain') };
		});
		expect(copied.html).toContain('<h1>Picture</h1>');
		expect(copied.html).toContain('📎 dot');
		expect(copied.text).toContain('Picture');
		expect(copied.text).not.toContain('#');
	});
});

test.describe('Actions in the editor', () => {
	test('a note is duplicated and archived', async ({ page }) => {
		await seed(page, [{ title: 'Plan' }]);
		await open(page, 'Plan');
		await noteAction(page, 'Duplicate');

		await expect(title(page)).toHaveValue('Plan (copy)');
		await noteAction(page, 'Archive');
		await expect(page).toHaveURL('./');
		await expect(cards(page)).toHaveText(['Plan']);
		await undoNotice(page)
			.filter({ hasText: 'The note has been moved to the archive' })
			.getByRole('button', { name: 'Undo' })
			.click();
		await expect(cards(page)).toHaveText(['Plan (copy)', 'Plan']);

		await open(page, 'Plan (copy)');
		await noteAction(page, 'Archive');
		await showView(page, 'Archived');
		await expect(cards(page)).toHaveText(['Plan (copy)']);
	});
});

test.describe('Views and search', () => {
	test('search looks at titles, content and labels within the view', async ({ page }) => {
		await seed(page, [
			{ title: 'Alfa', body: 'Ładne **góry**' },
			{ title: 'Beta', labels: ['Gory'] },
			{ title: 'Gamma' },
			{ title: 'Old', body: 'góry', archived: true }
		]);
		const search = page.getByRole('searchbox', { name: 'Search notes' });
		await search.fill('gory');
		await expect(cards(page)).toHaveText(['Alfa', 'Beta']);

		await search.fill('nothing');
		await expect(page.getByText('No notes match the search')).toBeVisible();
	});

	test('“Reminders” lists notes with a due date still waiting', async ({ page }) => {
		await seed(page, [
			{ title: 'Note due', remindAt: '2027-01-15 09:30' },
			{ title: 'Task due', type: 'todo', body: '- [ ] a [remind:2027-01-15 09:30]' },
			{ title: 'Done', type: 'todo', body: '- [x] a [remind:2027-01-15 09:30]' }
		]);
		await showView(page, 'Reminders');

		await expect(cards(page)).toHaveText(['Note due', 'Task due']);
	});

	test('the default view from the settings opens the main screen', async ({ page }) => {
		await seed(page, [
			{ title: 'Kept', archived: false },
			{ title: 'Put aside', archived: true }
		]);
		await page.getByRole('link', { name: 'Settings' }).click();
		await page
			.getByRole('radiogroup', { name: 'Default view' })
			.getByText('Archived', { exact: true })
			.click();
		await page.goto('./');

		await expect(cards(page)).toHaveText(['Put aside']);
	});
});

test.describe('Settings', () => {
	const openSettings = async (page: Page) => {
		await page.goto('./');
		await page.getByRole('link', { name: 'Settings' }).click();
	};

	test('the filter leaves only the settings containing the words', async ({ page }) => {
		await openSettings(page);
		const settings = page.getByRole('heading', { level: 3 });
		const sections = page.locator('.section > h2').filter({ visible: true });
		const filter = page.getByRole('searchbox', { name: 'Filter settings' });

		await filter.fill('COLOR');
		// “Labels” is listed because its group is called “Labels and colors”.
		await expect(settings).toHaveText([
			'Color scheme',
			'Accent color',
			'Note color',
			'Labels',
			'Note colors'
		]);
		await expect(sections).toHaveText(['Main screen', 'Note appearance', 'Labels and colors']);
		// The name of a choice and the name of the section count too.
		await filter.fill('monospace');
		await expect(settings).toHaveText(['Font']);
		await filter.fill('strike');
		await expect(settings).toHaveText(['Order of done tasks']);
		// Only what is on screen counts: the hints of the other views do not.
		await filter.fill('trash');
		await expect(settings).toHaveText(['How notes are deleted']);
		await filter.fill('deleting never');
		await expect(settings).toHaveText(['How notes are deleted']);
		await filter.fill('nothing like this');
		await expect(page.getByText('No settings match the filter')).toBeVisible();
		await expect(settings).toHaveCount(0);
		await filter.fill('');
		await expect(sections).toHaveCount(8);
	});

	test('the documentation opens in a new tab, past the router and the service worker', async ({
		page,
		context
	}) => {
		// The build for the tests does not contain the documentation.
		await context.route('**/memo/doc/', (route) =>
			route.fulfill({ contentType: 'text/html', body: '<h1>The documentation</h1>' })
		);
		await openSettings(page);
		const opened = context.waitForEvent('page');
		await page.getByRole('link', { name: 'Open the documentation' }).click();

		await expect((await opened).getByRole('heading', { name: 'The documentation' })).toBeVisible();
		await expect(page.getByRole('heading', { name: 'Settings', exact: true })).toBeVisible();
	});

	test('parameters that share an example sit in one tile and are filtered one by one', async ({
		page
	}) => {
		await openSettings(page);
		const tile = page.getByRole('group', { name: 'Text and labels' });
		const parameters = tile.getByRole('heading', { level: 3 });

		await expect(parameters).toHaveText(['Font', 'Font size', 'Number of labels on a card']);
		await expect(tile.locator('.card')).toHaveCount(1);
		await page.getByRole('searchbox', { name: 'Filter settings' }).fill('labels');
		await expect(parameters).toHaveText(['Number of labels on a card']);
		await expect(tile.locator('.card')).toBeVisible();
	});

	test('links in the contents lead to a section and a button back to the top', async ({ page }) => {
		await openSettings(page);
		const contents = page.getByRole('navigation', { name: 'On this page' });
		const toTop = page.getByRole('button', { name: 'Back to top' });
		const heading = page.getByRole('heading', { name: 'Deleting' });
		await expect(toTop).toHaveCount(0);
		// Without a touch screen the row is hard to scroll, so all of it has to be visible.
		await expect(contents.getByRole('link', { name: 'Help' })).toBeInViewport({ ratio: 1 });

		await contents.getByRole('link', { name: 'Deleting' }).click();
		await expect(heading).toBeInViewport();
		await expect(heading.getByRole('button')).toBeFocused();
		// The links stay on screen, and the section lands below them.
		await expect(contents).toBeInViewport();
		await expect
			.poll(async () => {
				const links = (await contents.boundingBox())!;
				return (await heading.boundingBox())!.y - (links.y + links.height);
			})
			.toBeGreaterThanOrEqual(0);
		await toTop.click();
		await expect.poll(() => page.evaluate(() => scrollY)).toBe(0);
		await expect(toTop).toHaveCount(0);
		// Nothing was added to the history, so “Back” still leaves the settings.
		await button(page, 'Back').click();
		await expect(page).toHaveURL('./');
	});

	test('the tab of the section on screen is filled', async ({ page }) => {
		await page.setViewportSize({ width: 390, height: 700 });
		await openSettings(page);
		const tabs = page.getByRole('navigation', { name: 'On this page' });
		const current = tabs.locator('[aria-current]');
		await expect(current).toHaveText('Main screen');

		// Scrolled by hand, as far as the heading of a section.
		await page
			.locator('#note-appearance')
			.evaluate((section) => section.scrollIntoView({ behavior: 'instant' }));
		await expect(current).toHaveText('Note appearance');
		await tabs.getByRole('link', { name: 'Deleting' }).click();
		await expect(current).toHaveText('Deleting');
		// On a narrow screen the row follows, so that the current tab stays in sight.
		await expect(current).toBeInViewport({ ratio: 1 });
		await page.evaluate(() => scrollTo({ top: 0, behavior: 'instant' }));
		await expect(current).toHaveText('Main screen');
		await expect(current).toBeInViewport({ ratio: 1 });
	});

	test('a tab stays picked when its section cannot reach the top', async ({ page }) => {
		// Tall enough for the last two sections to fit on the screen together.
		await page.setViewportSize({ width: 1000, height: 2000 });
		// Without the animation, which would swallow the wheel while it runs.
		await page.emulateMedia({ reducedMotion: 'reduce' });
		await openSettings(page);
		const current = page
			.getByRole('navigation', { name: 'On this page' })
			.locator('[aria-current]');
		const link = page.getByRole('link', { name: 'Deleting' });
		const atEnd = () =>
			page.evaluate(() => innerHeight + scrollY >= document.documentElement.scrollHeight - 2);

		await link.click();
		await expect.poll(atEnd).toBe(true);
		await expect(current).toHaveText('Deleting');
		// Once the user scrolls, the end of the page belongs to the last section.
		await page.mouse.wheel(0, -100);
		await expect.poll(atEnd).toBe(false);
		await page.mouse.wheel(0, 200);
		await expect.poll(atEnd).toBe(true);
		await expect(current).toHaveText('Help');
	});

	test('the licenses of Memo and of its libraries can be read, also offline', async ({
		page,
		context
	}) => {
		await page.goto('settings');
		await page.evaluate(() => navigator.serviceWorker.ready);
		await page.reload();
		await context.setOffline(true);
		await page.getByRole('link', { name: 'Licenses' }).click();
		await expect(page).toHaveURL('licenses/');

		const entry = (name: RegExp) => page.getByRole('group').filter({ hasText: name }).first();
		await entry(/^\s*Memo GPL-3\.0-or-later/).click();
		await expect(page.getByText('App store exception')).toBeVisible();
		await expect(page.getByText('GNU GENERAL PUBLIC LICENSE').first()).toBeVisible();
		// Svelte is bundled, although only a development dependency; the test runner is not.
		const svelte = entry(/^\s*svelte \d/);
		await svelte.locator('summary').click();
		await expect(svelte).toContainText('Permission is hereby granted, free of charge');
		await expect(page.getByText(/^@playwright/)).toHaveCount(0);

		await button(page, 'Back').click();
		await expect(page).toHaveURL('settings/');
	});

	test('the version and the commit of the build are shown at the end', async ({ page }) => {
		await openSettings(page);

		await expect(page.locator('footer.version')).toHaveText(
			new RegExp(`^v${packageInfo.version.replaceAll('.', '\\.')}@[0-9a-f]{7,} · Licenses$`)
		);
	});

	test('a folded section opens again for the filter and for its link', async ({ page }) => {
		await openSettings(page);
		const toggle = page.getByRole('button', { name: 'Deleting' });
		const trash = page.getByRole('radio', { name: 'Use the trash' });
		const filter = page.getByRole('searchbox', { name: 'Filter settings' });
		await expect(toggle).toHaveAttribute('aria-expanded', 'true');

		await toggle.click();
		await expect(toggle).toHaveAttribute('aria-expanded', 'false');
		await expect(trash).toBeHidden();
		await filter.fill('trash');
		await expect(trash).toBeVisible();
		await filter.fill('');
		await expect(trash).toBeHidden();

		// Still folded on the next visit.
		await button(page, 'Back').click();
		await page.getByRole('link', { name: 'Settings' }).click();
		await expect(trash).toBeHidden();
		await page.getByRole('link', { name: 'Deleting' }).click();
		await expect(trash).toBeVisible();
		await expect(toggle).toHaveAttribute('aria-expanded', 'true');
	});

	test('the preview of done tasks works like the list', async ({ page }) => {
		await openSettings(page);
		await page.getByRole('checkbox', { name: 'Group done tasks at the end' }).check();
		const preview = page.getByRole('group', { name: 'Done tasks' });
		const tasks = preview.getByRole('textbox', { name: 'Task' });
		const texts = () =>
			tasks.evaluateAll((fields) => fields.map((field) => (field as HTMLTextAreaElement).value));

		expect(await texts()).toEqual(['Eggs', 'Party', 'Cake']);
		// Only checking works here: a swipe does not nest tasks.
		const touch = { pointerType: 'touch', clientY: 100, bubbles: true };
		await tasks.nth(1).dispatchEvent('pointerdown', { ...touch, clientX: 100 });
		await tasks.nth(1).dispatchEvent('pointerup', { ...touch, clientX: 220 });
		await expect(preview.locator('li.item').nth(1)).toHaveAttribute('data-depth', '0');
		await preview.getByRole('button', { name: 'Done (3)' }).click();
		expect(await texts()).toEqual(['Eggs', 'Party', 'Cake', 'Bread', 'Milk', 'Balloons']);
		await preview.getByRole('button', { name: 'Done (3)' }).click();
		expect(await texts()).toEqual(['Eggs', 'Party', 'Cake']);
		await preview.getByRole('checkbox', { name: 'Done', exact: true }).first().click();
		await expect(preview.getByRole('button', { name: 'Done (4)' })).toBeVisible();
	});

	test('the font size changes notes and the editor, not the rest of the app', async ({ page }) => {
		await seed(page, [{ title: 'Sized', type: 'todo', body: '- [ ] item' }]);
		await page.getByRole('link', { name: 'Settings' }).click();
		const size = (locator: Locator) =>
			locator.evaluate((element) => getComputedStyle(element).fontSize);
		const description = page.getByText('The order of notes on the main screen');
		const before = await size(description);

		await page.getByRole('slider', { name: 'Font size' }).fill('30');
		expect(await size(description)).toBe(before);
		await button(page, 'Back').click();
		expect(await size(card(page, 'Sized').getByRole('heading'))).toBe('30px');
		expect(await size(page.getByRole('heading', { name: 'Memo' }))).toBe('20px');
		await open(page, 'Sized');
		expect(await size(page.getByRole('textbox', { name: 'Task' }))).toBe('30px');
		await page.reload();
		expect(await size(page.getByRole('textbox', { name: 'Task' }))).toBe('30px');
	});
});

test.describe('Trash settings', () => {
	const DAY = 24 * 60 * 60 * 1000;
	const openSettings = (page: Page) => page.getByRole('link', { name: 'Settings' }).click();

	test('a click in the field of days chooses “After”', async ({ page }) => {
		await seed(page, [{ title: 'Old', deletedAt: Date.now() - 40 * DAY }]);
		await openSettings(page);
		const never = page.getByRole('radio', { name: 'Never' });
		const after = page.getByRole('radio', { name: 'After' });
		const days = page.getByRole('spinbutton', { name: 'Days in the trash' });
		const stored = () =>
			page.evaluate(
				() =>
					(
						JSON.parse(localStorage.getItem('dominikcz/memo:settings') ?? '{}') as {
							trashDays?: number | null;
						}
					).trashDays ?? null
			);

		await days.click();
		await expect(after).toBeChecked();
		// Going back to “Never” neither saves the number nor asks about it.
		await never.click();
		await expect(never).toBeChecked();
		expect(await stored()).toBeNull();
		await expect(question(page)).toHaveCount(0);

		// Nothing is saved, or asked about, before the number is complete.
		await days.click();
		await days.fill('90');
		await expect(after).toBeChecked();
		expect(await stored()).toBeNull();
		await days.press('Enter');
		await expect.poll(stored).toBe(90);
		await expect(question(page)).toHaveCount(0);
		expect(await titles(page)).toEqual(['Old']);

		// “Never” keeps the number for the next time, also after a reload.
		await never.click();
		await expect(days).toHaveValue('90');
		await page.reload();
		await expect(days).toHaveValue('90');
		await after.click();
		await expect.poll(stored).toBe(90);
	});

	test('a change that deletes notes at once asks first and can be undone', async ({ page }) => {
		await seed(page, [
			{ title: 'Older', deletedAt: Date.now() - 40 * DAY },
			{ title: 'Old', deletedAt: Date.now() - 10 * DAY }
		]);
		await openSettings(page);
		const never = page.getByRole('radio', { name: 'Never' });
		const after = page.getByRole('radio', { name: 'After' });
		const days = page.getByRole('spinbutton', { name: 'Days in the trash' });
		const setDays = async (value: string) => {
			await days.fill(value);
			await days.blur();
		};

		await after.click();
		await expect(question(page)).toContainText('1 note in the trash for 30 days or longer');
		await answer(page, 'Cancel');
		await expect(never).toBeChecked();
		expect(await titles(page)).toEqual(['Old', 'Older']);

		await after.click();
		await answer(page, 'Delete');
		await expect.poll(() => titles(page)).toEqual(['Old']);
		await expect(after).toBeChecked();

		await setDays('7');
		await answer(page, 'Cancel');
		await expect(days).toHaveValue('30');
		expect(await titles(page)).toEqual(['Old']);

		await setDays('7');
		await answer(page, 'Delete');
		await expect.poll(() => titles(page)).toEqual([]);
		await expect(days).toHaveValue('7');

		// Undoing also restores the setting, or the note would be deleted again.
		await undoNotice(page).first().getByRole('button', { name: 'Undo' }).click();
		await expect(days).toHaveValue('30');
		await expect.poll(() => titles(page)).toEqual(['Old']);
	});

	test('a number of days that cannot be used is replaced by the one in force', async ({ page }) => {
		await useSettings(page, { trashDays: 30 });
		await page.goto('./settings');
		const days = page.getByRole('spinbutton', { name: 'Days in the trash' });
		for (const value of ['0', '1.5', '']) {
			await days.fill(value);
			await days.blur();
			await expect(days).toHaveValue('30');
			await expect(page.getByRole('alert')).toContainText('It stays at 30');
		}
		await days.fill('45');
		await days.blur();
		await expect(page.getByRole('alert')).toHaveCount(0);
		await expect(days).toHaveValue('45');
	});

	test('turning the trash on again asks before emptying what has expired', async ({ page }) => {
		await useSettings(page, { useTrash: false, trashDays: 7 });
		await seed(page, [{ title: 'Old', deletedAt: Date.now() - 10 * DAY }]);
		await openSettings(page);
		const useTrash = page.getByRole('radio', { name: 'Use the trash' });
		const immediately = page.getByRole('radio', { name: 'Delete immediately' });
		await expect(immediately).toBeChecked();
		await useTrash.click();
		await answer(page, 'Cancel');

		await expect(immediately).toBeChecked();
		await expect(question(page)).toHaveCount(0);
		expect(await titles(page)).toEqual(['Old']);
	});
});

test.describe('Card appearance', () => {
	test('follows the settings for color, labels, media and dates', async ({ page }) => {
		await useSettings(page, {
			colorStyle: 'fill',
			maxLabels: 1,
			noteImages: false,
			dateFormat: 'iso'
		});
		const media =
			'![dot](data:image/gif;base64,R0lGODlhAQABAAAAACw=)\n\n[tune.mp3](memo://attachments/tune)';
		await seed(page, [
			{
				title: 'Blue',
				color: 'blue',
				body: media,
				labels: ['a', 'b'],
				remindAt: '2027-01-15 09:30'
			}
		]);
		const note = page.locator('.card');

		await expect(note).toHaveCSS('background-color', 'rgb(59, 130, 246)');
		await expect(note.getByRole('list', { name: 'Labels' }).getByRole('listitem')).toHaveText([
			'a',
			'+1'
		]);
		await expect(note.getByRole('img', { name: 'dot' })).toHaveCount(0);
		await expect(note.getByRole('list', { name: 'Media' })).toHaveCount(0);
		await expect(note).toContainText('2027-01-15 09:30');
	});
});
