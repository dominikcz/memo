import { expect, test, type Locator, type Page } from '@playwright/test';
import { button, card, open, save, seed, startNote, title } from './helpers.ts';

const cards = (page: Page) => page.getByRole('list', { name: 'Notes' }).getByRole('heading');
const storedSettings = (page: Page) =>
	page.evaluate(
		() => JSON.parse(localStorage.getItem('dominikcz/memo:settings') ?? '{}') as object
	);
const accentOf = (page: Page) =>
	page
		.locator('header span')
		.first()
		.evaluate((e) => getComputedStyle(e).backgroundColor);

test.describe('First run', () => {
	test.use({ storageState: { cookies: [], origins: [] } });

	test('asks for the accent color and layout once', async ({ page }) => {
		await page.goto('./');
		await expect(page.getByRole('heading', { name: 'Welcome to Memo' })).toBeVisible();
		await expect(page.getByRole('radio', { name: 'Grid' })).toBeChecked();
		await page.getByRole('radio', { name: 'Teal' }).check({ force: true });
		await page.getByText('List', { exact: true }).click();
		await button(page, 'Get started').click();

		await expect(page.getByRole('heading', { name: 'Start with one thought' })).toBeVisible();
		await page.reload();
		await expect(page.getByRole('heading', { name: 'Start with one thought' })).toBeVisible();
		expect(await storedSettings(page)).toMatchObject({
			accent: '#0f766e',
			view: 'list',
			onboarded: true
		});
		expect(await accentOf(page)).toBe('rgb(15, 118, 110)');
	});

	test('a small screen starts with the list layout', async ({ page }) => {
		await page.setViewportSize({ width: 390, height: 800 });
		await page.goto('./');

		await expect(page.getByRole('radio', { name: 'List' })).toBeChecked();
	});

	test('a custom color stays readable', async ({ page }) => {
		await page.emulateMedia({ colorScheme: 'light' });
		await page.goto('./');
		await button(page, 'Custom accent color').click();
		await page.getByRole('textbox', { name: 'hex color' }).fill('#ffff00');
		// The ready accents are on the screen already, so the popover has only the editor.
		await expect(page.getByRole('group', { name: 'Preset colors' })).toHaveCount(0);
		await page.keyboard.press('Escape');
		await expect(button(page, 'Custom accent color (selected)')).toBeVisible();
		await button(page, 'Get started').click();

		// Pure yellow would be invisible on a light background, so a darker shade is used.
		expect(await accentOf(page)).not.toBe('rgb(255, 255, 0)');
		expect(await storedSettings(page)).toMatchObject({ accent: '#ffff00' });
	});
});

test.describe('Home screen', () => {
	test('encourages to write the first note and hides filters', async ({ page }) => {
		await page.goto('./');

		await expect(page.getByRole('heading', { name: 'Start with one thought' })).toBeVisible();
		await expect(page.getByRole('group', { name: 'Label filter' })).toHaveCount(0);
	});

	test('shows label filters only when some label is in use', async ({ page }) => {
		await seed(page, [{ title: 'Plain' }, { title: 'Old', labels: ['Gone'], archived: true }]);

		await expect(cards(page)).toHaveText(['Plain']);
		await expect(page.getByRole('group', { name: 'Label filter' })).toHaveCount(0);
	});

	test('sorts by creation by default and remembers another choice', async ({ page }) => {
		await seed(page, [{ title: 'Newer' }, { title: 'Older' }]);
		await open(page, 'Older');
		await title(page).fill('Older, edited');
		await save(page);
		await expect(cards(page)).toHaveText(['Newer', 'Older, edited']);

		await page.getByRole('link', { name: 'Settings' }).click();
		await expect(page.getByRole('radio', { name: 'Recently created' })).toBeChecked();
		await page.getByRole('radio', { name: 'Recently updated' }).check();
		await button(page, 'Back').click();
		await page.reload();
		await expect(cards(page)).toHaveText(['Older, edited', 'Newer']);
	});

	test('the grid packs cards like masonry and the list has one column', async ({ page }) => {
		await page.setViewportSize({ width: 900, height: 800 });
		await seed(page, [
			{ title: 'Tall', body: '1\n\n2\n\n3\n\n4\n\n5' },
			{ title: 'B' },
			{ title: 'C' },
			{ title: 'D' }
		]);
		const box = async (name: string) => (await card(page, name).boundingBox())!;

		// Three columns: the fourth card goes right under the shortest one, not under the tallest.
		await expect
			.poll(async () => (await box('D')).y - (await box('B')).y)
			.toBeLessThan((await box('Tall')).height);
		expect((await box('D')).x).toBe((await box('B')).x);

		await page.getByRole('link', { name: 'Settings' }).click();
		await page.getByText('List', { exact: true }).click();
		await button(page, 'Back').click();
		await expect.poll(async () => (await box('B')).x).toBe((await box('Tall')).x);
		expect((await box('B')).y).toBeGreaterThan((await box('Tall')).y + (await box('Tall')).height);
	});

	for (const view of ['list', 'grid'] as const) {
		test(`header, cards and the add button end at the same edge in the ${view} layout`, async ({
			page
		}) => {
			await page.setViewportSize({ width: 1600, height: 800 });
			await page.addInitScript((view) => {
				localStorage.setItem('dominikcz/memo:settings', JSON.stringify({ onboarded: true, view }));
			}, view);
			await seed(page, [{ title: 'Only' }]);

			const rightEdge = async (locator: Locator) => {
				const box = (await locator.boundingBox())!;
				return Math.round(box.x + box.width);
			};
			const cards = await rightEdge(page.getByRole('list', { name: 'Notes' }));
			expect(await rightEdge(page.getByRole('link', { name: 'Settings' }))).toBe(cards);
			expect(await rightEdge(page.getByRole('link', { name: 'New note' }))).toBe(cards);
		});
	}

	test('a note created now appears first', async ({ page }) => {
		await seed(page, [{ title: 'Existing' }]);
		await startNote(page);
		await title(page).fill('Fresh');
		await save(page);

		await expect(cards(page)).toHaveText(['Fresh', 'Existing']);
	});
});
