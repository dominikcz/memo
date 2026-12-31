<!-- Appearance of the notes themselves. -->
<script lang="ts">
	import { DATE_FORMATS, formatDate, type DateFormat } from '../../domain/date-format.ts';
	import { findColor } from '../../domain/palette.ts';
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
	import { coloredNote, labelledNote, pictureNote, pictureTodo } from './samples.ts';

	/** The same stacks as `--font` in `app.css`. */
	const FONT_FAMILIES = {
		sans: "system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif",
		serif: "Georgia, 'Times New Roman', serif",
		mono: "ui-monospace, 'Cascadia Code', Consolas, monospace"
	};

	const now = new Date();
	const earlier = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 3);
	const due = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 2, 9, 30);
	const example = (format: DateFormat) =>
		formatDate(now, { format, pattern: settings.datePattern });

	const sampleColor = $derived(
		findColor(settings.colors, coloredNote.color)?.id ?? settings.colors[0]?.id ?? null
	);
</script>

<SettingGroup label="Text and labels">
	<Setting
		title="Font"
		description="Used across the whole app."
		keywords={Object.values(FONTS).join(' ')}
	>
		<div class="choices" role="radiogroup" aria-label="Font">
			{#each Object.entries(FONTS) as [value, label] (value)}
				{const font = $derived(value as keyof typeof FONTS)}
				<label class="choice tile" style:font-family={FONT_FAMILIES[font]}>
					<input
						type="radio"
						name="font"
						class="visually-hidden"
						{value}
						checked={settings.font === font}
						onchange={() => updateSettings({ font })}
					/>
					<span class="letters" aria-hidden="true">Aa</span>
					<span>{label}</span>
				</label>
			{/each}
		</div>
	</Setting>

	<Setting
		title="Font size"
		description="Text of notes on cards and in the editor, from {FONT_SIZE.min} to {FONT_SIZE.max} pixels."
	>
		<label class="slider">
			<input
				type="range"
				min={FONT_SIZE.min}
				max={FONT_SIZE.max}
				aria-label="Font size"
				value={settings.size}
				oninput={(event) => updateSettings({ size: event.currentTarget.valueAsNumber })}
			/>
			<output>{settings.size} px</output>
		</label>
	</Setting>

	<Setting title="Labels on a card" description="The rest is counted as +X; 0 hides labels.">
		<label class="slider">
			<input
				type="range"
				min={MAX_LABELS.min}
				max={MAX_LABELS.max}
				aria-label="Labels on a card"
				value={settings.maxLabels}
				oninput={(event) => updateSettings({ maxLabels: event.currentTarget.valueAsNumber })}
			/>
			<output>{settings.maxLabels}</output>
		</label>
	</Setting>

	{#snippet preview()}
		<div class="sample"><NoteCard note={labelledNote} sample /></div>
	{/snippet}
</SettingGroup>

<SettingGroup label="Images on cards">
	<Setting
		title="Images in notes"
		description="Show pictures on the cards of notes."
		keywords="Show images"
	>
		<label class="option">
			<input
				type="checkbox"
				checked={settings.noteImages}
				onchange={(event) => updateSettings({ noteImages: event.currentTarget.checked })}
			/>
			<span>Show images in notes</span>
		</label>
	</Setting>

	<Setting
		title="Images in TODO lists"
		description="Show pictures on the cards of TODO lists."
		keywords="Show images"
	>
		<label class="option">
			<input
				type="checkbox"
				checked={settings.todoImages}
				onchange={(event) => updateSettings({ todoImages: event.currentTarget.checked })}
			/>
			<span>Show images in TODO lists</span>
		</label>
	</Setting>

	{#snippet preview()}
		<div class="samples">
			<div class="sample"><NoteCard note={pictureNote} sample /></div>
			<div class="sample"><NoteCard note={pictureTodo} sample /></div>
		</div>
	{/snippet}
</SettingGroup>

<Setting
	title="Date and time"
	description="How dates of notes and due dates are written."
	keywords="{Object.values(DATE_FORMATS).join(' ')} default pattern"
>
	<div class="stack" role="radiogroup" aria-label="Date and time">
		{#each Object.entries(DATE_FORMATS) as [value, label] (value)}
			{const format = $derived(value as DateFormat)}
			<label class="option">
				<input
					type="radio"
					name="date-format"
					{value}
					checked={settings.dateFormat === format}
					onchange={() => updateSettings({ dateFormat: format })}
				/>
				<span>
					{label}{format === 'system' ? ' default' : ''}
					<small>{example(format)}</small>
				</span>
			</label>
		{/each}
	</div>
	{#if settings.dateFormat === 'custom'}
		<label class="pattern">
			Pattern
			<input
				type="text"
				spellcheck="false"
				value={settings.datePattern}
				oninput={(event) => updateSettings({ datePattern: event.currentTarget.value })}
			/>
			<small>
				d, dd day · ddd, dddd weekday · M, MM, MMM, MMMM month · yy, yyyy year · H, HH hour · mm
				minutes · 'text' as written
			</small>
		</label>
	{/if}
	{#snippet preview()}
		<dl class="dates">
			<dt>Today</dt>
			<dd>{formatDate(now, dateStyle())}</dd>
			<dt>Three days ago</dt>
			<dd>{formatDate(earlier, dateStyle())}</dd>
			<dt>Due date</dt>
			<dd>{formatDate(due, dateStyle(), { withTime: true })}</dd>
		</dl>
	{/snippet}
</Setting>

<Setting
	title="Note color"
	description="How the color of a note shows on its card."
	keywords={Object.values(COLOR_STYLES).join(' ')}
>
	<div class="choices" role="radiogroup" aria-label="Note color">
		{#each Object.entries(COLOR_STYLES) as [value, label] (value)}
			{const colorStyle = $derived(value as keyof typeof COLOR_STYLES)}
			<label class="choice color-choice">
				<span class="option">
					<input
						type="radio"
						name="color-style"
						{value}
						checked={settings.colorStyle === colorStyle}
						onchange={() => updateSettings({ colorStyle })}
					/>
					<span>{label}</span>
				</span>
				<NoteCard note={{ ...coloredNote, color: sampleColor }} {colorStyle} sample />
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
