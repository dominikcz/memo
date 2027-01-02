import { expect, test, type Page } from '@playwright/test';
import {
	answer,
	button,
	card,
	editor,
	open,
	question,
	save,
	seed,
	showView,
	startNote,
	storedNotes,
	taskFields,
	taskList,
	taskRows,
	taskTexts,
	title,
	useSettings
} from './helpers.ts';

const bodyOf = async (page: Page) => (await storedNotes(page))[0].body;
const field = (page: Page, index: number) => taskFields(page).nth(index);

/** Opens a stored TODO note with the given Markdown. */
async function openTodo(page: Page, body: string) {
	await seed(page, [{ title: 'List', type: 'todo', body }]);
	await open(page, 'List');
}

test.describe('To-do list editor', () => {
	test('Enter adds items, Tab nests them, and the card does not show subtasks', async ({
		page
	}) => {
		await startNote(page, 'To-do list');
		await title(page).fill('Shopping');
		await field(page, 0).click();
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
		await expect(taskRows(page).nth(1)).toHaveAttribute('data-depth', '1');
	});

	test('Enter opens a new item directly below, ready for typing', async ({ page }) => {
		await openTodo(page, '- [ ] a\n- [ ] b\n  - [ ] b1');
		await field(page, 0).click();
		await page.keyboard.press('Enter');
		await expect(field(page, 1)).toBeFocused();
		await page.keyboard.type('x');
		await field(page, 2).click();
		await page.keyboard.press('Enter');
		await page.keyboard.type('y');
		await save(page);

		expect(await bodyOf(page)).toBe('- [ ] a\n- [ ] x\n- [ ] b\n  - [ ] y\n  - [ ] b1');
	});

	test('an empty item stays a checkbox after saving and reopening', async ({ page }) => {
		await startNote(page, 'To-do list');
		await title(page).fill('Empty');
		await field(page, 0).click();
		await page.keyboard.type('A');
		await page.keyboard.press('Enter');
		await save(page);
		await open(page, 'Empty');

		await expect(taskRows(page).getByRole('checkbox')).toHaveCount(2);
		expect(await taskTexts(page)).toEqual(['A', '']);
	});

	test('the trash removes an item with its subtasks and undo brings it back', async ({ page }) => {
		await openTodo(page, '- [ ] a\n  - [ ] a1\n- [ ] b');
		await button(page, 'Delete task').first().click();
		expect(await taskTexts(page)).toEqual(['b']);

		await button(page, 'Undo').click();
		expect(await taskTexts(page)).toEqual(['a', 'a1', 'b']);
		await button(page, 'Redo').click();
		expect(await taskTexts(page)).toEqual(['b']);
		await button(page, 'Add new task').click();
		await page.keyboard.type('c');
		await save(page);

		expect(await bodyOf(page)).toBe('- [ ] b\n- [ ] c');
	});

	test('the last item can be deleted and the list stays empty', async ({ page }) => {
		await openTodo(page, '- [ ] only');
		await button(page, 'Delete task').click();
		await expect(taskRows(page)).toHaveCount(0);
		// The keyboard still belongs to the editor.
		await page.keyboard.press('Control+z');
		expect(await taskTexts(page)).toEqual(['only']);
		await button(page, 'Delete task').click();
		await save(page);

		expect(await bodyOf(page)).toBe('');
		await expect(card(page, 'List').getByRole('img', { name: 'to do' })).toHaveCount(0);
		await open(page, 'List');
		await expect(button(page, 'Add new task')).toBeVisible();
		await expect(taskRows(page)).toHaveCount(0);
		await button(page, 'Add new task').click();
		await page.keyboard.press('Backspace');
		await expect(taskRows(page)).toHaveCount(0);
	});

	test('Ctrl+Z undoes typing and Backspace removes an empty item', async ({ page }) => {
		await openTodo(page, '- [ ] a');
		await field(page, 0).click();
		await page.keyboard.press('End');
		await page.keyboard.type('bc');
		await page.keyboard.press('Control+z');
		await expect(field(page, 0)).toHaveValue('a');

		await page.keyboard.press('Enter');
		await expect(taskRows(page)).toHaveCount(2);
		await page.keyboard.press('Backspace');
		await expect(taskRows(page)).toHaveCount(1);
		await expect(field(page, 0)).toBeFocused();
	});

	test('dragging the handle reorders a subtree and dragging sideways nests it', async ({
		page
	}) => {
		await openTodo(page, '- [ ] a\n- [ ] b\n- [ ] c\n  - [ ] c1');
		const handle = (index: number) => button(page, 'Drag to reorder').nth(index);
		async function drag(index: number, target: number, dx = 0) {
			const from = (await handle(index).boundingBox())!;
			const to = (await taskRows(page).nth(target).boundingBox())!;
			const x = from.x + from.width / 2;
			await page.mouse.move(x, from.y + from.height / 2);
			await page.mouse.down();
			await page.mouse.move(x + dx, to.y + 3, { steps: 5 });
			await page.mouse.up();
		}

		await drag(2, 0);
		expect(await taskTexts(page)).toEqual(['c', 'c1', 'a', 'b']);
		// Dropped where it already is, one step to the right.
		await drag(3, 3, 40);
		await expect(taskRows(page).nth(3)).toHaveAttribute('data-depth', '1');
		await save(page);

		expect(await bodyOf(page)).toBe('- [ ] c\n  - [ ] c1\n- [ ] a\n  - [ ] b');
	});

	test('Alt with the arrows moves an item with its subtasks', async ({ page }) => {
		await openTodo(page, '- [ ] a\n- [ ] b\n  - [ ] b1');
		await field(page, 1).click();
		await page.keyboard.press('Alt+ArrowUp');
		expect(await taskTexts(page)).toEqual(['b', 'b1', 'a']);
		await expect(field(page, 0)).toBeFocused();
	});

	test('swiping right and left changes the level', async ({ page }) => {
		await openTodo(page, '- [ ] A\n- [ ] B');
		const swipe = async (from: number, to: number) => {
			const touch = { pointerType: 'touch', clientY: 100, bubbles: true };
			await field(page, 1).dispatchEvent('pointerdown', { ...touch, clientX: from });
			await field(page, 1).dispatchEvent('pointerup', { ...touch, clientX: to });
		};

		await swipe(100, 220);
		await expect(taskRows(page).nth(1)).toHaveAttribute('data-depth', '1');
		await swipe(220, 100);
		await expect(taskRows(page).nth(1)).toHaveAttribute('data-depth', '0');
	});

	test('task importance does not change note importance and has a single star', async ({
		page
	}) => {
		await startNote(page, 'To-do list');
		await title(page).fill('Stars');
		await field(page, 0).click();
		await page.keyboard.type('Urgent');
		await button(page, 'Important task').click();
		await expect(button(page, 'Important task')).toHaveAttribute('aria-pressed', 'true');
		await save(page);

		const starsCard = card(page, 'Stars');
		await expect(starsCard.getByRole('img', { name: 'important', exact: true })).toHaveCount(1);
		await expect(starsCard.getByRole('img', { name: 'important note' })).toHaveCount(0);

		await open(page, 'Stars');
		await expect(taskRows(page).getByRole('img', { name: 'Important' })).toHaveCount(1);
		await expect(field(page, 0)).toHaveValue('Urgent');
		await field(page, 0).click();
		await page.keyboard.press('End');
		await page.keyboard.type('!');
		await save(page);
		expect((await storedNotes(page))[0]).toMatchObject({
			body: '- [ ] ★ Urgent!',
			important: false
		});
	});

	test('editing another item keeps a link whose label ends its address', async ({ page }) => {
		const link = '- [ ] [map](https://example.org/map)';
		await openTodo(page, `${link}\n- [ ] Hotel`);
		await field(page, 1).click();
		await button(page, 'Important task').click();
		await save(page);

		expect(await bodyOf(page)).toBe(`${link}\n- [ ] ★ Hotel`);
	});

	test('a subtask star does not mark the parent task', async ({ page }) => {
		await openTodo(page, '- [ ] parent\n  - [ ] child');
		await field(page, 1).click();
		await button(page, 'Important task').click();
		await save(page);

		expect(await bodyOf(page)).toBe('- [ ] parent\n  - [ ] ★ child');
	});

	test('user sets a due date and the card does not show the marker', async ({ page }) => {
		await openTodo(page, '- [ ] Submit');
		await field(page, 0).click();
		await button(page, 'Task due date').click();
		await page.locator('.reminder-panel input').fill('2027-01-15T09:30');
		await expect(taskRows(page)).toContainText(/9:30\sAM/);
		await save(page);

		expect(await bodyOf(page)).toBe('- [ ] Submit [remind:2027-01-15 09:30]');
		await expect(card(page, 'List')).not.toContainText('remind');
		await expect(card(page, 'List')).toContainText(/9:30\sAM/);
	});

	test('Enter on a done item adds the new one directly below it', async ({ page }) => {
		await openTodo(page, '- [x] closed\n- [ ] open');
		expect(await taskTexts(page)).toEqual(['open', 'closed']);
		await field(page, 1).click();
		await page.keyboard.press('Enter');
		await expect(field(page, 2)).toBeFocused();
		await page.keyboard.type('next');
		await page.keyboard.press('Enter');
		await page.keyboard.type('last');
		expect(await taskTexts(page)).toEqual(['open', 'closed', 'next', 'last']);
		await save(page);
		expect(await bodyOf(page)).toBe('- [x] closed\n- [ ] next\n- [ ] last\n- [ ] open');

		// Stored as open items, so they are listed with the open ones the next time.
		await open(page, 'List');
		expect(await taskTexts(page)).toEqual(['next', 'last', 'open', 'closed']);
	});

	test('a done task drops under a “Done” header only visually', async ({ page }) => {
		await openTodo(page, '- [ ] first\n- [ ] second');
		await taskRows(page).first().getByRole('checkbox').check();

		expect(await taskTexts(page)).toEqual(['second', 'first']);
		await expect(page.getByRole('listitem').filter({ hasText: /^Done$/ })).toBeVisible();
		await save(page);
		// The time of completion is recorded whatever the order of done tasks.
		expect(await bodyOf(page)).toMatch(/^- \[x\] first \[done:[\d :.-]+\]\n- \[ \] second$/);
		await expect(card(page, 'List')).toContainText('1 done');
		await expect(card(page, 'List')).not.toContainText('done:');
	});

	test('checking a task with subtasks asks whether to check them too', async ({ page }) => {
		await openTodo(page, '- [ ] parent\n  - [ ] child\n    - [ ] grandchild\n- [ ] other');
		const parent = () => taskRows(page).filter({ has: page.locator('[data-value="parent"]') });
		const checked = () => taskRows(page).getByRole('checkbox', { checked: true });

		await parent().getByRole('checkbox').click();
		await expect(question(page)).toContainText('Should the subtasks be marked as done too?');
		await answer(page, 'Only this task');
		await expect(checked()).toHaveCount(1);
		// Nothing to ask: no subtask would change.
		await parent().getByRole('checkbox').click();
		await expect(checked()).toHaveCount(0);

		await parent().getByRole('checkbox').click();
		await answer(page, 'Mark all');
		await expect(checked()).toHaveCount(3);
		await parent().getByRole('checkbox').click();
		await expect(question(page)).toContainText('Should the subtasks be marked as not done too?');
		await answer(page, 'Mark all');
		await expect(checked()).toHaveCount(0);
		await expect(question(page)).toHaveCount(0);
	});

	test('changing the type turns every paragraph into an item and back', async ({ page }) => {
		const body = '# Title\n\nSome **bold** text\n\n- one';
		await seed(page, [{ title: 'Plan', body }]);
		await open(page, 'Plan');
		await page.getByText('To-do list', { exact: true }).click();
		await expect(taskRows(page)).toHaveCount(3);
		expect(await taskTexts(page)).toEqual(['Title', 'Some bold text', 'one']);
		await page.getByText('Note', { exact: true }).click();
		await expect(editor(page).locator('strong')).toHaveText('bold');
		await page.getByText('To-do list', { exact: true }).click();
		await save(page);

		expect((await storedNotes(page))[0]).toMatchObject({
			type: 'todo',
			body: '- [ ] Title\n- [ ] Some bold text\n- [ ] one'
		});
	});

	test('changing the type can be undone, also after an edit and another change', async ({
		page
	}) => {
		const body = 'Some **bold** text';
		await seed(page, [{ title: 'Plan', body }]);
		await open(page, 'Plan');
		const undo = button(page, 'Undo change');
		const choose = (type: string) => page.getByText(type, { exact: true }).click();
		await expect(undo).toHaveCount(0);

		await choose('To-do list');
		await undo.click();
		await expect(editor(page).locator('strong')).toHaveText('bold');
		await expect(undo).toHaveCount(0);

		await choose('To-do list');
		await choose('Note');
		await expect(editor(page).locator('strong')).toHaveText('bold');
		await expect(undo).toHaveCount(0);

		await choose('To-do list');
		await field(page, 0).fill('Some other text');
		await choose('Note');
		await expect(editor(page)).toHaveText('Some other text');
		await undo.click();
		await expect(question(page)).toContainText(
			'You’ll lose anything you’ve written since the change'
		);
		await answer(page, 'Cancel');
		await expect(editor(page)).toHaveText('Some other text');
		await undo.click();
		await answer(page, 'Undo change');
		await expect(editor(page).locator('strong')).toHaveText('bold');
		await expect(undo).toHaveCount(0);
		await save(page);
		expect((await storedNotes(page))[0]).toMatchObject({ type: 'note', body });
	});

	test('there is no change of the type to undo in a note without content', async ({ page }) => {
		await startNote(page);
		await page.getByText('To-do list', { exact: true }).click();
		await expect(field(page, 0)).toBeVisible();
		await expect(button(page, 'Undo change')).toHaveCount(0);
		// What is written there counts, though.
		await field(page, 0).fill('milk');
		await page.getByText('Note', { exact: true }).click();
		await button(page, 'Undo change').click();
		await expect(field(page, 0)).toHaveValue('milk');
	});

	test('the “Important” view shows notes and tasks with a star, but nothing done', async ({
		page
	}) => {
		await seed(page, [
			{ title: 'Project', type: 'todo', body: '- [ ] a\n  - [ ] ★ hidden treasure' },
			{ title: 'Finished', type: 'todo', body: '- [x] ★ old news' },
			{ title: 'Crucial', type: 'todo', body: '- [x] completed\n- [ ] pending', important: true },
			{ title: 'Ordinary' }
		]);
		await showView(page, 'Important');

		const cards = page.getByRole('list', { name: 'Notes' }).getByRole('heading');
		await expect(cards).toHaveText(['Project', 'Crucial']);
		await expect(card(page, 'Project')).toContainText('hidden treasure');
		await expect(card(page, 'Crucial')).toContainText('pending');
		await expect(page.getByText('completed')).toHaveCount(0);
		await open(page, 'Project');
		await expect(page).toHaveURL('note/seed-0/');
		await button(page, 'Back').click();
		await expect(cards).toHaveText(['Project', 'Crucial']);
	});

	test('grouped done tasks are hidden, and a done subtask comes with its parent', async ({
		page
	}) => {
		await useSettings(page, { groupDone: true });
		await openTodo(page, '- [ ] parent\n  - [ ] child\n- [ ] other');
		await taskRows(page).nth(1).getByRole('checkbox').click();

		expect(await taskTexts(page)).toEqual(['parent', 'other']);
		await button(page, 'Done (1)').click();
		expect(await taskTexts(page)).toEqual(['parent', 'other', 'child']);
		await expect(taskList(page).locator('li.context')).toHaveText(['parent']);
		await save(page);
		await expect(card(page, 'List')).toContainText('1 done');
		await expect(card(page, 'List')).not.toContainText('child');
	});

	test('done tasks can be listed in the order of completion', async ({ page }) => {
		await useSettings(page, { doneOrder: 'completion' });
		await openTodo(page, '- [ ] a\n- [ ] b\n- [ ] c');
		await taskRows(page).nth(1).getByRole('checkbox').click();
		await taskRows(page).first().getByRole('checkbox').click();

		expect(await taskTexts(page)).toEqual(['c', 'b', 'a']);
		await save(page);
		expect(await bodyOf(page)).toMatch(
			/^- \[x\] a \[done:[\d :.-]+\]\n- \[x\] b \[done:[\d :.-]+\]\n- \[ \] c$/
		);
		await expect(card(page, 'List')).not.toContainText('done:');
		await open(page, 'List');
		expect(await taskTexts(page)).toEqual(['c', 'b', 'a']);
	});

	test('done tasks can stay in place', async ({ page }) => {
		await useSettings(page, { doneOrder: 'inline' });
		await openTodo(page, '- [ ] a\n- [ ] b');
		await taskRows(page).first().getByRole('checkbox').click();

		expect(await taskTexts(page)).toEqual(['a', 'b']);
		await expect(taskRows(page).first()).toHaveClass(/checked/);
		await expect(page.getByRole('listitem').filter({ hasText: /^Done$/ })).toHaveCount(0);

		// Not on the card, which is about what is left to do.
		await save(page);
		await expect(card(page, 'List').getByRole('listitem')).toHaveText(['b']);
		await expect(card(page, 'List')).toContainText('1 done');
	});
});
