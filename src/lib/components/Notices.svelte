<script lang="ts">
	import { notices } from '../state/notices.svelte.ts';
	import X from '@lucide/svelte/icons/x';
</script>

{#if notices.items.length}
	<div class="notices">
		{#each notices.items as notice (notice.id)}
			<div class={['notice', { info: notice.info }]} role={notice.info ? 'log' : 'alert'}>
				<span>{notice.message}</span>
				<button
					type="button"
					class="icon-button"
					aria-label="Dismiss message"
					onclick={() => notices.dismiss(notice.id)}
				>
					<X size={16} />
				</button>
			</div>
		{/each}
	</div>
{/if}

<style>
	.notices {
		position: fixed;
		bottom: 16px;
		left: max(var(--page-gutter), (100% - var(--page-width)) / 2 + var(--page-gutter));
		z-index: 10;
		display: grid;
		gap: 8px;
		max-width: min(28rem, calc(100vw - 112px));
	}

	.notice {
		display: flex;
		align-items: center;
		gap: 8px;
		padding: 8px 8px 8px 14px;
		border: 1px solid var(--danger);
		border-radius: var(--radius);
		background: var(--surface);
		box-shadow: 0 4px 16px rgb(0 0 0 / 0.2);
	}

	.info {
		border-color: var(--accent);
	}
</style>
