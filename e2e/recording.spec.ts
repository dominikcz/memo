import { expect, test, type Page } from '@playwright/test';
import {
	button,
	editor,
	messages,
	startNote,
	storedAttachments,
	storedNotes,
	save
} from './helpers.ts';

// A generated tone and picture stand in for the microphone and the camera.
test.use({
	launchOptions: {
		args: ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream']
	},
	permissions: ['microphone', 'camera']
});

const dialog = (page: Page) => page.getByRole('dialog', { name: 'Record' });

/** The level meter follows the fake tone, which shows that the microphone is heard. */
const level = (page: Page) =>
	dialog(page).getByRole('meter', { name: 'Microphone level' }).getAttribute('aria-valuenow');

test.describe('Recording', () => {
	test('shows the microphone level and the time, and attaches the recording', async ({ page }) => {
		await startNote(page);
		await button(page, 'Record').click();
		await expect(dialog(page)).toContainText('the microphone is listening');
		await expect.poll(() => level(page).then(Number)).toBeGreaterThan(0);

		await button(page, 'Start recording').click();
		await expect(dialog(page)).toContainText('Recording 0:01');
		await button(page, 'Stop and add').click();

		await expect(dialog(page)).toHaveCount(0);
		// A player inside the text, which its button removes; undo brings it back.
		const player = editor(page).locator('audio');
		await expect(player).toBeVisible();
		await button(page, 'Remove ' + (await editor(page).locator('.name').innerText())).click();
		await expect(player).toHaveCount(0);
		await button(page, 'Undo').click();
		await expect(player).toBeVisible();
		await save(page);
		expect((await storedNotes(page))[0].body).toMatch(/^\[Recording [\d .-]+\.weba\]\(memo:/);
		expect(await storedAttachments(page)).toHaveLength(1);
	});

	test('takes a photo and records video into a TODO list', async ({ page }) => {
		await startNote(page, 'TODO list');
		await button(page, 'Record').click();
		await dialog(page).getByRole('button', { name: 'Photo' }).click();
		const preview = dialog(page).getByLabel('Camera preview');
		await expect
			.poll(() => preview.evaluate((v: HTMLVideoElement) => v.videoWidth))
			.toBeGreaterThan(0);
		await button(page, 'Take photo').click();
		await expect(page.getByRole('img', { name: /^Photo / })).toBeVisible();

		await button(page, 'Record').click();
		await dialog(page).getByRole('button', { name: 'Video' }).click();
		await button(page, 'Start recording').click();
		await expect(dialog(page)).toContainText('Recording 0:01');
		await button(page, 'Stop and add').click();

		await expect(page.locator('video[aria-label^="Recording "]')).toBeVisible();
	});

	test('going back does not lose a recording in progress', async ({ page }) => {
		await startNote(page);
		await button(page, 'Record').click();
		await button(page, 'Start recording').click();
		await expect(dialog(page)).toContainText('Recording 0:01');
		await page.goBack();

		await expect(messages(page)).toContainText('Stop or discard the recording first');
		await expect(dialog(page)).toContainText('Recording');
		await button(page, 'Stop and add').click();
		await expect(editor(page).locator('audio')).toBeVisible();
		await save(page);
	});

	test('discarding attaches nothing', async ({ page }) => {
		await startNote(page);
		await button(page, 'Record').click();
		await button(page, 'Start recording').click();
		await page.keyboard.press('Escape');
		await expect(dialog(page)).toBeVisible();
		await button(page, 'Discard').click();

		await expect(dialog(page)).toHaveCount(0);
		await expect(editor(page)).toHaveText('');
		expect(await storedAttachments(page)).toHaveLength(0);
	});

	test('asks for the camera alone when the browser refuses it with the microphone', async ({
		page
	}) => {
		// What Firefox for Android does once the microphone is remembered as allowed.
		await page.addInitScript(() => {
			const devices = navigator.mediaDevices;
			const ask = devices.getUserMedia.bind(devices);
			devices.getUserMedia = (wanted) =>
				wanted?.audio && wanted.video
					? Promise.reject(new DOMException('no', 'NotAllowedError'))
					: ask(wanted);
		});
		await startNote(page);
		await button(page, 'Record').click();
		await dialog(page).getByRole('button', { name: 'Video' }).click();

		await button(page, 'Start recording').click();
		await expect(dialog(page)).toContainText('Recording 0:01');
		await button(page, 'Stop and add').click();
		await expect(editor(page).locator('video')).toBeVisible();
	});

	test('explains a denied microphone, and tries again', async ({ page }) => {
		await page.addInitScript(() => {
			const devices = navigator.mediaDevices;
			const ask = devices.getUserMedia.bind(devices);
			let allowed = false;
			Object.assign(window, { allow: () => (allowed = true) });
			devices.getUserMedia = (wanted) =>
				allowed ? ask(wanted) : Promise.reject(new DOMException('no', 'NotAllowedError'));
		});
		await startNote(page);
		await button(page, 'Record').click();

		await expect(dialog(page).getByRole('alert')).toContainText(
			'Access to the microphone is blocked'
		);
		await page.evaluate(() => (window as unknown as { allow: () => void }).allow());
		await button(page, 'Try again').click();
		await expect(button(page, 'Start recording')).toBeEnabled();
	});
});
