import { expect, test, type Page } from '@playwright/test';
import {
	answer,
	button,
	card,
	clickIn,
	editor,
	errorMessages,
	messages,
	noteAction,
	open,
	question,
	save,
	seed,
	showView,
	startNote,
	storedAttachments,
	storedNotes,
	title,
	undoNotice,
	useSettings
} from './helpers.ts';

const bodyOf = async (page: Page) => (await storedNotes(page))[0].body;
const bold = (page: Page) => button(page, 'Bold');

test.describe('Editor', () => {
	test('Bold stays inactive after start, hover, click and double-click', async ({ page }) => {
		await startNote(page);
		await expect(bold(page)).toHaveAttribute('aria-pressed', 'false');
		await bold(page).hover();
		await expect(bold(page)).toHaveAttribute('aria-pressed', 'false');

		await editor(page).click({ position: { x: 200, y: 150 } });
		await page.keyboard.type('plain word');
		await expect(bold(page)).toHaveAttribute('aria-pressed', 'false');

		await editor(page).getByText('plain word').dblclick();
		await expect(bold(page)).toHaveAttribute('aria-pressed', 'false');
		await expect(button(page, 'Italic')).toHaveAttribute('aria-pressed', 'false');
		await expect(editor(page).locator('strong, em')).toHaveCount(0);
	});

	test('a formatting button applies to the selection and keeps it', async ({ page }) => {
		await startNote(page);
		await title(page).fill('Format');
		await clickIn(editor(page));
		await page.keyboard.type('strong');
		await page.keyboard.press('Shift+Home');
		await bold(page).click();

		await expect(bold(page)).toHaveAttribute('aria-pressed', 'true');
		await button(page, 'Italic').click();
		await expect(button(page, 'Italic')).toHaveAttribute('aria-pressed', 'true');
		await save(page);
		expect(await bodyOf(page)).toBe('**_strong_**');
	});

	test('a wide table does not widen the page of a phone', async ({ page }) => {
		await page.setViewportSize({ width: 390, height: 740 });
		const row = '| one | two | three | four | five | six |';
		await seed(page, [{ title: 'Wide', body: `${row}\n${'| --- '.repeat(6)}|\n${row}` }]);
		await open(page, 'Wide');

		await expect(editor(page).getByRole('table')).toBeVisible();
		expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
	});

	test('a table is saved as Markdown, not HTML', async ({ page }) => {
		await startNote(page);
		await title(page).fill('Table');
		await clickIn(editor(page));
		await button(page, 'Insert table').click();
		await page.keyboard.type('Name');
		await page.keyboard.press('Tab');
		await page.keyboard.type('Quantity');
		await button(page, 'Add column').click();
		await page.keyboard.press('ArrowDown');
		await button(page, 'Delete row').click();
		await button(page, 'Add row').click();
		await save(page);

		const body = await bodyOf(page);
		expect(body).toMatch(/^\| Name \| Quantity \|/);
		expect(body).not.toContain('<');
		await expect(card(page, 'Table')).toContainText('Name · Quantity');
		await open(page, 'Table');
		await expect(editor(page).locator('th')).toHaveCount(3);
		await expect(editor(page).locator('tr')).toHaveCount(3);
	});

	test('a task list inside a note can mark single tasks', async ({ page }) => {
		await startNote(page);
		await title(page).fill('Mixed');
		await clickIn(editor(page));
		await button(page, 'Task list').click();
		await page.keyboard.type('call');
		await button(page, 'Important task').click();
		await button(page, 'Task due date').click();
		await page.locator('.reminder-panel input').fill('2027-01-15T09:30');
		await save(page);

		expect(await bodyOf(page)).toBe('- [ ] ★ call [remind:2027-01-15 09:30]');
	});

	test('toolbar buttons keep their places and only change availability', async ({ page }) => {
		await startNote(page);
		const toolbar = page.getByRole('toolbar', { name: 'Formatting' });
		const layout = () =>
			toolbar
				.getByRole('button')
				.evaluateAll((buttons) =>
					buttons.map((b) => `${b.ariaLabel} ${b.getBoundingClientRect().x}`)
				);
		await clickIn(editor(page));
		const initial = await layout();
		for (const name of ['Important task', 'Add row', 'Delete table']) {
			await expect(button(page, name)).toBeDisabled();
		}

		await button(page, 'Task list').click();
		await expect(button(page, 'Important task')).toBeEnabled();
		expect(await layout()).toEqual(initial);
		await button(page, 'Task list').click();
		await button(page, 'Insert table').click();
		await expect(button(page, 'Add row')).toBeEnabled();
		await expect(button(page, 'Important task')).toBeDisabled();
		expect(await layout()).toEqual(initial);
	});

	test('raw HTML from the content is not executed', async ({ page }) => {
		const html =
			'<img src="x" onerror="window.__xss = 1">\n\na <script>window.__xss = 2</script> b';
		await seed(page, [{ title: 'Attack', body: html }]);
		await open(page, 'Attack');

		await expect(editor(page)).toContainText('onerror');
		await expect(editor(page).locator('img[src="x"], script')).toHaveCount(0);
		expect(await page.evaluate(() => '__xss' in window)).toBe(false);
	});

	test('advanced options are collapsed by default', async ({ page }) => {
		await startNote(page);

		await expect(button(page, 'Advanced')).toHaveAttribute('aria-expanded', 'false');
		await expect(page.getByRole('checkbox', { name: 'Important note' })).toBeHidden();
	});

	test('user sets a label, importance and due date, and the section opens by itself', async ({
		page
	}) => {
		await startNote(page);
		await title(page).fill('Meeting');
		await button(page, 'Advanced').click();
		await page.getByRole('textbox', { name: 'New label' }).fill('Work');
		await page.keyboard.press('Enter');
		await page.getByRole('checkbox', { name: 'Important note' }).check();
		await button(page, 'Add reminder').click();
		await page.getByLabel('Reminder').fill('2027-01-15T09:30');
		await page.getByRole('radio', { name: 'green' }).check({ force: true });
		await save(page);

		const meetingCard = card(page, 'Meeting');
		await expect(meetingCard.getByRole('img', { name: 'important note' })).toBeVisible();
		await expect(meetingCard.getByRole('img', { name: 'color green' })).toBeVisible();
		await expect(meetingCard).toContainText(/9:30\sAM/);
		await expect(meetingCard).toContainText('Work');

		await open(page, 'Meeting');
		await expect(button(page, 'Advanced')).toHaveAttribute('aria-expanded', 'true');
		await expect(page.getByLabel('Reminder')).toHaveValue('2027-01-15T09:30');
	});
});

