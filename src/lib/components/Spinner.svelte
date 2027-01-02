<!-- A turning ring: something is being done and it cannot be told for how long. -->
<script lang="ts">
	let { size = 16 }: { size?: number } = $props();
</script>

<span style:width="{size}px" style:height="{size}px" aria-hidden="true"></span>

<style>
	span {
		display: inline-block;
		flex: none;
		border: 2px solid currentColor;
		border-right-color: transparent;
		border-radius: 50%;
		animation: turn 0.8s linear infinite;
	}

	@keyframes turn {
		to {
			transform: rotate(360deg);
		}
	}
</style>
