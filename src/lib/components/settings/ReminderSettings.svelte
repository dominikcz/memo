<!-- Notifications about due notes and tasks. -->
<script lang="ts">
	import { m } from '../../paraglide/messages.js';
	import { platform } from '../../platform/registry.ts';
	import { notices } from '../../state/notices.svelte.ts';
	import { settings, updateSettings } from '../../state/settings.svelte.ts';
	import Setting from './Setting.svelte';

	const { notifications } = platform();
	const supported = notifications.supported();
	let permission = $state(notifications.permission());
	const on = $derived(settings.notifications && permission === 'granted');

	async function toggle(box: HTMLInputElement) {
		try {
			updateSettings({ notifications: box.checked && (await notifications.enable()) });
		} catch (error) {
			updateSettings({ notifications: false });
			notices.error(m['errors.notifications'](), error);
		}
		permission = notifications.permission();
		// A refusal changes no state, so the box would stay ticked.
		box.checked = on;
	}
</script>

<Setting
	title={m['settings.notifications.title']()}
	description={m['settings.notifications.text']()}
	keywords={m['settings.notifications.keywords']()}
>
	{#if supported}
		<label class="option">
			<input type="checkbox" checked={on} onchange={(event) => toggle(event.currentTarget)} />
			<span>{m['settings.notifications.option']()}</span>
		</label>
		{#if permission === 'denied'}
			<p class="muted">{m['settings.notifications.blocked']()}</p>
		{/if}
	{:else}
		<p class="muted">{m['settings.notifications.unsupported']()}</p>
	{/if}
</Setting>

<style>
	p {
		margin: 0;
		font-size: 0.875rem;
	}
</style>
