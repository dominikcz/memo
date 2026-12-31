<!-- The effect of a setting, or of several that share the example. -->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import { m } from '../../paraglide/messages.js';

	let { children }: { children: Snippet } = $props();
</script>

<div class="preview">
	<p class="preview-title">{m['settings.preview']()}</p>
	{@render children()}
</div>

<style>
	.preview {
		min-width: 0;
		padding: 12px;
		border-radius: 8px;
		background: var(--bg);
	}

	.preview-title {
		margin: 0 0 8px;
		color: var(--muted);
		font-size: 0.75rem;
		font-weight: 600;
		text-transform: uppercase;
	}
</style>
