import { expect, test, type Page } from '@playwright/test';
import { button, card, seed } from './helpers.ts';

const picker = (page: Page) => page.locator('select:visible');
const language = (page: Page) => page.locator('html').getAttribute('lang');

test.describe('Language', () => {
	test.describe('of the browser', () => {
		test.use({ locale: 'pl-PL', storageState: { cookies: [], origins: [] } });

		test('is used at first, and can be changed on the first screen', async ({ page }) => {
			await page.goto('./');
			await expect(page.getByRole('heading', { name: 'Witaj w Memo' })).toBeVisible();
			expect(await language(page)).toBe('pl');

			await picker(page).selectOption({ label: 'Deutsch' });
			await expect(page.getByRole('heading', { name: 'Willkommen bei Memo' })).toBeVisible();
			await button(page, 'Los geht’s').click();
			await expect(page.getByText('Beginne mit einem Gedanken')).toBeVisible();
			await page.reload();
			await expect(page.getByText('Beginne mit einem Gedanken')).toBeVisible();
			expect(await language(page)).toBe('de');
		});
	});

	test.describe('the app does not speak', () => {
		test.use({ locale: 'ja-JP' });

		test('is replaced by English', async ({ page }) => {
			await page.goto('./');
			await expect(page.getByText('Start with one thought')).toBeVisible();
		});
	});

	test('changes in the settings without a reload, along with dates and plurals', async ({
		page
	}) => {
		await seed(page, [
			{ title: 'One', remindAt: '2099-01-15 09:30', labels: ['Home'] },
			{ title: 'Two', labels: ['Home'] }
		]);
		await page.getByRole('link', { name: 'Settings' }).click();
		await page.evaluate(() => ((window as { kept?: boolean }).kept = true));
		// Whoever does not know the language in use finds the setting by the word for it.
		await page.getByRole('searchbox', { name: 'Filter settings' }).fill('język');
		await picker(page).selectOption({ label: 'Polski' });

		await expect(page.getByRole('heading', { name: 'Ustawienia', exact: true })).toBeVisible();
		await expect(page).toHaveTitle('Ustawienia - Memo');
		await page.getByRole('searchbox', { name: 'Filtruj ustawienia' }).fill('');
		await expect(page.getByText('2 notatki', { exact: true })).toBeVisible();
		const documentation = page.getByRole('link', { name: 'Otwórz dokumentację' });
		await expect(documentation).toHaveAttribute('href', '/memo/doc/pl/');
		await page.getByRole('radio', { name: /^Długi/ }).check();
		expect(await page.evaluate(() => (window as { kept?: boolean }).kept)).toBe(true);

		await button(page, 'Wstecz').click();
		await expect(card(page, 'One')).toContainText('czwartek, 15 stycznia 2099, 09:30');
	});
});
