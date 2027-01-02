import { expect, test, type FileChooser, type Page } from '@playwright/test';
import { readFile } from 'node:fs/promises';
import {
	advanced,
	answer,
	button,
	card,
	messages,
	noteAction,
	open,
	question,
	seed,
	storedAttachments,
	storedNotes,
	undoNotice,
	useSettings
} from './helpers.ts';

const textFile = (name: string, content: string) => ({
	name,
	mimeType: name.endsWith('.md') ? 'text/markdown' : 'text/plain',
	buffer: Buffer.from(content)
});

/** Chooses files on the main screen while it is empty, or in the settings. */
async function importFiles(page: Page, files: Parameters<FileChooser['setFiles']>[0]) {
	const chooser = page.waitForEvent('filechooser');
	await button(page, 'Or import a backup').or(button(page, 'Import files')).click();
	await (await chooser).setFiles(files);
}

test.describe('Import', () => {
	test('asks what to make of plain text, and only of that', async ({ page }) => {
		await page.goto('./');
		await importFiles(page, [
			textFile('shop.md', '# Shop\n\n- [ ] Milk'),
			textFile('errands.txt', 'Post office\nBank')
		]);
		const dialog = page.getByRole('dialog', { name: 'How would you like to import these files?' });
		await expect(dialog.getByRole('group')).toHaveCount(1);
		await dialog.getByText('To-do list', { exact: true }).click();
		await button(page, 'Import').click();

		await expect(messages(page)).toContainText('Imported 2 notes');
		await expect(card(page, 'errands')).toContainText('Post office');
		const notes = await storedNotes(page);
		expect(notes.map((note) => [note.title, note.type, note.body]).sort()).toEqual([
			['Shop', 'todo', '- [ ] Milk'],
			['errands', 'todo', '- [ ] Post office\n- [ ] Bank']
		]);
	});

	test('cancelling the question imports nothing', async ({ page }) => {
		await page.goto('./');
		await importFiles(page, [textFile('a.txt', 'Text')]);
		await page.getByRole('dialog', { name: 'How would you like to import these files?' }).waitFor();
		await page.keyboard.press('Escape');

		await expect(page.getByRole('dialog')).toHaveCount(0);
		await expect(page.getByText('Start with one thought')).toBeVisible();
		expect(await storedNotes(page)).toEqual([]);
	});

	test('a picture becomes a note with the attachment', async ({ page }) => {
		await page.goto('./');
		await importFiles(page, {
			name: 'dot.png',
			mimeType: 'image/png',
			buffer: Buffer.from(
				'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
				'base64'
			)
		});

		await expect(card(page, 'dot')).toBeVisible();
		await expect(page.getByRole('img', { name: 'dot' })).toBeVisible();
		expect(await storedAttachments(page)).toHaveLength(1);
	});

	test('an exported note comes back as it was', async ({ page }) => {
		await seed(page, [{ title: 'Trip', body: 'Pack **light**', labels: ['Home'], color: 'green' }]);
		await open(page, 'Trip');
		const download = page.waitForEvent('download');
		await noteAction(page, 'Export');
		const exported = await readFile(await (await download).path());

		await noteAction(page, 'Delete');
		await answer(page, 'Move to trash');
		await page.waitForURL('./');
		await importFiles(page, {
			name: 'Trip.md',
			mimeType: 'text/markdown',
			buffer: exported
		});

		// The deleted original is still in the trash, so it comes back instead of a copy.
		await expect(
			messages(page).filter({ hasText: 'Restored 1 note from the trash' })
		).toBeVisible();
		await expect(card(page, 'Trip')).toContainText('Pack light');
		await expect(card(page, 'Trip').getByRole('img', { name: 'color green' })).toBeVisible();
		expect(await storedNotes(page)).toHaveLength(1);
	});

	test('import is in the settings, and on the main screen only while it is empty', async ({
		page
	}) => {
		await page.goto('./');
		await expect(button(page, 'Or import a backup')).toBeVisible();
		await seed(page, [{ title: 'Here' }]);
		await expect(card(page, 'Here')).toBeVisible();
		await expect(button(page, 'Or import a backup')).toHaveCount(0);
		await page.getByRole('link', { name: 'Settings' }).click();
		await expect(button(page, 'Import files')).toBeVisible();
	});

	test('a backup brings the notes and settings to another device', async ({
		page,
		browser,
		baseURL
	}) => {
		await useSettings(page, { accent: '#12a594', labels: ['Later'], trashDays: 7 });
		await seed(page, [
			{ title: 'Current', labels: ['Home'], color: 'green' },
			{ title: 'Kept', archived: true },
			{ title: 'Gone', deletedAt: Date.now() }
		]);
		await page.getByRole('link', { name: 'Settings' }).click();
		await expect(page.getByText('Last backup: never')).toBeVisible();
		const download = page.waitForEvent('download');
		await button(page, 'Make a full backup').click();
		const backup = await download;
		expect(backup.suggestedFilename()).toMatch(/^memo-backup-\d{4}-\d{2}-\d{2}\.zip$/);
		await expect(page.getByText('Last backup: never')).toHaveCount(0);

		const context = await browser.newContext({ baseURL });
		const other = await context.newPage();
		// A note that has been in the trash of this device for long.
		await useSettings(other, { onboarded: true });
		await seed(other, [
			{ id: 'here', title: 'Old', deletedAt: Date.now() - 30 * 24 * 60 * 60 * 1000 }
		]);
		await importFiles(other, {
			name: backup.suggestedFilename(),
			mimeType: 'application/zip',
			buffer: await readFile(await backup.path())
		});
		await answer(other, 'Restore settings');
		await expect(messages(other)).toContainText('Imported 2 notes. Restored the settings');
		// Restoring the settings must not delete anything.
		await expect(messages(other)).toContainText('Your trash settings haven’t changed.');

		const notes = await storedNotes(other);
		expect(notes.map((note) => [note.title, !!note.archived, note.color]).sort()).toEqual([
			['Current', false, 'green'],
			['Kept', true, null],
			['Old', false, null]
		]);
		const stored = await other.evaluate(
			() => JSON.parse(localStorage.getItem('dominikcz/memo:settings')!) as object
		);
		expect(stored).toMatchObject({ accent: '#12a594', labels: ['Later'], trashDays: null });
		await context.close();
	});
});

