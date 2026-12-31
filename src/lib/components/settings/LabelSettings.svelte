<!-- The labels and the colors on offer. -->
<script lang="ts">
	import Trash2 from '@lucide/svelte/icons/trash-2';
	import { browser } from '$app/env';
	import { allLabels } from '../../domain/list.ts';
	import { normalizeLabels } from '../../domain/note.ts';
	import { colorName, type PaletteColor } from '../../domain/palette.ts';
	import { platform } from '../../platform/registry.ts';
	import { dialogs } from '../../state/dialogs.svelte.ts';
	import { noteList } from '../../state/note-list.svelte.ts';
	import { settings, updateSettings } from '../../state/settings.svelte.ts';
	import { perform } from '../../state/undo.ts';
	import { removeColor, removeLabel, renameLabel } from '../../storage/note-actions.ts';
	import AddColor from '../AddColor.svelte';
	import AddLabel from '../AddLabel.svelte';
	import ColorPopover from '../ColorPopover.svelte';
	import SavedMark from '../SavedMark.svelte';
	import Setting from './Setting.svelte';

	if (browser) void noteList.refresh();

	const notes = $derived(noteList.items ?? []);
	const idsWith = (label: string) =>
		notes.filter((note) => note.labels.includes(label)).map((note) => note.id);
	const labels = $derived(
		allLabels(notes, settings.labels).map((name) => ({ name, count: idsWith(name).length }))
	);

	/** The label just added or renamed, marked as saved for a moment. */
	let savedLabel = $state('');

	const idsOfColor = (color: string) =>
		notes.filter((note) => note.color === color).map((note) => note.id);

	const counted = (n: number) => (n === 1 ? '1 note' : `${n} notes`);
	const inNotes = (n: number) => (n ? ` in ${counted(n)}` : '');

	function addLabel(name: string) {
		if (labels.some((label) => label.name === name)) {
			return `There is a label called “${name}” already.`;
		}
		updateSettings({ labels: [...settings.labels, name] });
		savedLabel = name;
	}

	async function rename(from: string, input: HTMLInputElement) {
		const to = input.value.trim();
		const ids = idsWith(from);
		const merging = labels.some((label) => label.name === to);
		// Renaming a label that no note has affects nothing else, unless it joins another one.
		const agreed =
			!!to &&
			to !== from &&
			((!ids.length && !merging) ||
				(await dialogs.ask(
					merging
						? {
								title: 'Merge the labels?',
								message: `“${to}” exists already. Merge “${from}” into it${inNotes(ids.length)}?`,
								confirm: 'Merge'
							}
						: {
								title: 'Rename the label?',
								message: `Rename “${from}” to “${to}” in ${counted(ids.length)}?`,
								confirm: 'Rename'
							}
				)));
		if (!agreed) {
			input.value = from;
			return;
		}
		const replace = (list: string[]) =>
			normalizeLabels(list.map((label) => (label === from ? to : label)));
		const listed = settings.labels.includes(from);
		const targetListed = settings.labels.includes(to);
		savedLabel = to;
		await perform({
			message: `The label “${from}” has been ${merging ? 'merged into' : 'renamed to'} “${to}”${inNotes(ids.length)}`,
			failure: 'Failed to rename the label',
			noteIds: ids,
			preview: () => {
				const restore = noteList.preview(ids, (note) => ({
					...note,
					labels: replace(note.labels)
				}));
				if (listed) updateSettings({ labels: replace(settings.labels) });
				return () => {
					restore();
					if (!listed) return;
					const kept = settings.labels.filter((label) => label !== to || targetListed);
					updateSettings({ labels: normalizeLabels([...kept, from]) });
				};
			},
			run: () => renameLabel(platform().notes, from, to)
		});
	}

	async function deleteLabel(name: string) {
		const ids = idsWith(name);
		const agreed = await dialogs.ask({
			title: 'Delete the label?',
			message: ids.length
				? `Remove the label “${name}” from ${counted(ids.length)}?`
				: `Delete the label “${name}”?`,
			confirm: 'Delete',
			danger: true
		});
		if (!agreed) return;
		const listed = settings.labels.includes(name);
		await perform({
			message: `The label “${name}” has been deleted${ids.length ? ` and removed from ${counted(ids.length)}` : ''}`,
			failure: 'Failed to delete the label',
			noteIds: ids,
			preview: () => {
				const restore = noteList.preview(ids, (note) => ({
					...note,
					labels: note.labels.filter((label) => label !== name)
				}));
				updateSettings({ labels: settings.labels.filter((label) => label !== name) });
				return () => {
					restore();
					if (listed) updateSettings({ labels: normalizeLabels([...settings.labels, name]) });
				};
			},
			run: () => removeLabel(platform().notes, name)
		});
	}

	function repaint(id: string, value: string) {
		updateSettings({
			colors: settings.colors.map((color) => (color.id === id ? { ...color, value } : color))
		});
	}

	async function deleteColor(color: PaletteColor) {
		const ids = idsOfColor(color.id);
		const name = colorName(color.value);
		const agreed = await dialogs.ask({
			title: 'Delete the color?',
			message: `Delete the color ${name}?${ids.length ? ` ${counted(ids.length)} will lose it.` : ''}`,
			confirm: 'Delete',
			danger: true
		});
		if (!agreed) return;
		const position = settings.colors.findIndex((other) => other.id === color.id);
		await perform({
			message: `The color ${name} has been deleted`,
			failure: 'Failed to delete the color',
			noteIds: ids,
			preview: () => {
				const restore = noteList.preview(ids, (note) => ({ ...note, color: null }));
				updateSettings({ colors: settings.colors.filter((other) => other.id !== color.id) });
				return () => {
					restore();
					if (settings.colors.some((other) => other.id === color.id)) return;
					updateSettings({ colors: settings.colors.toSpliced(position, 0, color) });
				};
			},
			run: () => removeColor(platform().notes, color.id)
		});
	}
