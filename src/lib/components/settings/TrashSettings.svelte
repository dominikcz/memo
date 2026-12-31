<!-- The trash and permanent deletion. -->
<script lang="ts">
	import Trash2 from '@lucide/svelte/icons/trash-2';
	import { browser } from '$app/env';
	import { notesInView } from '../../domain/list.ts';
	import { m } from '../../paraglide/messages.js';
	import { platform } from '../../platform/registry.ts';
	import { dialogs } from '../../state/dialogs.svelte.ts';
	import { noteList } from '../../state/note-list.svelte.ts';
	import { notices } from '../../state/notices.svelte.ts';
	import {
		MAX_TRASH_DAYS,
		settings,
		updateSettings,
		type Settings
	} from '../../state/settings.svelte.ts';
	import { perform } from '../../state/undo.ts';
	import { deleteForever, expiredNotes, purgeTrash } from '../../storage/note-actions.ts';
	import Setting from './Setting.svelte';

	if (browser) void noteList.refresh();

	const trashed = $derived(notesInView(noteList.items ?? [], 'deleted').map((note) => note.id));
	const count = $derived(trashed.length);
	// What the controls show; a change that is refused puts back what is in force.
	let deleting = $derived(settings.useTrash ? 'trash' : 'immediately');
	let mode = $derived(settings.trashDays === null ? 'never' : 'after');
	let days = $derived<number | null>(settings.trashDays ?? settings.lastTrashDays);
	let problem = $state('');

	function revert() {
		mode = settings.trashDays === null ? 'never' : 'after';
		days = settings.trashDays ?? settings.lastTrashDays;
	}

	/**
	 * Some changes delete notes for good the moment they are made, so those are asked about.
	 * Returns the notes to delete, or `null` when the change is not to be made.
	 */
	async function confirmPurge(limit: number): Promise<string[] | null> {
		try {
			const ids = expiredNotes((await platform().notes.list()).notes, limit).map((note) => note.id);
			if (!ids.length) return ids;
			const agreed = await dialogs.ask({
				title: m['settings.trash.ask_purge'](),
				message: m['settings.trash.ask_purge_text']({
					count: ids.length,
					period: m['settings.trash.period']({ count: limit })
				}),
				confirm: m['common.delete'](),
				danger: true
			});
			return agreed ? ids : null;
		} catch (error) {
			notices.error(m['errors.read_trash'](), error);
			return null;
		}
	}

	/** Deletes the notes and then changes the settings; undoing takes both back. */
	function apply(ids: string[], change: Partial<Settings>) {
		if (!ids.length) return updateSettings(change);
		const previous = { useTrash: settings.useTrash, trashDays: settings.trashDays };
		return perform({
			message: m['selection.deleted']({ count: ids.length }),
			failure: m['errors.empty_trash'](),
			noteIds: ids,
			preview: () => {
				const restore = noteList.preview(ids, () => null);
				return () => {
					updateSettings(previous);
					restore();
				};
			},
			run: async () => {
				const undo = await deleteForever(
					ids,
					platform().notes,
					platform().attachments,
					platform().media
				);
				// Only now, or the background cleanup would get to the notes first.
				updateSettings(change);
				return undo;
			}
		});
	}

	/** Called once the number is complete, or “30” would be read as 3 days halfway through. */
	async function saveDays() {
		const value = days;
		if (mode !== 'after' || value === settings.trashDays) return;
		problem = '';
		if (value === null || !Number.isInteger(value) || value < 1 || value > MAX_TRASH_DAYS) {
			problem = m['settings.trash.invalid_days']({
				max: MAX_TRASH_DAYS,
				current: settings.trashDays ?? m['settings.trash.never']()
			});
		} else {
			const ids = await confirmPurge(value);
			// “Never” may have been chosen while the trash was being read.
			if (mode !== 'after') return;
			if (ids) return apply(ids, { trashDays: value });
		}
		revert();
	}

	function keepForever() {
		problem = '';
		updateSettings({
			trashDays: null,
			lastTrashDays: settings.trashDays ?? settings.lastTrashDays
		});
		revert();
	}

	async function setUseTrash(value: boolean) {
		const ids = value && settings.trashDays !== null ? await confirmPurge(settings.trashDays) : [];
		if (!ids) {
			deleting = 'immediately';
			return;
		}
		await apply(ids, { useTrash: value });
	}

	async function empty() {
		const agreed = await dialogs.ask({
			title: m['settings.trash.ask_empty'](),
			message: m['settings.trash.ask_empty_text']({ count }),
			confirm: m['common.delete'](),
			danger: true
		});
		if (!agreed) return;
		const ids = trashed;
		await perform({
			message: m['settings.trash.emptied']({ count: ids.length }),
			failure: m['errors.empty_trash'](),
			noteIds: ids,
			preview: () => noteList.preview(ids, () => null),
			run: async () =>
				(await purgeTrash(0, platform().notes, platform().attachments, platform().media)).undo
		});
	}
