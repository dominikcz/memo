import { expect, test, type Page } from '@playwright/test';
import { question, seed, useSettings } from './helpers.ts';

const settingsToggle = (page: Page) =>
	page.getByRole('checkbox', { name: 'Notify me when something is due' });

/** The notifications shown so far, as the service worker of the app lists them. */
const shown = (page: Page) =>
	page.evaluate(async () => {
		const registration = await navigator.serviceWorker.ready;
		const notifications = await registration.getNotifications();
		return notifications
			.map(({ title, body }) => ({ title, body }))
			.sort((a, b) => a.title.localeCompare(b.title));
	});

// The headless shell, which Playwright uses by default, refuses notifications.
test.use({ channel: 'chromium' });

test.describe('Reminders', () => {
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
				{ title: 'Buy milk', body: expect.stringContaining('Shopping') },
				{ title: 'Call Ann', body: expect.stringContaining('09:30') }
			]);

		await page.evaluate(async () => {
			const registration = await navigator.serviceWorker.ready;
			(await registration.getNotifications()).forEach((notification) => notification.close());
		});
		await page.clock.fastForward('05:00');
		expect(await shown(page)).toEqual([]);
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
