<script lang="ts">
	import type { Component, Snippet } from 'svelte';

	interface Props {
		label: string;
		icon: Component<{ size?: number; fill?: string }>;
		onclick: () => void;
		/** Set only for toggles - the button then has `aria-pressed`. */
		pressed?: boolean;
		disabled?: boolean;
		filled?: boolean;
		children?: Snippet;
	}

	let { label, icon: Icon, onclick, pressed, disabled, filled = false, children }: Props = $props();
</script>

<!-- `preventDefault` on mousedown keeps a click from losing the editor selection. -->
<button
	type="button"
	class="icon-button"
	aria-label={label}
	aria-pressed={pressed}
	title={label}
	{disabled}
	onmousedown={(event) => event.preventDefault()}
	{onclick}
>
	<Icon size={18} fill={filled ? 'currentColor' : 'none'} />
	{@render children?.()}
</button>
