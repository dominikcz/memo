import { expect, type Locator, type Page } from '@playwright/test';
import { DB_NAME } from '../src/lib/storage/db.ts';

export interface SeedNote {
	id?: string;
	title: string;
	body?: string;
	type?: string;
	labels?: string[];
	color?: string | null;
	important?: boolean;
	remindAt?: string | null;
	archived?: boolean;
	deletedAt?: number | null;
}

export interface StoredNote extends Required<SeedNote> {
	id: string;
}

function run<T>(
	page: Page,
	store: 'notes' | 'attachments',
	records: object[] | null
): Promise<T[]> {
	return page.evaluate(
		({ database, store, records }) =>
			new Promise<T[]>((resolve, reject) => {
				const request = indexedDB.open(database);
				request.onerror = () => reject(new Error('Cannot open the database'));
				request.onsuccess = () => {
					const db = request.result;
					const transaction = db.transaction(store, records ? 'readwrite' : 'readonly');
					const objects = transaction.objectStore(store);
					records?.forEach((record) => objects.put(record));
					const all = objects.getAll();
					transaction.oncomplete = () => {
						db.close();
						resolve(all.result as T[]);
					};
					transaction.onerror = () => reject(new Error('Transaction failed'));
				};
			}),
		{ database: DB_NAME, store, records }
	);
}

export const storedNotes = (page: Page) => run<StoredNote>(page, 'notes', null);

export const storedAttachments = (page: Page) => run<{ source: string }>(page, 'attachments', null);

/** Writes a file straight into IndexedDB, as it was stored at some time in the past. */
export const seedAttachment = (page: Page, id: string, name: string, type: string, data: Buffer) =>
	page.evaluate(
		([database, id, name, type, base64]) =>
			new Promise<void>((resolve, reject) => {
				const bytes = Uint8Array.from(atob(base64), (char) => char.charCodeAt(0));
				const blob = new Blob([bytes], { type });
				const request = indexedDB.open(database);
				request.onerror = () => reject(new Error('Cannot open the database'));
				request.onsuccess = () => {
					const transaction = request.result.transaction('attachments', 'readwrite');
					const meta = { id, name, mimeType: type, size: blob.size, createdAt: 1 };
					transaction.objectStore('attachments').put({ ...meta, source: 'copy', blob });
					transaction.oncomplete = () => resolve(request.result.close());
					transaction.onerror = () => reject(new Error('Transaction failed'));
				};
			}),
		[DB_NAME, id, name, type, data.toString('base64')]
	);

/** Writes notes straight into IndexedDB; the first one in the list is the newest. */
export async function seed(page: Page, notes: SeedNote[]) {
	await page.goto('./');
	await page.getByText('Start with one thought').waitFor();
	const now = Date.now();
	await run(
		page,
		'notes',
		notes.map((note, index) => ({
			id: `seed-${index}`,
			type: 'note',
			body: '',
			labels: [],
			color: null,
			important: false,
			remindAt: null,
			createdAt: now - index * 1000,
			updatedAt: now - index * 1000,
			...note
		}))
	);
	await page.reload();
}

export const editor = (page: Page) => page.getByRole('textbox', { name: 'Content' });

/**
 * Clicks into the content and waits until the cursor is inside the editor. ProseMirror sets it
 * with a delay of about 20 ms - a human does not notice, but a test can type faster than that.
 */
export async function clickIn(target: Locator) {
	await target.click();
	await expect
		.poll(() =>
			target.page().evaluate(() => {
				const anchor = getSelection()?.anchorNode;
				return !!anchor && !!document.querySelector('.ProseMirror')?.contains(anchor);
			})
		)
		.toBe(true);
}
export const title = (page: Page) => page.getByRole('textbox', { name: 'Title' });
export const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
export const card = (page: Page, name: string) =>
	page.getByRole('link').filter({ has: page.getByRole('heading', { name, exact: true }) });
export const fab = (page: Page) => page.getByRole('link', { name: 'New note' });

/** A question asked in a dialog of the app. */
export const question = (page: Page) => page.getByRole('alertdialog');
export const answer = (page: Page, name: string) =>
	question(page).getByRole('button', { name, exact: true }).click();
/** Errors, confirmations and offers to undo, at the bottom of the screen. */
export const messages = (page: Page) =>
	page.getByRole('region', { name: /^Messages/ }).getByRole('listitem');
export const errorMessages = (page: Page) =>
	messages(page).and(page.locator('[data-type="error"]'));
/** The message with the “Undo” button. */
export const undoNotice = (page: Page) =>
	messages(page).filter({ has: page.getByRole('button', { name: 'Undo' }) });

/** Picks a view in the menu of the main screen. */
export async function showView(page: Page, name: string) {
	await page.getByRole('button', { name: /^View: / }).click();
	await page.getByRole('menuitemradio', { name }).click();
}

/** Opens the “Advanced” section of the editor, unless it is open already. */
export async function advanced(page: Page) {
	const toggle = button(page, 'Advanced');
	if ((await toggle.getAttribute('aria-expanded')) !== 'true') await toggle.click();
}

/** Picks an action of the open note in the menu of its header. */
export async function noteAction(page: Page, name: string) {
	await button(page, 'More actions').click();
	await page.getByRole('menuitem', { name, exact: true }).click();
}

/** Writes settings before the app starts; applies to every later load. */
export const useSettings = (page: Page, settings: Record<string, unknown>) =>
	page.addInitScript(
		(value) => {
			localStorage.setItem('dominikcz/memo:settings', value);
		},
		JSON.stringify({ onboarded: true, ...settings })
	);

export const taskList = (page: Page) => page.getByRole('list', { name: 'Tasks' });
export const taskRows = (page: Page) => taskList(page).locator('li.item');
export const taskFields = (page: Page) => page.getByRole('textbox', { name: 'Task', exact: true });
/** The text of every TODO item, in the order shown on screen. */
export const taskTexts = (page: Page) =>
	taskFields(page).evaluateAll((fields) => fields.map((f) => (f as HTMLTextAreaElement).value));

/** Whichever editor the note type uses. */
const anyEditor = (page: Page) => editor(page).or(taskList(page));

export async function startNote(page: Page, type = 'Note') {
	await page.goto('./');
	await fab(page).click();
	await editor(page).waitFor();
	if (type !== 'Note') {
		await page.getByText(type, { exact: true }).click();
		await taskList(page).waitFor();
	}
}

/** Leaves the editor with the Back button; the note is stored on the way. */
export async function save(page: Page) {
	await button(page, 'Back').click();
	// The address alone changes for a moment before the note is stored, too.
	await fab(page).waitFor();
	await page.waitForURL('./');
}

/** The editor's note about the state of the automatic saving. */
export const saveStatus = (page: Page) => page.getByRole('status');

export async function open(page: Page, name: string) {
	await card(page, name).click();
	await anyEditor(page).waitFor();
}
