<!-- Appearance of the notes themselves. -->
<script lang="ts">
	import { DATE_FORMATS, formatDate, type DateFormat } from '../../domain/date-format.ts';
	import { findColor } from '../../domain/palette.ts';
	import { m } from '../../paraglide/messages.js';
	import {
		COLOR_STYLES,
		dateStyle,
		FONT_SIZE,
		FONTS,
		MAX_LABELS,
		settings,
		updateSettings
	} from '../../state/settings.svelte.ts';
	import NoteCard from '../NoteCard.svelte';
	import Setting from './Setting.svelte';
	import SettingGroup from './SettingGroup.svelte';
	import { coloredNote, labeledNote, pictureNote, pictureTodo } from './samples.ts';

	/** The same stacks as `--font` in `app.css`. */
	const FONT_FAMILIES = {
		sans: "system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif",
		serif: "Georgia, 'Times New Roman', serif",
		mono: "ui-monospace, 'Cascadia Code', Consolas, monospace"
	};

	const now = new Date();
	const earlier = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 3);
	const due = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 2, 9, 30);
	const example = (format: DateFormat) => formatDate(now, { ...dateStyle(), format });

	const sampleColor = $derived(
		findColor(settings.colors, coloredNote().color)?.id ?? settings.colors[0]?.id ?? null
	);
</script>