</script>

<Setting
	title={m['settings.trash.title']()}
	description={m['settings.trash.text']()}
	keywords={m['settings.trash.keywords']()}
>
	<div class="stack" role="radiogroup" aria-label={m['settings.trash.group']()}>
		<!-- Keeps the focus where it is, or leaving the field of days would save it first. -->
		<!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
		<label class="option" onmousedown={(event) => event.preventDefault()}>
			<input
				type="radio"
				name="deleting"
				value="trash"
				bind:group={deleting}
				onchange={() => setUseTrash(true)}
			/>
			<span>{m['settings.trash.use']()}<small>{m['settings.trash.use_hint']()}</small></span>
		</label>
		<!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
		<label class="option" onmousedown={(event) => event.preventDefault()}>
			<input
				type="radio"
				name="deleting"
				value="immediately"
				bind:group={deleting}
				onchange={() => setUseTrash(false)}
			/>
			<span>
				{m['settings.trash.immediately']()}<small>{m['settings.trash.immediately_hint']()}</small>
			</span>
		</label>
	</div>

	{#if settings.useTrash}
		<div class="stack part" role="radiogroup" aria-label={m['settings.trash.automatically']()}>
			<span aria-hidden="true">{m['settings.trash.automatically']()}</span>
			<!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
			<label class="option" onmousedown={(event) => event.preventDefault()}>
				<input
					type="radio"
					name="trash-days"
					value="never"
					bind:group={mode}
					onchange={keepForever}
				/>
				<span>{m['settings.trash.never']()}</span>
			</label>
			<div class="after">
				<label class="option">
					<input
						type="radio"
						name="trash-days"
						value="after"
						bind:group={mode}
						onchange={saveDays}
					/>
					<span>{m['settings.trash.after']()}</span>
				</label>
				<input
					type="number"
					min="1"
					max={MAX_TRASH_DAYS}
					aria-label={m['settings.trash.days_field']()}
					class={{ unused: mode !== 'after' }}
					bind:value={days}
					onfocus={() => (mode = 'after')}
					onclick={() => (mode = 'after')}
					oninput={() => {
						mode = 'after';
						problem = '';
					}}
					onblur={saveDays}
					onkeydown={(event) => event.key === 'Enter' && event.currentTarget.blur()}
				/>
				<span>{m['settings.trash.days']({ count: days ?? 0 })}</span>
			</div>
			{#if problem}
				<p class="problem" role="alert">{problem}</p>
			{/if}
		</div>
	{/if}

	<div class="part">
		<button type="button" class="button empty" disabled={!count} onclick={empty}>
			<Trash2 size={16} />
			{m['settings.trash.empty']({ count })}
		</button>
	</div>
</Setting>

<style>
	.part {
		padding-top: 10px;
		border-top: 1px solid var(--border);
	}

	.after {
		display: flex;
		align-items: center;
		gap: 8px;
	}

	input[type='number'] {
		width: 6rem;
	}

	.unused {
		color: var(--muted);
	}

	.problem {
		margin: 0;
		color: var(--danger);
		font-size: 0.875rem;
	}

	.empty {
		color: var(--danger);
	}
</style>
