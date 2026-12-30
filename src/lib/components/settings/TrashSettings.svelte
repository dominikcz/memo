<!-- The trash and permanent deletion. -->
<script lang="ts">
	import Trash2 from '@lucide/svelte/icons/trash-2';
	import { browser } from '$app/env';
	import { notesInView } from '../../domain/list.ts';
	import { attachmentStore, mediaResolver, noteStore } from '../../platform/web.ts';
	import { noteList } from '../../state/note-list.svelte.ts';
	import { notices } from '../../state/notices.svelte.ts';
	import { MAX_TRASH_DAYS, settings, updateSettings } from '../../state/settings.svelte.ts';
	import { purgeTrash, expiredNotes } from '../../storage/note-actions.ts';
	import Setting from './Setting.svelte';

	if (browser) void noteList.refresh();

	const count = $derived(notesInView(noteList.items ?? [], 'deleted').length);
	// What the controls show; a change that is refused puts back what is in force.
	let useTrash = $derived(settings.useTrash);
	let mode = $derived(settings.trashDays === null ? 'never' : 'after');
	let days = $derived<number | null>(settings.trashDays ?? settings.lastTrashDays);
	let problem = $state('');

	const counted = (n: number) => (n === 1 ? '1 note' : `${n} notes`);

	function revert() {
		mode = settings.trashDays === null ? 'never' : 'after';
		days = settings.trashDays ?? settings.lastTrashDays;
	}

	/** Some changes delete notes for good the moment they are made, so those are asked about. */
	async function confirmPurge(limit: number): Promise<boolean> {
		try {
			const n = expiredNotes((await noteStore.list()).notes, limit).length;
			return (
				!n ||
				confirm(
					`${counted(n)} in the trash for ${limit} days or longer will be deleted permanently now. Continue?`
				)
			);
		} catch (error) {
			notices.error('Failed to read the trash', error);
			return false;
		}
	}

	/** Called once the number is complete, or “30” would be read as 3 days halfway through. */
	async function saveDays() {
		const value = days;
		if (mode !== 'after' || value === settings.trashDays) return;
		problem = '';
		if (value === null || !Number.isInteger(value) || value < 1 || value > MAX_TRASH_DAYS) {
			const current = settings.trashDays === null ? 'Never' : settings.trashDays;
			problem = `Enter a whole number of days from 1 to ${MAX_TRASH_DAYS}. It stays at ${current}.`;
		} else {
			const agreed = await confirmPurge(value);
			// “Never” may have been chosen while the trash was being read.
			if (mode !== 'after') return;
			if (agreed) {
				updateSettings({ trashDays: value });
				return;
			}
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
		if (value && settings.trashDays !== null && !(await confirmPurge(settings.trashDays))) {
			useTrash = false;
			return;
		}
		updateSettings({ useTrash: value });
	}

	async function empty() {
		if (!confirm(`Delete ${counted(count)} in the trash permanently? This cannot be undone.`))
			return;
		try {
			await purgeTrash(0, noteStore, attachmentStore, mediaResolver);
		} catch (error) {
			notices.error('Failed to empty the trash', error);
		}
		await noteList.refresh();
	}
</script>

<Setting
	title="Trash"
	description="Deleted notes and lists can be restored from the trash. Without it they are deleted permanently at once."
	keywords="Use the trash"
>
	<label class="option">
		<input
			type="checkbox"
			bind:checked={useTrash}
			onchange={(event) => setUseTrash(event.currentTarget.checked)}
		/>
		<span>Use the trash</span>
	</label>
</Setting>

{#if settings.useTrash}
	<Setting
		title="Empty the trash automatically"
		description="Deletes notes permanently after they have been in the trash for a while."
		keywords="Never After days"
	>
		<div class="stack" role="radiogroup" aria-label="Empty the trash automatically">
			<!-- Keeps the focus where it is, or leaving the field would save its number first. -->
			<!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
			<label class="option" onmousedown={(event) => event.preventDefault()}>
				<input
					type="radio"
					name="trash-days"
					value="never"
					bind:group={mode}
					onchange={keepForever}
				/>
				<span>Never</span>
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
					<span>After</span>
				</label>
				<input
					type="number"
					min="1"
					max={MAX_TRASH_DAYS}
					aria-label="Days in the trash"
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
				<span>days</span>
			</div>
		</div>
		{#if problem}
			<p class="problem" role="alert">{problem}</p>
		{/if}
	</Setting>
{/if}

<Setting
	title="Empty the trash now"
	description="Deletes every note in the trash permanently, with its attachments."
>
	<div>
		<button type="button" class="button empty" disabled={!count} onclick={empty}>
			<Trash2 size={16} /> Empty the trash ({count})
		</button>
	</div>
</Setting>

<style>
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
