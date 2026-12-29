import { expect, test } from '@playwright/test';
import { BASE_PATH } from '../base-path.js';
import {
	button,
	card,
	clickIn,
	editor,
	fab,
	open,
	save,
	seed,
	startNote,
	storedNotes,
	title
} from './helpers.ts';

test.describe('Saving and navigation', () => {
	test('user creates a note and sees it after a reload', async ({ page }) => {
		await startNote(page);
		await title(page).fill('First');
		await editor(page).click();
		await page.keyboard.type('Content of the first note');
		await save(page);
		await page.reload();

		await expect(card(page, 'First')).toContainText('Content of the first note');
	});

	test('new and existing notes have their own addresses and a reload opens the right one', async ({
		page
	}) => {
		await seed(page, [
			{ title: 'Alfa', body: 'a' },
			{ title: 'Beta', body: 'b' }
		]);
		await fab(page).click();
		await expect(page).toHaveURL('note');
		await expect(page.getByRole('heading', { name: 'New note' })).toBeVisible();
		await page.goBack();

		await open(page, 'Beta');
		await expect(page).toHaveURL('note/seed-1');
		await page.reload();
		await expect(title(page)).toHaveValue('Beta');
		await expect(editor(page)).toHaveText('b');

		await button(page, 'Back').click();
		await expect(page).toHaveURL('./');
	});

	test('the browser Back button closes the editor', async ({ page }) => {
		await seed(page, [{ title: 'Alfa' }]);
		await open(page, 'Alfa');
		await page.goBack();

		await expect(page).toHaveURL('./');
		await expect(card(page, 'Alfa')).toBeVisible();
	});

	test('after saving a new note the history does not lead to an empty form', async ({ page }) => {
		await startNote(page);
		await title(page).fill('Fresh');
		await save(page);
		await page.goForward();

		await expect(page).toHaveURL(/\/note\/.+/);
		await expect(title(page)).toHaveValue('Fresh');
		await button(page, 'Back').click();
		await expect(page).toHaveURL('./');
	});

	test('an editor opened directly from its address returns to the list', async ({ page }) => {
		await page.goto('note');
		await title(page).fill('From address');
		await save(page);

		await expect(card(page, 'From address')).toBeVisible();
	});

	test('an address of a missing note shows a message', async ({ page }) => {
		await page.goto('note/missing');

		await expect(page.getByRole('alert')).toContainText('Note not found');
		await page.getByRole('link', { name: 'Back to list' }).click();
		await expect(page).toHaveURL('./');
	});

	test('leaving with Back saves the changes without asking', async ({ page }) => {
		await startNote(page);
		await title(page).fill('Draft');
		await clickIn(editor(page));
		// Leave right away, before the delayed Markdown serialization has run.
		await page.keyboard.type('typed last');
		await button(page, 'Back').click();

		await expect(page).toHaveURL('./');
		await expect(card(page, 'Draft')).toContainText('typed last');
		await page.goForward();
		await expect(page).toHaveURL(/\/note\/.+/);
		await expect(title(page)).toHaveValue('Draft');
	});

	test('the browser Back button saves changes of an existing note', async ({ page }) => {
		await seed(page, [{ title: 'Alpha', body: 'old' }]);
		await open(page, 'Alpha');
		await clickIn(editor(page));
		await page.keyboard.press('End');
		await page.keyboard.type(' and new');
		await page.goBack();

		await expect(page).toHaveURL('./');
		await expect(card(page, 'Alpha')).toContainText('old and new');
	});

	test('Back saves a note opened directly from its address', async ({ page }) => {
		await page.goto('note');
		await editor(page).waitFor();
		await title(page).fill('Direct');
		await button(page, 'Back').click();

		await expect(page).toHaveURL('./');
		await expect(card(page, 'Direct')).toBeVisible();
	});

	test('Ctrl+S saves the text typed just before it', async ({ page }) => {
		await startNote(page);
		await title(page).fill('Shortcut');
		await clickIn(editor(page));
		await page.keyboard.type('just typed');
		await page.keyboard.press('Control+s');

		await expect(page).toHaveURL('./');
		await expect(card(page, 'Shortcut')).toContainText('just typed');
	});

	test('leaving an untouched new TODO list saves nothing', async ({ page }) => {
		await startNote(page, 'TODO list');
		await button(page, 'Back').click();

		await expect(page).toHaveURL('./');
		await expect(page.getByText("You don't have any notes yet.")).toBeVisible();
		expect(await storedNotes(page)).toEqual([]);
	});

	test('emptying an existing note asks before discarding the changes', async ({ page }) => {
		await seed(page, [{ title: 'Keep me' }]);
		await open(page, 'Keep me');
		await title(page).fill('');

		page.once('dialog', (dialog) => void dialog.dismiss());
		await button(page, 'Back').click();
		await expect(title(page)).toHaveValue('');
		await expect(page).toHaveURL('note/seed-0');

		page.once('dialog', (dialog) => void dialog.accept());
		await button(page, 'Back').click();
		await expect(page).toHaveURL('./');
		await expect(card(page, 'Keep me')).toBeVisible();
	});

	test('a failed save on Back keeps the draft unless the user discards it', async ({ page }) => {
		await startNote(page);
		await title(page).fill('Unlucky');
		await page.evaluate(() => {
			IDBObjectStore.prototype.put = () => {
				throw new DOMException('quota', 'QuotaExceededError');
			};
		});

		page.once('dialog', (dialog) => void dialog.dismiss());
		await button(page, 'Back').click();
		await expect(page.getByRole('alert')).toContainText('Failed to save the note');
		await expect(title(page)).toHaveValue('Unlucky');
		await expect(page).toHaveURL('note');

		page.once('dialog', (dialog) => void dialog.accept());
		await button(page, 'Back').click();
		await expect(page).toHaveURL('./');
		await expect(page.getByText("You don't have any notes yet.")).toBeVisible();
	});

	test('user deletes a note after confirming', async ({ page }) => {
		await seed(page, [{ title: 'Trash me' }]);
		await open(page, 'Trash me');
		page.once('dialog', (dialog) => void dialog.accept());
		await button(page, 'Delete note').click();

		await expect(page).toHaveURL('./');
		await expect(page.getByText("You don't have any notes yet.")).toBeVisible();
		expect(await storedNotes(page)).toEqual([]);
	});

	test('a damaged record is reported instead of being shown as a note', async ({ page }) => {
		await seed(page, [{ title: 'Good' }, { title: 'Bad', type: 'unknown' }]);

		await expect(page.getByRole('alert')).toContainText('Skipped damaged notes (1)');
		await expect(card(page, 'Good')).toBeVisible();
		await expect(card(page, 'Bad')).toHaveCount(0);
	});

	test('a foreign “memo” database at the same origin does not block the app', async ({ page }) => {
		// Any static file: same origin, but the app is not running yet.
		await page.goto('robots.txt');
		await page.evaluate(
			() =>
				new Promise<void>((resolve, reject) => {
					const request = indexedDB.open('memo', 2);
					request.onupgradeneeded = () => request.result.createObjectStore('notes');
					request.onerror = () => reject(new Error('Cannot create the database'));
					request.onsuccess = () => {
						request.result.close();
						resolve();
					};
				})
		);
		await page.goto('./');

		await expect(page.getByText("You don't have any notes yet.")).toBeVisible();
		await expect(page.getByRole('alert')).toHaveCount(0);
	});

	test('after the first visit the app opens a note without network', async ({ page, context }) => {
		await seed(page, [{ title: 'Offline', body: 'no network' }]);
		await page.evaluate(async () => {
			await navigator.serviceWorker.ready;
		});
		await page.reload();
		await context.setOffline(true);

		await page.goto('note/seed-0');
		await expect(editor(page)).toHaveText('no network');
	});

	test('views, links and assets stay inside the subdirectory', async ({ page, request }) => {
		const failed: string[] = [];
		page.on('response', (response) => {
			if (response.status() >= 400) failed.push(response.url());
		});
		await seed(page, [{ title: 'Alfa', type: 'todo', body: '- [ ] ★ a', important: true }]);
		const inside = new RegExp(`^${BASE_PATH}/`);

		for (const view of ['./', 'important', 'settings', 'note', 'note/seed-0']) {
			await page.goto(view);
			await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
			await page.waitForLoadState('networkidle');
			for (const link of await page.getByRole('link').all()) {
				expect(await link.evaluate((a: HTMLAnchorElement) => a.pathname)).toMatch(inside);
			}
		}

		const manifestUrl = await page
			.locator('link[rel="manifest"]')
			.evaluate((link: HTMLLinkElement) => link.href);
		const manifest = (await (await request.get(manifestUrl)).json()) as {
			start_url: string;
			icons: { src: string }[];
		};
		expect(new URL(manifest.start_url, manifestUrl).pathname).toBe(`${BASE_PATH}/`);
		for (const { src } of manifest.icons) {
			expect((await request.get(new URL(src, manifestUrl).href)).status()).toBe(200);
		}
		expect(failed).toEqual([]);
	});
});

