<!-- Notifications about due notes and tasks. -->
<script lang="ts">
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
			notices.error('Cannot show notifications', error);
		}
		permission = notifications.permission();
		// A refusal changes no state, so the box would stay ticked.
		box.checked = on;
	}
</script>

<Setting
	title="Notifications"
	description="A system notification when a note or a task becomes due, while Memo is open. A phone may put an app in the background to sleep; what was missed is shown when you come back to Memo."
	keywords="reminders due dates alerts"
>
	{#if supported}
		<label class="option">
			<input type="checkbox" checked={on} onchange={(event) => toggle(event.currentTarget)} />
			<span>Notify me when something is due</span>
		</label>
		{#if permission === 'denied'}
			<p class="muted">
				Notifications are blocked. To allow them, tap the icon at the start of the address bar,
				change the permission for notifications and tick the box again. An installed app has no
				address bar: do this with Memo open in the browser.
			</p>
		{/if}
	{:else}
		<p class="muted">This browser cannot show notifications.</p>
	{/if}
</Setting>

<style>
	p {
		margin: 0;
		font-size: 0.875rem;
	}
</style>