test.describe('Dictation', () => {
	/** A recognition that hears one phrase as soon as it starts. */
	const fakeSpeech = (page: Page) =>
		page.addInitScript(() => {
			const fake = class {
				onresult: ((event: object) => void) | null = null;
				onend: (() => void) | null = null;
				start() {
					setTimeout(() =>
						this.onresult?.({ resultIndex: 0, results: [[{ transcript: ' buy milk ' }]] })
					);
				}
				stop() {
					this.onend?.();
				}
			};
			Object.assign(window, { SpeechRecognition: fake, webkitSpeechRecognition: fake });
		});

	test('asks once about the online service and types the phrase', async ({ page }) => {
		await fakeSpeech(page);
		await startNote(page);
		await button(page, 'Dictate').click();
		await answer(page, 'Continue');
		await expect(editor(page)).toHaveText('buy milk');
		await expect(button(page, 'Dictate')).toHaveAttribute('aria-pressed', 'true');

		await button(page, 'Dictate').click();
		await expect(button(page, 'Dictate')).toHaveAttribute('aria-pressed', 'false');
		await button(page, 'Dictate').click();
		await expect(editor(page)).toHaveText('buy milk buy milk');
		await expect(question(page)).toHaveCount(0);
	});

	test('listens for the language of the app, or the one picked in the settings', async ({
		page
	}) => {
		await useSettings(page, { language: 'pl', speechConsent: true });
		await page.addInitScript(() => {
			const asked: string[] = [];
			const fake = class {
				static available = ({ langs }: { langs: string[] }) => {
					asked.push(...langs);
					return Promise.resolve('unavailable');
				};
				lang = '';
				start() {
					asked.push(this.lang);
				}
				stop() {}
			};
			Object.assign(window, { asked, SpeechRecognition: fake, webkitSpeechRecognition: fake });
		});
		const asked = () => page.evaluate(() => (window as unknown as { asked: string[] }).asked);
		await page.goto('./');
		await page.getByRole('link', { name: 'Nowa notatka' }).click();
		await button(page, 'Dyktuj').click();
		await expect.poll(asked).toEqual(['pl-PL', 'pl-PL']);

		await button(page, 'Wstecz').click();
		await page.getByRole('link', { name: 'Ustawienia' }).click();
		await page
			.getByRole('combobox', { name: 'Język dyktowania' })
			.selectOption({ label: 'Italiano' });
		await button(page, 'Wstecz').click();
		await page.getByRole('link', { name: 'Nowa notatka' }).click();
		await button(page, 'Dyktuj').click();
		await expect.poll(asked).toEqual(['pl-PL', 'pl-PL', 'it-IT', 'it-IT']);
	});

	test('the language is shown and can be changed while dictating', async ({ page }) => {
		await useSettings(page, { speechConsent: true });
		await page.addInitScript(() => {
			const fake = class {
				lang = '';
				onaudiostart: (() => void) | null = null;
				onresult: ((event: object) => void) | null = null;
				onerror: ((event: { error: string }) => void) | null = null;
				onend: (() => void) | null = null;
				start() {
					setTimeout(() => {
						if (this.lang === 'ca-ES') {
							this.onerror?.({ error: 'service-not-allowed' });
							this.onend?.();
							return;
						}
						this.onaudiostart?.();
						this.onresult?.({ resultIndex: 0, results: [[{ transcript: this.lang }]] });
					});
				}
				stop() {
					setTimeout(() => this.onend?.());
				}
			};
			Object.assign(window, { SpeechRecognition: fake, webkitSpeechRecognition: fake });
		});
		await startNote(page, 'TODO list');
		const field = page.getByRole('textbox', { name: 'Task', exact: true });
		await field.fill('Said:');
		await button(page, 'Dictate').click();
		const panel = page.getByRole('region', { name: 'Dictation' });
		const language = panel.getByRole('combobox', { name: 'Dictation language' });
		await expect(language).toHaveValue('en-US');
		await expect(field).toHaveValue('Said: en-US');

		await language.selectOption('pl-PL');
		await expect(field).toHaveValue('Said: en-US pl-PL');
		await expect(panel).toContainText('Listening…');
		await expect(language).toHaveValue('pl-PL');
		await expect(messages(page)).toHaveCount(0);

		// The button in the toolbar ends it for good, also while the language is being switched.
		await language.selectOption('it-IT');
		await button(page, 'Dictate').click();
		await expect(panel).toHaveCount(0);
		await button(page, 'Dictate').click();
		await expect(language).toHaveValue('it-IT');
		await language.selectOption('pl-PL');
		await expect(field).toHaveValue(/pl-PL$/);

		// One the browser does not know is given up, and the one before comes back.
		await language.selectOption('ca-ES');
		await expect(errorMessages(page)).toContainText('does not support the chosen language (ca-ES)');
		await expect(panel).toHaveCount(0);
		await button(page, 'Dictate').click();
		await expect(language).toHaveValue('pl-PL');
		// The message is still there, above the panel, on a phone too.
		for (const width of [1280, 390]) {
			await page.setViewportSize({ width, height: 700 });
			await expect
				.poll(async () => {
					const message = (await errorMessages(page).boundingBox())!;
					return message.y + message.height <= (await panel.boundingBox())!.y;
				})
				.toBe(true);
		}
		await button(page, 'Stop').click();
		await expect(panel).toHaveCount(0);
	});

	for (const [state, advice] of [
		['granted', 'The speech service of your phone is not allowed to use the microphone'],
		['denied', 'find your browser among the apps']
	]) {
		test(`on a phone says who may not use the microphone (${state} to the page)`, async ({
			page
		}) => {
			await useSettings(page, { speechConsent: true });
			await page.addInitScript((state) => {
				const fake = class {
					onerror: ((event: { error: string }) => void) | null = null;
					onend: (() => void) | null = null;
					start() {
						setTimeout(() => {
							this.onerror?.({ error: 'not-allowed' });
							this.onend?.();
						});
					}
				};
				Object.assign(window, { SpeechRecognition: fake, webkitSpeechRecognition: fake });
				Object.defineProperty(navigator, 'userAgent', { value: 'Mozilla/5.0 (Linux; Android 13)' });
				navigator.permissions.query = () => Promise.resolve({ state } as PermissionStatus);
			}, state);
			await startNote(page);
			await button(page, 'Dictate').click();
			await expect(errorMessages(page)).toContainText(advice);
			await expect(errorMessages(page)).toHaveCount(1);
			await expect(page.getByRole('region', { name: 'Dictation' })).toHaveCount(0);
		});
	}

	test('adds the phrase to the TODO item being edited', async ({ page }) => {
		await fakeSpeech(page);
		await startNote(page, 'TODO list');
		const field = page.getByRole('textbox', { name: 'Task', exact: true });
		await field.fill('Shop:');
		await field.focus();
		await button(page, 'Dictate').click();
		await answer(page, 'Continue');

		await expect(field).toHaveValue('Shop: buy milk');
	});

	test('replaces the text selected in a note', async ({ page }) => {
		await fakeSpeech(page);
		await startNote(page);
		await clickIn(editor(page));
		await page.keyboard.type('call mom today');
		for (let i = 0; i < 'today'.length; i++) await page.keyboard.press('ArrowLeft');
		// The space after the word is selected too, as after a double click on Windows.
		for (let i = 0; i < 'mom '.length; i++) await page.keyboard.press('Shift+ArrowLeft');
		await button(page, 'Dictate').click();
		await answer(page, 'Continue');
		await expect(editor(page)).toHaveText('call buy milk today');

		await button(page, 'Dictate').click();
		await button(page, 'Dictate').click();
		await expect(editor(page)).toHaveText('call buy milk buy milk today');
	});

	test('replaces the text selected in a TODO item and goes on from there', async ({ page }) => {
		await fakeSpeech(page);
		await startNote(page, 'TODO list');
		const field = page.getByRole('textbox', { name: 'Task', exact: true });
		await field.fill('call mom today');
		// A double click on Windows takes the space after the word with it.
		await field.evaluate((element: HTMLTextAreaElement) => element.setSelectionRange(5, 9));
		await button(page, 'Dictate').click();
		await answer(page, 'Continue');
		await expect(field).toHaveValue('call buy milk today');

		await button(page, 'Dictate').click();
		await button(page, 'Dictate').click();
		await expect(field).toHaveValue('call buy milk buy milk today');
	});

	test('records nothing when the user does not agree', async ({ page }) => {
		await fakeSpeech(page);
		await startNote(page);
		await button(page, 'Dictate').click();
		await answer(page, 'Cancel');

		await expect(button(page, 'Dictate')).toHaveAttribute('aria-pressed', 'false');
		await expect(editor(page)).toHaveText('');
	});

	test('shows that it is listening and what it hears, until the browser ends', async ({ page }) => {
		await page.addInitScript(() => {
			const fake = class {
				onaudiostart: (() => void) | null = null;
				onspeechstart: (() => void) | null = null;
				onresult: ((event: object) => void) | null = null;
				onend: (() => void) | null = null;
				start() {
					setTimeout(() => {
						this.onaudiostart?.();
						this.onspeechstart?.();
						const heard = Object.assign([{ transcript: 'buy' }], { isFinal: false });
						this.onresult?.({ resultIndex: 0, results: [heard] });
						Object.assign(window, { endDictation: () => this.onend?.() });
					});
				}
				stop() {
					this.onend?.();
				}
			};
			Object.assign(window, { SpeechRecognition: fake, webkitSpeechRecognition: fake });
		});
		await startNote(page);
		await button(page, 'Dictate').click();
		await answer(page, 'Continue');

		const panel = page.getByRole('region', { name: 'Dictation' });
		await expect(panel).toContainText('Hearing you…');
		await expect(panel).toContainText('buy');
		await expect(editor(page)).toHaveText('');
		await page.evaluate(() => (window as unknown as { endDictation(): void }).endDictation());

		await expect(panel).toHaveCount(0);
		await expect(messages(page)).toContainText('Dictation ended');
	});

	test('prefers the device and offers its model when the service fails', async ({ page }) => {
		await page.addInitScript(() => {
			let installed = false;
			const fake = class {
				static available = () => Promise.resolve(installed ? 'available' : 'downloadable');
				static install = () => Promise.resolve((installed = true));
				processLocally = false;
				onresult: ((event: object) => void) | null = null;
				onerror: ((event: { error: string }) => void) | null = null;
				onend: (() => void) | null = null;
				start() {
					setTimeout(() => {
						if (this.processLocally) {
							this.onresult?.({ resultIndex: 0, results: [[{ transcript: 'local words' }]] });
						} else {
							this.onerror?.({ error: 'network' });
							this.onend?.();
						}
					});
				}
				stop() {
					this.onend?.();
				}
			};
			Object.assign(window, { SpeechRecognition: fake, webkitSpeechRecognition: fake });
		});
		await startNote(page);
		await button(page, 'Dictate').click();
		await answer(page, 'Continue');
		await button(page, 'Download').click();

		await expect(editor(page)).toHaveText('local words');
		await expect(page.getByRole('region', { name: 'Dictation' })).toContainText('on this device');
	});

	test('without speech recognition says what to use instead, and keeps the cursor', async ({
		page
	}) => {
		await page.addInitScript(() => {
			Object.assign(window, { SpeechRecognition: undefined, webkitSpeechRecognition: undefined });
		});
		await startNote(page);

		await clickIn(editor(page));
		await button(page, 'Dictate').click();
		await expect(errorMessages(page)).toContainText('This browser cannot recognize speech.');
		await expect(page.getByRole('region', { name: 'Dictation' })).toHaveCount(0);
		// The microphone of an on-screen keyboard types where the cursor is.
		await page.keyboard.type('typed at once');
		await expect(editor(page)).toHaveText('typed at once');
	});
});

