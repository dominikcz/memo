<!-- Saving everything to a file, and bringing it back. -->
<script lang="ts">
	import Download from '@lucide/svelte/icons/download';
	import { formatDate } from '../../domain/date-format.ts';
	import { m } from '../../paraglide/messages.js';
	import { platform } from '../../platform/registry.ts';
	import { dateStyle, settings } from '../../state/settings.svelte.ts';
	import { backUp } from '../../state/transfer.ts';
	import ImportButton from '../ImportButton.svelte';
	import EncryptedBackup from './EncryptedBackup.svelte';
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
	title={m['settings.backup.title']()}
	description={m['settings.backup.text']()}
	keywords={m['settings.backup.keywords']()}
>
	<div class="actions">
		<button type="button" class="button primary" disabled={busy} onclick={save}>
			<Download size={16} />
			{m['settings.backup.button']()}
		</button>
		<ImportButton />
	</div>
	<p class="muted">
		{settings.lastBackup
			? m['settings.backup.last']({
					date: formatDate(new Date(settings.lastBackup), dateStyle(), { withTime: true })
				})
			: m['settings.backup.never']()}
	</p>
	{#await persisted then kept}
		{#if kept !== null}
			<p class="muted">
				{kept ? platform().texts.dataProtected() : m['settings.backup.not_persisted']()}
			</p>
		{/if}
	{/await}
</Setting>

<EncryptedBackup />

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
