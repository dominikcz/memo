import { expect, test } from '@playwright/test';
import { BASE_PATH } from '../base-path.js';
import {
	advanced,
	answer,
	button,
	card,
	clickIn,
	editor,
	errorMessages,
	fab,
	messages,
	open,
	save,
	saveStatus,
	seed,
	showView,
	startNote,
	storedNotes,
	taskFields,
	title,
	undoNotice,
	useSettings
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
		await expect(page).toHaveURL('note/');
		await expect(page.getByRole('heading', { name: 'New note' })).toBeVisible();
		await page.goBack();

		await open(page, 'Beta');
		await expect(page).toHaveURL('note/seed-1/');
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

	test('Ctrl+S stores the text typed just before it and stays in the editor', async ({ page }) => {
		await startNote(page);
		await clickIn(editor(page));
		await page.keyboard.type('just typed');
		await page.keyboard.press('Control+s');

		await expect(saveStatus(page)).toHaveText('Saved');
		expect(await storedNotes(page)).toMatchObject([{ body: 'just typed' }]);
		await expect(editor(page)).toBeVisible();
	});

	test('a note is saved while it is written, without moving the cursor', async ({ page }) => {
		await startNote(page);
		await advanced(page);
		await expect(button(page, 'Delete')).toBeDisabled();
		await clickIn(editor(page));
		await page.keyboard.type('first part');

		// The new note receives its own address as soon as it is stored.
		await expect(page).toHaveURL(/\/note\/.+/);
		await expect(saveStatus(page)).toHaveText('Saved');
		await expect(button(page, 'Delete')).toBeEnabled();
		await page.keyboard.type(' and second');
		await expect.poll(async () => (await storedNotes(page))[0].body).toBe('first part and second');
		expect(await storedNotes(page)).toHaveLength(1);

		await page.reload();
		await expect(editor(page)).toHaveText('first part and second');
		await button(page, 'Back').click();
		await expect(page).toHaveURL('./');
	});

	test('a TODO list is saved while it is written, without moving the cursor', async ({ page }) => {
		await startNote(page, 'TODO list');
		await taskFields(page).click();
		await page.keyboard.type('milk');
		await expect(page).toHaveURL(/\/note\/.+/);
		await expect(taskFields(page)).toBeFocused();
		await page.keyboard.press('Enter');
		await page.keyboard.type('bread');

		await expect
			.poll(async () => (await storedNotes(page))[0].body)
			.toBe('- [ ] milk\n- [ ] bread');
	});

	test('opening a note without changing it leaves it as it was', async ({ page }) => {
		await seed(page, [
			{ title: 'Kept', body: 'Some __text__' },
			{ title: 'List', type: 'todo', body: '* [ ] item' }
		]);
		const before = await storedNotes(page);
		for (const name of ['Kept', 'List']) {
			await open(page, name);
			// Longer than both delays of the automatic saving.
			await page.waitForTimeout(1200);
			await save(page);
		}

		expect(await storedNotes(page)).toEqual(before);
	});

	test('a new note that is emptied again is not kept', async ({ page }) => {
		await startNote(page);
		await title(page).fill('Never mind');
		await expect(saveStatus(page)).toHaveText('Saved');
		await title(page).fill('');
		await button(page, 'Back').click();

		await expect(page).toHaveURL('./');
		await expect(page.getByText('Start with one thought')).toBeVisible();
		expect(await storedNotes(page)).toEqual([]);
	});

	test('leaving an untouched new TODO list saves nothing', async ({ page }) => {
		await startNote(page, 'TODO list');
		await button(page, 'Back').click();

		await expect(page).toHaveURL('./');
		await expect(page.getByText('Start with one thought')).toBeVisible();
		expect(await storedNotes(page)).toEqual([]);
	});

	test('emptying an existing note is stored like any other change', async ({ page }) => {
		await seed(page, [{ title: 'Old title' }]);
		await open(page, 'Old title');
		await title(page).fill('');
		await button(page, 'Back').click();

		await expect(page).toHaveURL('./');
		expect(await storedNotes(page)).toMatchObject([{ title: '', body: '' }]);
	});

	test('a failed save on Back keeps the draft unless the user discards it', async ({ page }) => {
		await startNote(page);
		await page.evaluate(() => {
			IDBObjectStore.prototype.put = () => {
				throw new DOMException('quota', 'QuotaExceededError');
			};
		});
		await title(page).fill('Unlucky');

		await button(page, 'Back').click();
		await answer(page, 'Stay');
		await expect(errorMessages(page)).toContainText('Failed to save the note');
		await expect(saveStatus(page)).toHaveText('Not saved');
		await expect(title(page)).toHaveValue('Unlucky');
		await expect(page).toHaveURL('note/');

		await button(page, 'Back').click();
		await answer(page, 'Discard changes');
		await expect(page).toHaveURL('./');
		await expect(page.getByText('Start with one thought')).toBeVisible();
	});

	test('user deletes a note after confirming and finds it in the trash', async ({ page }) => {
		await seed(page, [{ title: 'Trash me' }]);
		await open(page, 'Trash me');
		await advanced(page);
		await button(page, 'Delete').click();
		await answer(page, 'Move to trash');

		await expect(page).toHaveURL('./');
		await expect(page.getByText('Start with one thought')).toBeVisible();
		expect((await storedNotes(page))[0].deletedAt).toEqual(expect.any(Number));
		await showView(page, 'Deleted');
		await expect(card(page, 'Trash me')).toContainText('Deleted');

		await open(page, 'Trash me');
		await expect(page.getByText('This note is in the trash.')).toBeVisible();
		await button(page, 'Restore').click();
		await button(page, 'Back').click();
		await showView(page, 'Notes');
		await expect(card(page, 'Trash me')).toBeVisible();
		expect((await storedNotes(page))[0].deletedAt).toBeNull();
	});

	test('without the trash a deleted note is gone for good', async ({ page }) => {
		await useSettings(page, { useTrash: false });
		await seed(page, [{ title: 'Trash me' }]);
		await open(page, 'Trash me');
		await advanced(page);
		await button(page, 'Delete permanently').or(button(page, 'Delete')).click();
		await answer(page, 'Delete');

		await expect(page).toHaveURL('./');
		await expect(page.getByText('Start with one thought')).toBeVisible();
		expect(await storedNotes(page)).toEqual([]);

		await undoNotice(page).getByRole('button', { name: 'Undo' }).click();
		await expect(card(page, 'Trash me')).toBeVisible();
		expect((await storedNotes(page))[0].deletedAt).toBeNull();
	});

	test('old trash is emptied in the background', async ({ page }) => {
		const day = 24 * 60 * 60 * 1000;
		await seed(page, [
			{ title: 'Old', deletedAt: Date.now() - 8 * day },
			{ title: 'Recent', deletedAt: Date.now() - day }
		]);
		await useSettings(page, { trashDays: 7 });
		await page.reload();

		await expect
			.poll(async () => (await storedNotes(page)).map((n) => n.title))
			.toEqual(['Recent']);
	});

	test('a damaged record is reported instead of being shown as a note', async ({ page }) => {
		await seed(page, [{ title: 'Good' }, { title: 'Bad', type: 'unknown' }]);

		await expect(errorMessages(page)).toContainText('Skipped damaged notes (1)');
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

		await expect(page.getByText('Start with one thought')).toBeVisible();
		await expect(errorMessages(page)).toHaveCount(0);
	});

	test('updating the offline files leaves caches of other apps alone', async ({ page }) => {
		// Any static file: same origin, but the service worker is not registered yet.
		await page.goto('robots.txt');
		await page.evaluate(async () => {
			for (const name of ['memo-1', 'dominikcz/memo-other:1', 'dominikcz/memo:outdated']) {
				await caches.open(name);
			}
		});
		await page.goto('./');

		const cacheNames = () => page.evaluate(() => caches.keys());
		await expect.poll(cacheNames).not.toContain('dominikcz/memo:outdated');
		expect(await cacheNames()).toEqual(
			expect.arrayContaining(['memo-1', 'dominikcz/memo-other:1'])
		);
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

	test('offers to switch to a new version of the app, and reloads into it', async ({ page }) => {
		await page.goto('./');
		await page.evaluate(async () => {
			await navigator.serviceWorker.ready;
		});
		await page.reload();
		const script = () => page.evaluate(() => navigator.serviceWorker.controller?.scriptURL ?? '');
		await expect.poll(script).toMatch(/service-worker\.js$/);
		await expect(messages(page)).toHaveCount(0);

		// A worker under another address stands in for that of a new build.
		await page.evaluate(async () => {
			const { scope } = await navigator.serviceWorker.ready;
			await navigator.serviceWorker.register('service-worker.js?new', { scope });
		});
		await expect(messages(page)).toContainText('A new version of Memo is ready');
		// It waits until the user agrees.
		expect(await script()).toMatch(/service-worker\.js$/);
		await page.evaluate(() => Object.assign(window, { beforeReload: true }));
		await messages(page).getByRole('button', { name: 'Reload' }).click();

		await page.waitForFunction(() => !('beforeReload' in window));
		await expect.poll(script).toContain('service-worker.js?new');
	});

	test('asks to keep the data once there are notes, and tells in the settings', async ({
		page
	}) => {
		await page.addInitScript(() => {
			navigator.storage.persisted = () => Promise.resolve(sessionStorage.getItem('asked') !== null);
			navigator.storage.persist = () => {
				sessionStorage.setItem('asked', String(Number(sessionStorage.getItem('asked')) + 1));
				return Promise.resolve(true);
			};
		});
		const asked = () => page.evaluate(() => sessionStorage.getItem('asked'));
		await page.goto('./settings');
		await expect(page.getByText('may delete your notes')).toBeVisible();
		await page.goto('./');
		await expect(page.getByText('Start with one thought')).toBeVisible();
		expect(await asked()).toBeNull();

		await seed(page, [{ title: 'Keep me' }]);
		await expect.poll(asked).toBe('1');
		await page.getByRole('link', { name: 'Settings' }).click();
		await expect(page.getByText('The browser keeps your notes')).toBeVisible();
	});

	test('the service worker leaves the documentation to the server', async ({ page }) => {
		await page.goto('./');
		await page.evaluate(async () => {
			await navigator.serviceWorker.ready;
		});
		await page.reload();

		for (const address of ['doc', 'doc/guide/notes']) {
			const response = await page.goto(address);
			expect(response!.fromServiceWorker()).toBe(false);
		}
		const response = await page.goto('settings');
		expect(response!.fromServiceWorker()).toBe(true);
	});

	test('views, links and assets stay inside the subdirectory', async ({ page, request }) => {
		const failed: string[] = [];
		page.on('response', (response) => {
			if (response.status() >= 400) failed.push(response.url());
		});
		await seed(page, [{ title: 'Alfa', type: 'todo', body: '- [ ] ★ a', important: true }]);
		const inside = new RegExp(`^${BASE_PATH}/`);

		for (const view of ['./', 'settings', 'note', 'note/seed-0']) {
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
		const sortBy = async (name: string) => {
			await page.getByRole('link', { name: 'Settings' }).click();
			await page.getByRole('radio', { name }).check();
			await button(page, 'Back').click();
		};

		await sortBy('Important first');
		await expect(cards).toHaveText(['Important', 'New', 'Urgent']);
		await sortBy('Nearest due date');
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

	test('the search field and the view menu are dark in dark mode', async ({ page }) => {
		await page.emulateMedia({ colorScheme: 'dark' });
		await seed(page, [{ title: 'Any' }]);
		await page.getByRole('button', { name: /^View: / }).click();
		const background = (selector: string) =>
			page
				.locator(selector)
				.first()
				.evaluate((element) => getComputedStyle(element).backgroundColor);

		expect(await background('.search')).toBe('rgb(29, 29, 33)');
		expect(await background('[role="menu"]')).toBe('rgb(29, 29, 33)');
	});

	test('user can force a theme regardless of the system', async ({ page }) => {
		await page.emulateMedia({ colorScheme: 'light' });
		await page.goto('./');
		await page.getByRole('link', { name: 'Settings' }).click();
		await page
			.getByRole('radiogroup', { name: 'Color scheme' })
			.getByText('Dark', { exact: true })
			.click();
		await page.reload();

		await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
		await expect(page.locator('body')).toHaveCSS('background-color', 'rgb(19, 19, 22)');
		await expect(page.getByText('no account, no cloud')).toBeVisible();
		// The bars of the system follow, whatever the system prefers.
		for (const meta of await page.locator('meta[name="theme-color"]').all()) {
			await expect(meta).toHaveAttribute('content', '#131316');
		}
	});
});