const PNG = Buffer.from(
	'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
	'base64'
);

test.describe('Attachments', () => {
	async function addImage(page: Page) {
		await button(page, 'Add photo').click();
	}

	async function expectImage(page: Page) {
		const image = editor(page).locator('img[alt="dot"]');
		await expect(image).toHaveAttribute('src', /^blob:/);
		await expect
			.poll(() => image.evaluate((element: HTMLImageElement) => element.naturalWidth))
			.toBe(1);
	}

	async function saveAndReopen(page: Page) {
		await save(page);
		await expect(page.locator('.card').getByRole('img', { name: 'dot' })).toHaveAttribute(
			'src',
			/^blob:/
		);
		await open(page, 'Picture');
		await expectImage(page);
		const body = await bodyOf(page);
		expect(body).toMatch(/^!\[dot\]\(memo:\/\/attachments\/[\w-]+\)$/);
	}

	test('without the File System Access API the image is a copy and reopens', async ({ page }) => {
		await page.addInitScript(() => delete window.showOpenFilePicker);
		await startNote(page);
		await title(page).fill('Picture');
		const chooser = page.waitForEvent('filechooser');
		await addImage(page);
		await (await chooser).setFiles({ name: 'dot.png', mimeType: 'image/png', buffer: PNG });
		await expectImage(page);

		await saveAndReopen(page);
		expect(await storedAttachments(page)).toMatchObject([{ source: 'copy' }]);
	});

	test('with the File System Access API a file reference is saved', async ({ page }) => {
		// An OPFS handle behaves like a handle picked by the user.
		await page.addInitScript(
			(bytes) => {
				window.showOpenFilePicker = async () => {
					const root = await navigator.storage.getDirectory();
					const handle = await root.getFileHandle('dot.png', { create: true });
					const writable = await handle.createWritable();
					await writable.write(new Uint8Array(bytes));
					await writable.close();
					return [handle];
				};
			},
			[...PNG]
		);
		await startNote(page);
		await title(page).fill('Picture');
		await addImage(page);
		await expectImage(page);

		await saveAndReopen(page);
		expect(await storedAttachments(page)).toMatchObject([{ source: 'handle' }]);

		// After a reload the browser may require consent again to read the original.
		await page.addInitScript(() => {
			let granted = false;
			FileSystemHandle.prototype.queryPermission = () =>
				Promise.resolve(granted ? 'granted' : 'prompt');
			FileSystemHandle.prototype.requestPermission = () => {
				granted = true;
				return Promise.resolve('granted');
			};
		});
		await page.reload();
		await button(page, 'Restore access to file “dot.png”').click();
		await expectImage(page);
	});

	/** As in Electron: the file dialog exists, but reading the file is forbidden. */
	const blockedPicker = (page: Page) =>
		page.addInitScript(() => {
			const getFile = () => Promise.reject(new DOMException('blocked', 'NotAllowedError'));
			window.showOpenFilePicker = () =>
				Promise.resolve([{ getFile } as unknown as FileSystemFileHandle]);
		});

	async function chooseImage(page: Page) {
		const chooser = page.waitForEvent('filechooser');
		await addImage(page);
		await (await chooser).setFiles({ name: 'dot.png', mimeType: 'image/png', buffer: PNG });
		await expectImage(page);
	}

	test('when the browser blocks reading, the next attempt saves a copy', async ({ page }) => {
		await blockedPicker(page);
		await startNote(page);
		await addImage(page);
		await expect(errorMessages(page)).toContainText('select it again');

		await chooseImage(page);
	});

	test.describe('in an Electron-based browser', () => {
		test.use({ userAgent: 'Mozilla/5.0 Chrome/150.0 Electron/43.0 Safari/537.36' });

		test('an image is added right away, without an error message', async ({ page }) => {
			await blockedPicker(page);
			await startNote(page);

			await chooseImage(page);
			await expect(errorMessages(page)).toHaveCount(0);
		});
	});

	test('a photo cut from one note can be pasted into another', async ({ page }) => {
		await page.addInitScript(() => delete window.showOpenFilePicker);
		await seed(page, [{ title: 'Target' }]);
		await startNote(page);
		await title(page).fill('Source');
		await chooseImage(page);
		await clickIn(editor(page));
		await page.keyboard.press('ControlOrMeta+a');
		await page.keyboard.press('ControlOrMeta+x');
		await save(page);

		await open(page, 'Target');
		await clickIn(editor(page));
		await page.keyboard.press('ControlOrMeta+v');
		await expectImage(page);
		await save(page);
		await page.reload();
		await open(page, 'Target');
		await expectImage(page);
	});

	test('cells copied from a spreadsheet are pasted as a table, not as their picture', async ({
		page
	}) => {
		await seed(page, [{ title: 'Shopping' }]);
		await open(page, 'Shopping');
		await clickIn(editor(page));
		await editor(page).evaluate(
			(element, bytes) => {
				const clipboardData = new DataTransfer();
				clipboardData.setData('text/html', '<table><tr><td>Milk</td><td>2</td></tr></table>');
				clipboardData.setData('text/plain', 'Milk\t2');
				clipboardData.items.add(
					new File([new Uint8Array(bytes)], 'image.png', { type: 'image/png' })
				);
				const paste = new ClipboardEvent('paste', { bubbles: true, cancelable: true });
				// Firefox empties the data given to the constructor.
				Object.defineProperty(paste, 'clipboardData', { value: clipboardData });
				element.dispatchEvent(paste);
			},
			[...PNG]
		);

		await expect(editor(page).getByRole('cell', { name: 'Milk' })).toBeVisible();
		await save(page);
		expect(await storedAttachments(page)).toEqual([]);
	});

	test('an audio recording has a player and leaves storage when the trash is emptied', async ({
		page
	}) => {
		await page.addInitScript(() => delete window.showOpenFilePicker);
		await startNote(page);
		await title(page).fill('Recording');
		const chooser = page.waitForEvent('filechooser');
		await button(page, 'Add audio').click();
		// Without it, Firefox hides the recordings of Memo until all files are shown.
		expect(await (await chooser).element().getAttribute('accept')).toContain('.weba');
		await (
			await chooser
		).setFiles({ name: 'voice.wav', mimeType: 'audio/wav', buffer: Buffer.from('RIFF') });
		await expect(page.locator('audio')).toHaveAttribute('src', /^blob:/);
		await save(page);
		// The card plays the recording and does not repeat the link from the text.
		const media = page.getByRole('list', { name: 'Media' });
		await expect(media.locator('audio')).toHaveAttribute('src', /^blob:/);
		await expect(card(page, 'Recording')).not.toContainText('voice.wav');
		await open(page, 'Recording');

		await expect(page.locator('audio')).toHaveAttribute('src', /^blob:/);
		await noteAction(page, 'Delete');
		await answer(page, 'Move to trash');
		await page.waitForURL('./');
		// A note in the trash keeps its attachments.
		expect(await storedAttachments(page)).toHaveLength(1);
		await page.getByRole('link', { name: 'Settings' }).click();
		await button(page, 'Empty the trash (1)').click();
		await answer(page, 'Delete');
		await expect.poll(() => storedAttachments(page)).toEqual([]);
		expect(await storedNotes(page)).toEqual([]);

		// Undoing brings back the note with its recording, which can still be played.
		await undoNotice(page)
			.filter({ hasText: 'The trash has been emptied' })
			.getByRole('button', { name: 'Undo' })
			.click();
		await expect.poll(() => storedNotes(page)).toHaveLength(1);
		await button(page, 'Back').click();
		await showView(page, 'Deleted');
		await open(page, 'Recording');
		await expect(page.locator('audio')).toHaveAttribute('src', /^blob:/);
		expect(
			await page
				.locator('audio')
				.evaluate(async (audio: HTMLAudioElement) => (await fetch(audio.src)).text())
		).toBe('RIFF');
	});
});