<SettingGroup label={m['settings.text_group']()}>
	<Setting
		title={m['settings.font.title']()}
		description={m['settings.font.text']()}
		keywords={FONTS.map((font) => m[`settings.font.${font}`]()).join(' ')}
	>
		<div class="choices" role="radiogroup" aria-label={m['settings.font.title']()}>
			{#each FONTS as font (font)}
				<label class="choice tile" style:font-family={FONT_FAMILIES[font]}>
					<input
						type="radio"
						name="font"
						class="visually-hidden"
						value={font}
						checked={settings.font === font}
						onchange={() => updateSettings({ font })}
					/>
					<span class="letters" aria-hidden="true">Aa</span>
					<span>{m[`settings.font.${font}`]()}</span>
				</label>
			{/each}
		</div>
	</Setting>

	<Setting
		title={m['settings.font_size.title']()}
		description={m['settings.font_size.text']({ min: FONT_SIZE.min, max: FONT_SIZE.max })}
	>
		<label class="slider">
			<input
				type="range"
				min={FONT_SIZE.min}
				max={FONT_SIZE.max}
				aria-label={m['settings.font_size.title']()}
				value={settings.size}
				oninput={(event) => updateSettings({ size: event.currentTarget.valueAsNumber })}
			/>
			<output>{settings.size} px</output>
		</label>
	</Setting>

	<Setting title={m['settings.card_labels.title']()} description={m['settings.card_labels.text']()}>
		<label class="slider">
			<input
				type="range"
				min={MAX_LABELS.min}
				max={MAX_LABELS.max}
				aria-label={m['settings.card_labels.title']()}
				value={settings.maxLabels}
				oninput={(event) => updateSettings({ maxLabels: event.currentTarget.valueAsNumber })}
			/>
			<output>{settings.maxLabels}</output>
		</label>
	</Setting>

	{#snippet preview()}
		<div class="sample"><NoteCard note={labeledNote()} sample /></div>
	{/snippet}
</SettingGroup>

<SettingGroup label={m['settings.images_group']()}>
	<Setting
		title={m['settings.note_images.title']()}
		description={m['settings.note_images.text']()}
		keywords={m['settings.note_images.option']()}
	>
		<label class="option">
			<input
				type="checkbox"
				checked={settings.noteImages}
				onchange={(event) => updateSettings({ noteImages: event.currentTarget.checked })}
			/>
			<span>{m['settings.note_images.option']()}</span>
		</label>
	</Setting>

	<Setting
		title={m['settings.todo_images.title']()}
		description={m['settings.todo_images.text']()}
		keywords={m['settings.todo_images.option']()}
	>
		<label class="option">
			<input
				type="checkbox"
				checked={settings.todoImages}
				onchange={(event) => updateSettings({ todoImages: event.currentTarget.checked })}
			/>
			<span>{m['settings.todo_images.option']()}</span>
		</label>
	</Setting>

	{#snippet preview()}
		<div class="samples">
			<div class="sample"><NoteCard note={pictureNote()} sample /></div>
			<div class="sample"><NoteCard note={pictureTodo()} sample /></div>
		</div>
	{/snippet}
</SettingGroup>

<Setting
	title={m['settings.date.title']()}
	description={m['settings.date.text']()}
	keywords={[
		...DATE_FORMATS.map((format) => m[`settings.date.${format}`]()),
		m['settings.date.pattern']()
	].join(' ')}
>
	<div class="stack" role="radiogroup" aria-label={m['settings.date.title']()}>
		{#each DATE_FORMATS as format (format)}
			<label class="option">
				<input
					type="radio"
					name="date-format"
					value={format}
					checked={settings.dateFormat === format}
					onchange={() => updateSettings({ dateFormat: format })}
				/>
				<span>
					{m[`settings.date.${format}`]()}
					<small>{example(format)}</small>
				</span>
			</label>
		{/each}
	</div>
	{#if settings.dateFormat === 'custom'}
		<label class="pattern">
			{m['settings.date.pattern']()}
			<input
				type="text"
				spellcheck="false"
				value={settings.datePattern}
				oninput={(event) => updateSettings({ datePattern: event.currentTarget.value })}
			/>
			<small>{m['settings.date.pattern_hint']()}</small>
		</label>
	{/if}
	{#snippet preview()}
		<dl class="dates">
			<dt>{m['settings.date.today']()}</dt>
			<dd>{formatDate(now, dateStyle())}</dd>
			<dt>{m['settings.date.three_days_ago']()}</dt>
			<dd>{formatDate(earlier, dateStyle())}</dd>
			<dt>{m['settings.date.due_date']()}</dt>
			<dd>{formatDate(due, dateStyle(), { withTime: true })}</dd>
		</dl>
	{/snippet}
</Setting>

<Setting
	title={m['settings.note_color.title']()}
	description={m['settings.note_color.text']()}
	keywords={COLOR_STYLES.map((style) => m[`settings.note_color.${style}`]()).join(' ')}
>
	<div class="choices" role="radiogroup" aria-label={m['settings.note_color.title']()}>
		{#each COLOR_STYLES as colorStyle (colorStyle)}
			<label class="choice color-choice">
				<span class="option">
					<input
						type="radio"
						name="color-style"
						value={colorStyle}
						checked={settings.colorStyle === colorStyle}
						onchange={() => updateSettings({ colorStyle })}
					/>
					<span>{m[`settings.note_color.${colorStyle}`]()}</span>
				</span>
				<NoteCard note={{ ...coloredNote(), color: sampleColor }} {colorStyle} sample />
			</label>
		{/each}
	</div>
</Setting>

<style>
	.tile {
		align-items: center;
		min-width: 6rem;
	}

	.letters {
		font-size: 1.6rem;
	}

	.slider {
		display: flex;
		align-items: center;
		gap: 12px;
	}

	.slider input {
		flex: 1;
		min-width: 0;
		accent-color: var(--accent);
	}

	output {
		min-width: 3.5rem;
		font-variant-numeric: tabular-nums;
	}

	.sample {
		max-width: calc(20 * var(--note-font-size));
	}

	.samples {
		display: flex;
		flex-wrap: wrap;
		align-items: flex-start;
		gap: 12px;
	}

	/* Side by side even on a phone, unless large text needs the room. */
	.samples .sample {
		flex: 1 1 calc(9 * var(--note-font-size));
		min-width: 0;
	}

	.pattern {
		display: grid;
		gap: 4px;
		max-width: 24rem;
	}

	.pattern small {
		color: var(--muted);
	}

	.dates {
		display: grid;
		grid-template-columns: auto 1fr;
		gap: 4px 12px;
		margin: 0;
	}

	.dates dt {
		color: var(--muted);
	}

	.dates dd {
		margin: 0;
	}

	.color-choice {
		flex: 1 1 12rem;
		max-width: 20rem;
	}
</style>
