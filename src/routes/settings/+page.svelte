<script lang="ts">
	import ArrowUp from '@lucide/svelte/icons/arrow-up';
	import ShieldCheck from '@lucide/svelte/icons/shield-check';
	import PageHeader from '#lib/components/PageHeader.svelte';
	import BackupSettings from '#lib/components/settings/BackupSettings.svelte';
	import { setFilter } from '#lib/components/settings/filter.ts';
	import HelpSettings from '#lib/components/settings/HelpSettings.svelte';
	import HomeSettings from '#lib/components/settings/HomeSettings.svelte';
	import LabelSettings from '#lib/components/settings/LabelSettings.svelte';
	import NoteSettings from '#lib/components/settings/NoteSettings.svelte';
	import ReminderSettings from '#lib/components/settings/ReminderSettings.svelte';
	import { scrollBehavior } from '#lib/components/settings/scroll.ts';
	import SectionTabs from '#lib/components/settings/SectionTabs.svelte';
	import SettingsSection from '#lib/components/settings/SettingsSection.svelte';
	import TodoSettings from '#lib/components/settings/TodoSettings.svelte';
	import TrashSettings from '#lib/components/settings/TrashSettings.svelte';
	import { searchWords } from '#lib/domain/list.ts';
	import { closeView } from '#lib/state/navigation.ts';

	const sections = [
		{ id: 'main-screen', title: 'Main screen', component: HomeSettings },
		{ id: 'note-appearance', title: 'Note appearance', component: NoteSettings },
		{ id: 'labels-colors', title: 'Labels and colors', tab: 'Labels', component: LabelSettings },
		{
			id: 'done-tasks',
			title: 'Done tasks in TODO lists',
			tab: 'Done tasks',
			component: TodoSettings
		},
		{ id: 'reminders', title: 'Reminders', component: ReminderSettings },
		{ id: 'backup', title: 'Backup', component: BackupSettings },
		{ id: 'deleting', title: 'Deleting', component: TrashSettings },
		{ id: 'help', title: 'Help', component: HelpSettings }
	];

	let query = $state('');
	setFilter({
		get words() {
			return searchWords(query);
		}
	});

	let scrolled = $state(0);
</script>

<svelte:head>
	<title>Settings - Memo</title>
</svelte:head>

<svelte:window bind:scrollY={scrolled} />

{#snippet tabs()}
	<SectionTabs {sections} />
{/snippet}

<main class="page settings">
	<PageHeader title="Settings" onback={closeView} below={query.trim() ? undefined : tabs}>
		{#snippet actions()}
			<input type="search" aria-label="Filter settings" placeholder="Filter" bind:value={query} />
		{/snippet}
	</PageHeader>

	{#if !query.trim()}
		<p class="privacy">
			<ShieldCheck size={24} />
			<span>
				Memo works locally and privately. Notes stay on this device - no account, no cloud and no
				tracking. Dictation is the exception: your browser may send the recording to its speech
				service.
			</span>
		</p>
	{/if}

	{#each sections as { id, title, component: Section } (id)}
		<SettingsSection {id} {title}>
			<Section />
		</SettingsSection>
	{/each}

	<p class="none muted">No settings match the filter.</p>

	<footer class="version muted">{__APP_VERSION__}</footer>
</main>

{#if scrolled > 400}
	<button
		type="button"
		class="to-top"
		aria-label="Back to top"
		title="Back to top"
		onclick={() => scrollTo({ top: 0, behavior: scrollBehavior() })}
	>
		<ArrowUp size={22} />
	</button>
{/if}

<style>
	.settings {
		max-width: 48rem;
		/* The last setting can be scrolled clear of the button in the corner. */
		padding-bottom: 80px;
	}

	input[type='search'] {
		width: min(14rem, 50%);
		padding: 7px 10px;
		border: 1px solid var(--border);
		border-radius: 8px;
		background: var(--surface);
	}

	.privacy {
		display: flex;
		gap: 12px;
		margin: 0 0 24px;
		padding: 14px;
		border: 1px solid var(--border);
		border-radius: var(--radius);
		background: var(--surface);
	}

	.privacy :global(svg) {
		flex: none;
		color: var(--accent);
	}

	.none {
		display: none;
	}

	.settings:not(:has(:global(.setting:not([hidden])))) .none {
		display: block;
	}

	.version {
		margin-top: 32px;
		font-size: 0.8rem;
		text-align: center;
	}

	.to-top {
		position: fixed;
		z-index: 3;
		/* The right edge of the settings, or of the screen when they fill it. */
		right: max(
			var(--page-gutter),
			env(safe-area-inset-right),
			(100% - 48rem) / 2 + var(--page-gutter)
		);
		bottom: max(20px, env(safe-area-inset-bottom));
		display: grid;
		place-items: center;
		width: 48px;
		height: 48px;
		padding: 0;
		border: 0;
		border-radius: 14px;
		background: var(--accent);
		color: var(--accent-text);
		box-shadow: 0 6px 18px rgb(0 0 0 / 0.3);
		cursor: pointer;
	}
</style>