test.describe('Labels and colors', () => {
	const openSettings = async (page: Page) => {
		await page.getByRole('link', { name: 'Settings' }).click();
		await page.getByRole('heading', { name: 'Settings' }).waitFor();
	};

	const labelsOf = async (page: Page) => (await storedNotes(page)).map((note) => note.labels);
	const labelName = (page: Page, name: string) =>
		page.getByRole('textbox', { name: `Name of label ${name}`, exact: true });
	const undo = (page: Page, message: string) =>
		undoNotice(page).filter({ hasText: message }).getByRole('button', { name: 'Undo' }).click();

	test('a change of the settings in another tab is not taken back', async ({ page, context }) => {
		await page.goto('./settings');
		const other = await context.newPage();
		await other.goto('./settings');
		await other.getByRole('heading', { name: 'Settings' }).waitFor();
		await page.getByRole('textbox', { name: 'New label' }).fill('Work');
		await page.keyboard.press('Enter');
		await expect(labelName(other, 'Work')).toBeVisible();

		await other
			.getByRole('radiogroup', { name: 'Color scheme' })
			.getByText('Dark', { exact: true })
			.click();
		await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
		await page.reload();
		await expect(labelName(page, 'Work')).toBeVisible();
	});

	test('a label is renamed after confirming, and the renaming can be undone', async ({ page }) => {
		await seed(page, [
			{ title: 'One', labels: ['Home'] },
			{ title: 'Two', labels: ['House', 'Work'], archived: true }
		]);
		await openSettings(page);

		await labelName(page, 'House').fill('Flat');
		await labelName(page, 'House').press('Enter');
		await expect(question(page)).toContainText('Rename “House” to “Flat” in 1 note?');
		await answer(page, 'Cancel');
		await expect(labelName(page, 'House')).toHaveValue('House');
		expect(await labelsOf(page)).toEqual([['Home'], ['House', 'Work']]);

		await labelName(page, 'House').fill('Home');
		await labelName(page, 'House').press('Enter');
		await expect(question(page)).toContainText('“Home” exists already.');
		await answer(page, 'Merge');
		await expect(labelName(page, 'House')).toHaveCount(0);
		await expect(page.getByText('Saved', { exact: true })).toBeVisible();
		await expect(undoNotice(page)).toContainText(
			'The label “House” has been merged into “Home” in 1 note'
		);
		await expect.poll(() => labelsOf(page)).toEqual([['Home'], ['Home', 'Work']]);

		await undo(page, 'merged into');
		await expect(labelName(page, 'House')).toBeVisible();
		await expect.poll(() => labelsOf(page)).toEqual([['Home'], ['House', 'Work']]);
		await expect(undoNotice(page)).toHaveCount(0);
	});

	test('labels are added in the settings, offered in notes and deleted with undo', async ({
		page
	}) => {
		await seed(page, [{ title: 'One', labels: ['Home'] }]);
		await openSettings(page);
		const newLabel = page.getByRole('textbox', { name: 'New label' });
		await newLabel.fill('Home');
		await newLabel.press('Enter');
		await expect(page.getByRole('alert')).toContainText('A label named “Home” already exists');
		await newLabel.fill('Ideas');
		await button(page, 'Add label').click();
		await expect(labelName(page, 'Ideas')).toBeVisible();

		await button(page, 'Delete label Home').click();
		await answer(page, 'Delete');
		await expect(button(page, 'Delete label Home')).toHaveCount(0);
		await expect.poll(() => labelsOf(page)).toEqual([[]]);
		await undo(page, 'The label “Home” has been deleted and removed from 1 note');
		await expect(button(page, 'Delete label Home')).toBeVisible();
		await expect.poll(() => labelsOf(page)).toEqual([['Home']]);

		await button(page, 'Delete label Ideas').click();
		await answer(page, 'Delete');
		await expect(button(page, 'Delete label Ideas')).toHaveCount(0);
		await undo(page, 'The label “Ideas” has been deleted');
		await expect(button(page, 'Delete label Ideas')).toBeVisible();

		await page.reload();
		await button(page, 'Back').click();
		await open(page, 'One');
		await expect(button(page, 'Ideas')).toHaveAttribute('aria-pressed', 'false');
	});

	test('a new color can be given to a note, deleted and brought back', async ({ page }) => {
		await seed(page, [{ title: 'Boat' }]);
		await openSettings(page);
		await button(page, 'Add color').click();
		await page.getByRole('textbox', { name: 'hex color' }).fill('#006677');
		await button(page, 'Add').click();
		await button(page, 'Color #006677').click();
		await button(page, 'teal').click();
		await expect(page.getByRole('textbox', { name: 'hex color' })).toHaveValue('#12a594');
		await page.keyboard.press('Escape');
		await button(page, 'Back').click();

		await open(page, 'Boat');
		await advanced(page);
		await page.getByRole('radio', { name: 'teal' }).check({ force: true });
		await button(page, 'Back').click();
		await expect(card(page, 'Boat').getByRole('img', { name: 'color teal' })).toBeVisible();

		await openSettings(page);
		await button(page, 'Color teal').click();
		await expect(page.getByRole('dialog', { name: 'Color teal' })).toContainText('1 note');
		await button(page, 'Delete').click();
		await expect(question(page)).toContainText('1 note will lose it');
		await answer(page, 'Delete');
		await expect(button(page, 'Color teal')).toHaveCount(0);
		await expect.poll(async () => (await storedNotes(page))[0].color).toBeNull();

		await undo(page, 'The color teal has been deleted');
		await expect(button(page, 'Color teal')).toBeVisible();
		await button(page, 'Back').click();
		await expect(card(page, 'Boat').getByRole('img', { name: 'color teal' })).toBeVisible();
	});

	test('a color is added while a note is edited and is given to it', async ({ page }) => {
		await seed(page, [{ title: 'Boat' }]);
		await open(page, 'Boat');
		await advanced(page);
		await button(page, 'Add color').click();
		await button(page, 'Add').click();
		await expect(page.getByRole('radio', { name: '#0ea5a4' })).toBeChecked();

		// A shade that is there already is picked, not added again.
		await button(page, 'Add color').click();
		await page.getByRole('button', { name: 'red', exact: true }).click();
		await button(page, 'Add').click();
		await expect(page.getByRole('radio', { name: 'red' })).toBeChecked();
		await expect(page.getByRole('radio', { name: 'red' })).toHaveCount(1);
		await button(page, 'Back').click();
		await expect(card(page, 'Boat').getByRole('img', { name: 'color red' })).toBeVisible();
	});
});
