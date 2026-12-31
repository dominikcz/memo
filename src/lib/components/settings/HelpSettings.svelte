<!-- Where to look for more than the interface says. -->
<script lang="ts">
	import BookOpen from '@lucide/svelte/icons/book-open';
	import ExternalLink from '@lucide/svelte/icons/external-link';
	import { docsPath } from '../../i18n.ts';
	import { m } from '../../paraglide/messages.js';
	import { platform } from '../../platform/registry.ts';
	import Setting from './Setting.svelte';
</script>

<Setting
	title={m['settings.help.title']()}
	description={m['settings.help.text']()}
	keywords={m['settings.help.keywords']()}
>
	<div>
		<!-- A site of its own, so the router of the app must not take the link over. -->
		<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -->
		<a
			class="button"
			href={platform().documentation + docsPath()}
			target="_blank"
			rel="external noopener"
		>
			<BookOpen size={16} />
			{m['settings.help.open']()}
			<ExternalLink size={14} />
		</a>
	</div>
</Setting>
