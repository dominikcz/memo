<!-- The labels and the colors on offer. -->
<script lang="ts">
	import Trash2 from '@lucide/svelte/icons/trash-2';
	import { browser } from '$app/env';
	import { allLabels } from '../../domain/list.ts';
	import { normalizeLabels } from '../../domain/note.ts';
	import type { PaletteColor } from '../../domain/palette.ts';
	import { colorName, formatLocale } from '../../i18n.ts';
	import { m } from '../../paraglide/messages.js';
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
		allLabels(notes, formatLocale(), settings.labels).map((name) => ({
			name,
			count: idsWith(name).length
		}))
	);

	/** The label just added or renamed, marked as saved for a moment. */
	let savedLabel = $state('');

	const idsOfColor = (color: string) =>
		notes.filter((note) => note.color === color).map((note) => note.id);

	const counted = (count: number) => m['notes.count']({ count });

	function addLabel(name: string) {
		if (labels.some((label) => label.name === name)) {
			return m['settings.labels.exists']({ name });
		}
		updateSettings({ labels: [...settings.labels, name] });
		savedLabel = name;
	}

	async function rename(from: string, input: HTMLInputElement) {
		const to = input.value.trim();
		const ids = idsWith(from);
		const count = ids.length;
		const merging = labels.some((label) => label.name === to);
		// Renaming a label that no note has affects nothing else, unless it joins another one.
		const agreed =
			!!to &&
			to !== from &&
			((!ids.length && !merging) ||
				(await dialogs.ask(
					merging
						? {
								title: m['settings.labels.ask_merge'](),
								message: count
									? m['settings.labels.ask_merge_text']({ from, to, count })
									: m['settings.labels.ask_merge_unused']({ from, to }),
								confirm: m['settings.labels.merge']()
							}
						: {
								title: m['settings.labels.ask_rename'](),
								message: m['settings.labels.ask_rename_text']({ from, to, count }),
								confirm: m['settings.labels.rename']()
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
		const done = merging ? 'merged' : 'renamed';
		await perform({
			message: count
				? m[`settings.labels.${done}`]({ from, to, count })
				: m[`settings.labels.${done}_unused`]({ from, to }),
			failure: m['errors.rename_label'](),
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
		const count = ids.length;
		const agreed = await dialogs.ask({
			title: m['settings.labels.ask_delete'](),
			message: count
				? m['settings.labels.ask_delete_text']({ name, count })
				: m['settings.labels.ask_delete_unused']({ name }),
			confirm: m['common.delete'](),
			danger: true
		});
		if (!agreed) return;
		const listed = settings.labels.includes(name);
		await perform({
			message: count
				? m['settings.labels.deleted']({ name, count })
				: m['settings.labels.deleted_unused']({ name }),
			failure: m['errors.delete_label'](),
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
		const count = ids.length;
		const agreed = await dialogs.ask({
			title: m['settings.colors.ask_delete'](),
			message: count
				? m['settings.colors.ask_delete_text']({ color: name, count })
				: m['settings.colors.ask_delete_unused']({ color: name }),
			confirm: m['common.delete'](),
			danger: true
		});
		if (!agreed) return;
		const position = settings.colors.findIndex((other) => other.id === color.id);
		await perform({
			message: m['settings.colors.deleted']({ color: name }),
			failure: m['errors.delete_color'](),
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
	title={m['settings.labels.title']()}
	description={m['settings.labels.text']()}
	keywords={m['settings.labels.keywords']()}
>
	{#if labels.length}
		<ul aria-label={m['common.labels']()}>
			{#each labels as { name, count } (name)}
				<li>
					<input
						type="text"
						aria-label={m['settings.labels.name_of']({ name })}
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
						aria-label={m['settings.labels.delete']({ name })}
						title={m['common.delete']()}
						onclick={() => deleteLabel(name)}
					>
						<Trash2 size={18} />
					</button>
				</li>
			{/each}
		</ul>
	{:else}
		<p class="muted">{m['settings.labels.none']()}</p>
	{/if}
	<div>
		<AddLabel onadd={addLabel} />
	</div>
</Setting>

<Setting
	title={m['settings.colors.title']()}
	description={m['settings.colors.text']()}
	keywords={[
		m['settings.colors.keywords'](),
		...settings.colors.map((color) => colorName(color.value))
	].join(' ')}
>
	<div class="palette" role="group" aria-label={m['settings.colors.title']()}>
		{#each settings.colors as color (color.id)}
			<ColorPopover
				label={m['settings.colors.color']({ color: colorName(color.value) })}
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
						<Trash2 size={16} />
						{m['common.delete']()}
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
