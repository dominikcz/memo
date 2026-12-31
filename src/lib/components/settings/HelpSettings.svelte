<!-- Where to look for more than the interface says. -->
<script lang="ts">
	import BookOpen from '@lucide/svelte/icons/book-open';
	import ExternalLink from '@lucide/svelte/icons/external-link';
	import { platform } from '../../platform/registry.ts';
	import Setting from './Setting.svelte';
</script>

<Setting
	title="Documentation"
	description="How everything in Memo works, with pictures, keyboard shortcuts and solutions to common problems. Opens in a new tab and needs an internet connection."
	keywords="help guide manual"
>
	<div>
		<!-- A site of its own, so the router of the app must not take the link over. -->
		<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -->
		<a class="button" href={platform().documentation} target="_blank" rel="external noopener">
			<BookOpen size={16} /> Open the documentation <ExternalLink size={14} />
		</a>
	</div>
</Setting>