test.describe('TODO media', () => {
	async function choose(page: Page, label: string, name: string, mimeType: string) {
		const chooser = page.waitForEvent('filechooser');
		await button(page, label).click();
		await (
			await chooser
		).setFiles({ name, mimeType, buffer: mimeType === 'image/png' ? PNG : Buffer.from('RIFF') });
	}

	test('photos and recordings sit above the list, outside of the items', async ({ page }) => {
		await page.addInitScript(() => delete window.showOpenFilePicker);
		await startNote(page, 'TODO list');
		await title(page).fill('Trip');
		await page.getByRole('textbox', { name: 'Task', exact: true }).fill('pack');
		const media = page.getByRole('list', { name: 'Media' });
		await choose(page, 'Add photo', 'dot.png', 'image/png');
		await expect(media.getByRole('listitem')).toHaveCount(1);
		await choose(page, 'Add audio', 'voice.wav', 'audio/wav');
		await expect(media.getByRole('listitem')).toHaveCount(2);
		await choose(page, 'Add video', 'clip.webm', 'video/webm');

		await expect(media.getByRole('listitem')).toHaveCount(3);
		await expect(media.getByRole('img', { name: 'dot' })).toHaveAttribute('src', /^blob:/);
		await expect(media.locator('audio')).toHaveAttribute('src', /^blob:/);
		await expect(media.locator('video')).toHaveAttribute('src', /^blob:/);
		await save(page);
		expect(await bodyOf(page)).toMatch(
			/^!\[dot\]\(memo:\S+\)\n\n\[voice\.wav\]\(memo:\S+\)\n\n\[clip\.webm\]\(memo:\S+\)\n\n- \[ \] pack$/
		);
		// The card shows every attachment in a carousel above the list.
		const tripCard = page.locator('.card');
		const slides = tripCard.getByRole('list', { name: 'Media' }).getByRole('listitem');
		await expect(slides).toHaveCount(3);
		await expect(slides.nth(0).getByRole('img', { name: 'dot' })).toBeInViewport();
		// The media span the card from edge to edge, inside its border.
		const cardWidth = (await tripCard.boundingBox())!.width;
		expect((await slides.nth(0).boundingBox())!.width).toBeCloseTo(cardWidth - 2, 0);
		await expect(slides.nth(1).locator('audio')).toHaveAttribute('src', /^blob:/);
		await expect(slides.nth(1)).not.toBeInViewport();
		// Only the recording without a picture of its own is named.
		await expect(slides.nth(1).getByText('voice.wav')).toBeVisible();
		await expect(slides.nth(2).getByText('clip.webm')).toBeHidden();
		const dot = (index: number) => button(page, `Show media ${index}`);
		await expect(dot(1)).toHaveAttribute('aria-current', 'true');
		// At either end the arrow that leads nowhere is not shown.
		await expect(button(page, 'Previous media')).toBeHidden();
		await button(page, 'Next media').click();
		await expect(slides.nth(1)).toBeInViewport();
		await expect(dot(2)).toHaveAttribute('aria-current', 'true');
		await dot(3).click();
		await expect(slides.nth(2).locator('video')).toBeInViewport();
		await expect(button(page, 'Next media')).toBeHidden();
		// Scrolling by hand, as a swipe does, moves the current dot as well.
		await slides.nth(0).evaluate((slide) => slide.parentElement!.scrollTo({ left: 0 }));
		await expect(dot(1)).toHaveAttribute('aria-current', 'true');
		await expect(page).toHaveURL('./');

		await open(page, 'Trip');
		await button(page, 'Remove voice.wav').click();
		await expect(media.getByRole('listitem')).toHaveCount(2);
		await save(page);
		expect(await bodyOf(page)).not.toContain('voice');
		// The recording could still be brought back, so it stays until the app starts again.
		expect(await storedAttachments(page)).toHaveLength(3);
		await page.reload();
		await expect.poll(() => storedAttachments(page)).toHaveLength(2);
	});

	test('the note opens from the middle of a picture, not where the navigation is', async ({
		page
	}) => {
		await page.addInitScript(() => delete window.showOpenFilePicker);
		await startNote(page, 'TODO list');
		const media = page.getByRole('list', { name: 'Media' });
		await choose(page, 'Add photo', 'dot.png', 'image/png');
		await expect(media.getByRole('listitem')).toHaveCount(1);
		await choose(page, 'Add photo', 'other.png', 'image/png');
		await expect(media.getByRole('listitem')).toHaveCount(2);
		await save(page);

		await button(page, 'Next media').click();
		await expect(button(page, 'Next media')).toBeHidden();
		const slide = media.getByRole('listitem').nth(1);
		await expect(slide).toBeInViewport({ ratio: 0.99 });
		const { width, height } = (await slide.boundingBox())!;
		// Where the arrows are, or were a moment ago, and next to the dots.
		for (const position of [
			{ x: width - 20, y: height / 2 },
			{ x: 20, y: height - 10 },
			{ x: width / 2 + 40, y: 10 }
		]) {
			await media.click({ position });
		}
		await page.waitForTimeout(300);
		await expect(page).toHaveURL('./');

		await media.click({ position: { x: width / 2, y: height / 2 } });
		await expect(page).toHaveURL(/\/note\/.+/);
	});

	test('a removed photo can be brought back with undo after it was saved', async ({ page }) => {
		await page.addInitScript(() => delete window.showOpenFilePicker);
		await startNote(page, 'TODO list');
		const media = page.getByRole('list', { name: 'Media' });
		await choose(page, 'Add photo', 'dot.png', 'image/png');
		await expect.poll(async () => (await storedNotes(page))[0]?.body).toContain('dot');

		await button(page, 'Remove dot').click();
		await expect.poll(async () => (await storedNotes(page))[0].body).not.toContain('dot');
		await button(page, 'Undo').click();

		await expect(media.getByRole('img', { name: 'dot' })).toHaveAttribute('src', /^blob:/);
		await save(page);
		expect(await storedAttachments(page)).toHaveLength(1);
	});
});