test.describe('Filters, sorting and cards', () => {
	const notes = [
		{ title: 'Report', labels: ['Work'] },
		{ title: 'Shopping', labels: ['Home'] },
		{ title: 'Loose' }
	];

	test('labels filter as a set union, also with “No label”', async ({ page }) => {
		await seed(page, notes);
		const cards = page.getByRole('list', { name: 'Notes' }).getByRole('heading');

		await button(page, 'Work').click();
		await expect(cards).toHaveText(['Report']);

		await button(page, 'No label').click();
		await expect(cards).toHaveText(['Report', 'Loose']);

		await button(page, 'Home').click();
		await expect(cards).toHaveText(['Report', 'Shopping', 'Loose']);

		await button(page, 'All').click();
		await expect(cards).toHaveCount(3);
		await expect(button(page, 'Work')).toHaveAttribute('aria-pressed', 'false');
	});

	test('the “No label” filter alone shows only notes without labels', async ({ page }) => {
		await seed(page, notes);
		await button(page, 'No label').click();

		await expect(page.getByRole('list', { name: 'Notes' }).getByRole('heading')).toHaveText([
			'Loose'
		]);
	});

	test('sorting puts important notes and nearest due dates first', async ({ page }) => {
		await seed(page, [
			{ title: 'New' },
			{ title: 'Important', important: true },
			{ title: 'Urgent', body: '- [ ] x [remind:2027-01-02 10:00]' }
		]);
		const cards = page.getByRole('list', { name: 'Notes' }).getByRole('heading');
		const sort = page.getByRole('combobox', { name: 'Sort order' });

		await sort.selectOption('important');
		await expect(cards).toHaveText(['Important', 'New', 'Urgent']);
		await sort.selectOption('deadline');
		await expect(cards).toHaveText(['Urgent', 'New', 'Important']);
	});

	test('a note without a title gets no placeholder heading on its card', async ({ page }) => {
		await seed(page, [{ title: '', body: 'body only' }]);
		const note = page.getByRole('list', { name: 'Notes' }).getByRole('link');

		await expect(note).toContainText('body only');
		await expect(note.getByRole('heading')).toHaveCount(0);
		await expect(page.getByText('Untitled')).toHaveCount(0);
	});

	test('a card shows two labels, a counter for the rest and at most five lines', async ({
		page
	}) => {
		await seed(page, [
			{ title: 'Plenty', body: '- 1\n- 2\n- 3\n- 4\n- 5\n- 6', labels: ['a', 'b', 'c', 'd'] }
		]);

		await expect(
			card(page, 'Plenty').getByRole('list', { name: 'Labels' }).getByRole('listitem')
		).toHaveText(['a', 'b', '+2']);
		await expect(card(page, 'Plenty').locator('.preview li')).toHaveCount(5);
	});

	test('the sort select and its options are dark in dark mode', async ({ page }) => {
		await page.emulateMedia({ colorScheme: 'dark' });
		await page.goto('./');
		const background = (selector: string) =>
			page
				.locator(selector)
				.first()
				.evaluate((element) => getComputedStyle(element).backgroundColor);

		expect(await background('select')).toBe('rgb(29, 29, 33)');
		expect(await background('select option')).toBe('rgb(29, 29, 33)');
	});

	test('user can force a theme regardless of the system', async ({ page }) => {
		await page.emulateMedia({ colorScheme: 'light' });
		await page.goto('./');
		await page.getByRole('link', { name: 'Settings' }).click();
		await page.getByRole('combobox', { name: 'Theme' }).selectOption('dark');
		await page.reload();

		await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
		await expect(page.locator('body')).toHaveCSS('background-color', 'rgb(19, 19, 22)');
		await expect(page.getByText('no account, no cloud')).toBeVisible();
	});
});