</script>

<Setting
	title="Labels"
	description="Add labels, or rename and delete them in all notes at once."
	keywords="Add label Rename Delete Merge"
>
	{#if labels.length}
		<ul aria-label="Labels">
			{#each labels as { name, count } (name)}
				<li>
					<input
						type="text"
						aria-label="Name of label {name}"
						maxlength="40"
						value={name}
						onchange={(event) => rename(name, event.currentTarget)}
					/>
					<!-- How many notes have it; right after a change, that it is saved. -->
					<span class="usage">
						<span class={['count', 'muted', { hidden: savedLabel === name }]}>
							{counted(count)}
						</span>
						{#if savedLabel === name}<SavedMark ondone={() => (savedLabel = '')} />{/if}
					</span>
					<button
						type="button"
						class="icon-button danger"
						aria-label="Delete label {name}"
						title="Delete"
						onclick={() => deleteLabel(name)}
					>
						<Trash2 size={18} />
					</button>
				</li>
			{/each}
		</ul>
	{:else}
		<p class="muted">There are no labels yet.</p>
	{/if}
	<div>
		<AddLabel onadd={addLabel} />
	</div>
</Setting>

<Setting
	title="Note colors"
	description="The colors a note can be marked with. Press one to change or delete it; notes follow."
	keywords="Add color Delete color palette {settings.colors
		.map((color) => colorName(color.value))
		.join(' ')}"
>
	<div class="palette" role="group" aria-label="Note colors">
		{#each settings.colors as color (color.id)}
			<ColorPopover
				label="Color {colorName(color.value)}"
				value={color.value}
				onpick={(value: string) => repaint(color.id, value)}
			>
				{#snippet footer(popover: string)}
					<span class="muted">{counted(idsOfColor(color.id).length)}</span>
					<button
						type="button"
						class="button delete"
						popovertarget={popover}
						popovertargetaction="hide"
						onclick={() => deleteColor(color)}
					>
						<Trash2 size={16} /> Delete
					</button>
				{/snippet}
			</ColorPopover>
		{/each}
		<AddColor />
	</div>
</Setting>

<style>
	ul {
		display: grid;
		gap: 8px;
		margin: 0;
		padding: 0;
		list-style: none;
	}

	p {
		margin: 0;
	}

	li {
		display: flex;
		align-items: center;
		gap: 8px;
		min-width: 0;
	}

	.palette {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 6px;
	}

	.delete {
		color: var(--danger);
	}

	input[type='text'] {
		flex: 1;
		width: 0;
		min-width: 0;
		max-width: 20rem;
	}

	/* The count and the “Saved” mark share one place, so that nothing moves. */
	.usage {
		display: grid;
		flex: none;
		align-items: center;
		min-width: 4.5rem;
	}

	.usage > :global(*) {
		grid-area: 1 / 1;
	}

	.count {
		font-size: 0.85rem;
	}

	.hidden {
		visibility: hidden;
	}
</style>
