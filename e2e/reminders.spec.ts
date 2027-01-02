import { expect, test, type Page } from '@playwright/test';
import { button, card, messages, question, seed, useSettings } from './helpers.ts';

const settingsToggle = (page: Page) =>
	page.getByRole('checkbox', { name: 'Show due date reminders' });

/** Into a focused field for a date; the order of the day and the month depends on the system. */
async function typeYear(page: Page, year: string) {
	await page.keyboard.press('Tab');
	await page.keyboard.press('Tab');
	await page.keyboard.type(year);
}

type Shown = { title: string; body?: string };
type Recording = typeof globalThis & { shown: Shown[]; failures: number };

/** The notifications the browser has shown since the page was loaded. */
const shown = (page: Page) =>
	page.evaluate(() =>
		(globalThis as Recording).shown.toSorted((a, b) => a.title.localeCompare(b.title))
	);

// The headless shell, which Playwright uses by default for Chromium, refuses notifications.
test.use({
	channel: [
		async ({ browserName }, use) => use(browserName === 'chromium' ? 'chromium' : undefined),
		{ scope: 'worker' }
	]
});

test.describe('Reminders', () => {
	// Not read with `getNotifications()`: Chromium drops a notification from that list for good
	// when asked while it is being shown.
	test.beforeEach(({ page }) =>
		page.addInitScript(() => {
			const recording = globalThis as Recording;
			recording.shown = [];
			recording.failures = 0;
			const original = Object.getOwnPropertyDescriptor(
				ServiceWorkerRegistration.prototype,
				'showNotification'
			)!.value as (
				this: ServiceWorkerRegistration,
				title: string,
				options?: NotificationOptions
			) => Promise<void>;
			ServiceWorkerRegistration.prototype.showNotification = async function (title, options) {
				if (recording.failures-- > 0) throw new TypeError('Cannot show');
				await original.call(this, title, options);
				recording.shown.push({ title, body: options?.body });
			};
		})
	);

	test('turning notifications on shows one, and it is kept', async ({ page, context }) => {
		await context.grantPermissions(['notifications']);
		await page.goto('settings');

		await settingsToggle(page).check();
		await expect
			.poll(async () => (await shown(page)).map((n) => n.title))
			.toEqual(['Notifications are on']);
		await page.reload();
		await expect(settingsToggle(page)).toBeChecked();
	});

	test('a note and a task are announced when they become due, once', async ({ page, context }) => {
		await context.grantPermissions(['notifications']);
		await page.clock.install({ time: new Date('2027-01-15T09:00:00') });
		await useSettings(page, { notifications: true });
		await seed(page, [
			{ title: 'Call Ann', remindAt: '2027-01-15 09:30' },
			{
				title: 'Shopping',
				type: 'todo',
				body: '- [ ] Buy milk [remind:2027-01-15 09:30]\n- [x] Buy eggs [remind:2027-01-15 09:30]'
			},
			{ title: 'Put away', remindAt: '2027-01-15 09:30', archived: true },
			{ title: 'Long ago', remindAt: '2027-01-14 09:00' }
		]);
		expect(await shown(page)).toEqual([]);

		await page.clock.fastForward('31:00');
		await expect
			.poll(() => shown(page))
			.toEqual([
				{ title: 'Call Ann', body: expect.stringMatching(/9:30\sAM/) },
				{ title: 'Shopping: Buy milk', body: expect.stringMatching(/9:30\sAM/) }
			]);

		await page.clock.fastForward('05:00');
		expect(await shown(page)).toHaveLength(2);
	});

	test('a reminder that could not be shown is shown at the next try', async ({ page, context }) => {
		await context.grantPermissions(['notifications']);
		await page.clock.install({ time: new Date('2027-01-15T09:00:00') });
		await useSettings(page, { notifications: true });
		await seed(page, [{ title: 'Call Ann', remindAt: '2027-01-15 09:30' }]);
		await page.evaluate(() => void ((globalThis as Recording).failures = 1));

		const failed = page.waitForEvent('console', (message) =>
			message.text().includes('Cannot announce what is due')
		);
		await page.clock.fastForward('31:00');
		await failed;
		expect(await shown(page)).toEqual([]);

		await page.clock.fastForward('01:00');
		await expect.poll(async () => (await shown(page)).map((n) => n.title)).toEqual(['Call Ann']);
	});

	test('setting a due date while notifications are off offers to turn them on', async ({
		page,
		context
	}) => {
		await context.grantPermissions(['notifications']);
		await page.goto('note');
		await button(page, 'Advanced').click();
		await button(page, 'Add reminder').click();
		await page.getByLabel('Reminder').fill('2099-01-15T09:30');

		await messages(page).getByRole('button', { name: 'Turn on' }).click();
		await expect
			.poll(async () => (await shown(page)).map((n) => n.title))
			.toEqual(['Notifications are on']);
		await page.goto('settings');
		await expect(settingsToggle(page)).toBeChecked();
	});

	test('a new due date is filled in with the next full hour', async ({ page }) => {
		await page.clock.install({ time: new Date('2027-01-15T09:10:00') });
		await page.goto('note');
		await button(page, 'Advanced').click();
		await button(page, 'Add reminder').click();
		await expect(page.getByLabel('Reminder')).toHaveValue('2027-01-15T10:00');
		await button(page, 'Remove reminder').click();
		await expect(button(page, 'Add reminder')).toBeVisible();

		await page.getByText('To-do list', { exact: true }).click();
		await page.getByRole('textbox', { name: 'Task', exact: true }).click();
		await button(page, 'Task due date').click();
		await expect(page.getByLabel('Task due date', { exact: true }).last()).toHaveValue(
			'2027-01-15T10:00'
		);
	});

	for (const type of ['note', 'todo'] as const) {
		test(`the due date of a task is kept at once (${type})`, async ({ page }) => {
			await page.clock.install({ time: new Date('2027-01-15T09:10:00') });
			await seed(page, [{ title: 'Plans', type, body: '- [ ] Buy milk\n- [ ] Call Ann' }]);
			await card(page, 'Plans').click();
			const text = (index: number) =>
				type === 'note'
					? page.locator('.ProseMirror li p').nth(index)
					: page.getByRole('textbox', { name: 'Task', exact: true }).nth(index);
			const panel = page.getByRole('group', { name: 'Task due date' });
			const field = panel.getByLabel('Task due date');
			const due = page.locator('.due, .task-reminder').filter({ visible: true });

			await text(0).click();
			await button(page, 'Task due date').click();
			await expect(field).toBeFocused();
			await expect(field).toHaveValue('2027-01-15T10:00');
			await expect(due).toHaveText(/10:00\sAM/);
			await typeYear(page, '2028');
			await expect(field).toHaveValue('2028-01-15T10:00');
			await expect(due).toHaveText(/2028/);

			await text(1).click();
			await expect(panel).toBeHidden();
			await due.click();
			await expect(field).toHaveValue('2028-01-15T10:00');
			await button(page, 'Remove reminder').click();
			await expect(panel).toBeHidden();
			await expect(due).toHaveCount(0);
		});
	}

	test('each new reminder asks about notifications that are off', async ({ page }) => {
		await seed(page, [{ title: 'Plans', type: 'todo', body: '- [ ] Buy milk' }]);
		await card(page, 'Plans').click();
		const question = messages(page).getByText('Notifications are off', { exact: false });
		await button(page, 'Advanced').click();
		await button(page, 'Add reminder').click();
		await expect(question).toBeVisible();
		await messages(page).getByRole('button', { name: 'Dismiss message' }).click();
		await expect(question).toBeHidden();

		await page.getByRole('textbox', { name: 'Task', exact: true }).click();
		await button(page, 'Task due date').click();
		await expect(question).toBeVisible();

		await messages(page).getByRole('button', { name: "Don't ask again" }).click();
		await expect(question).toBeHidden();
		await button(page, 'Remove reminder').last().click();
		await page.reload();
		await button(page, 'Advanced').click();
		await page.getByRole('textbox', { name: 'Task', exact: true }).click();
		await button(page, 'Task due date').click();
		await expect(page.getByRole('group', { name: 'Task due date' })).toBeVisible();
		await expect(messages(page)).toHaveCount(0);

		// The settings show the choice and take it back.
		await page.goto('settings');
		const offer = page.getByRole('checkbox', {
			name: 'Show a warning when you set a due date with notifications off'
		});
		await expect(offer).not.toBeChecked();
		await offer.check();
		await page.goto('note');
		await button(page, 'Advanced').click();
		await button(page, 'Add reminder').click();
		await expect(question).toBeVisible();
	});

	test('a year can be typed into the reminder of a note', async ({ page }) => {
		await page.clock.install({ time: new Date('2027-01-15T09:10:00') });
		await page.goto('note');
		await button(page, 'Advanced').click();
		await button(page, 'Add reminder').click();
		const field = page.getByLabel('Reminder', { exact: true });
		await field.focus();
		await typeYear(page, '2028');
		await expect(field).toHaveValue('2028-01-15T10:00');
	});

	test('a card shows the date at its task, and below the date of the note', async ({ page }) => {
		await seed(page, [
			{
				title: 'Trip',
				type: 'todo',
				remindAt: '2099-03-01 08:00',
				body: '- [ ] Book [remind:2099-01-15 09:30]\n- [ ] Pack'
			},
			{ title: 'Bills', type: 'todo', body: '- [ ] Rent [remind:2099-02-01 10:00]' }
		]);
		const dates = (name: string) => card(page, name).getByRole('img', { name: /^due / });

		await expect(
			card(page, 'Trip')
				.getByRole('listitem')
				.filter({ hasText: 'Book' })
				.getByRole('img', {
					name: /^due Jan 15, 2099, 9:30\sAM$/
				})
		).toBeVisible();
		await expect(dates('Trip')).toHaveCount(1);
		await expect(card(page, 'Trip').getByLabel(/^due Mar 1, 2099, 8:00\sAM$/)).toBeVisible();
		// The only date of this card is at its task, so it is not repeated below.
		await expect(card(page, 'Bills').getByLabel(/^due /)).toHaveCount(1);
	});

	test('a refused permission leaves them off and says what to do', async ({ page }) => {
		await page.addInitScript(() => {
			Object.defineProperty(Notification, 'permission', { get: () => 'denied' });
			Notification.requestPermission = () => Promise.resolve('denied');
		});
		await page.goto('settings');

		await settingsToggle(page).click();
		await expect(settingsToggle(page)).not.toBeChecked();
		await expect(page.getByText('Notifications are blocked.')).toBeVisible();
		await expect(question(page)).toBeHidden();
	});
});
