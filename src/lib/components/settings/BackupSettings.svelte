<!-- Saving everything to a file, and bringing it back. -->
<script lang="ts">
	import Download from '@lucide/svelte/icons/download';
	import { formatDate } from '../../domain/date-format.ts';
	import { platform } from '../../platform/registry.ts';
	import { dateStyle, settings } from '../../state/settings.svelte.ts';
	import { backUp } from '../../state/transfer.ts';
	import ImportButton from '../ImportButton.svelte';
	import Setting from './Setting.svelte';

	let busy = $state(false);
	const persisted = platform().protection.persisted();

	async function save() {
		busy = true;
		await backUp();
		busy = false;
	}
</script>

<Setting
	title="Backup"
	description="Your notes exist only on this device. A backup is one ZIP file with your notes, the archive and your settings; deleted notes are left out."
	keywords="Back up everything Import files restore export"
>
	<div class="actions">
		<button type="button" class="button primary" disabled={busy} onclick={save}>
			<Download size={16} /> Back up everything
		</button>
		<ImportButton />
	</div>
	<p class="muted">
		Last backup:
		{settings.lastBackup
			? formatDate(new Date(settings.lastBackup), dateStyle(), { withTime: true })
			: 'never'}
	</p>
	{#await persisted then kept}
		{#if kept !== null}
			<p class="muted">
				{kept
					? 'The browser keeps your notes until you delete them or clear the data of this site.'
					: 'The browser may delete your notes when the device runs short of space. Installing Memo as an app helps.'}
			</p>
		{/if}
	{/await}
</Setting>

<style>
	.actions {
		display: flex;
		flex-wrap: wrap;
		gap: 8px;
	}

	p {
		margin: 0;
		font-size: 0.875rem;
	}
</style>
