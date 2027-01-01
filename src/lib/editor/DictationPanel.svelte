<!-- Dictation in MediaButtons: what is heard, shown where it cannot be missed. -->
<script lang="ts">
	import Mic from '@lucide/svelte/icons/mic';
	import Square from '@lucide/svelte/icons/square';
	import { dictationLanguages } from '../i18n.ts';
	import { m } from '../paraglide/messages.js';
	import type { SpeechPhase } from '../platform/types.ts';

	interface Props {
		phase: SpeechPhase;
		/** Words heard but not typed yet. */
		interim: string;
		/** Recognized on the device rather than by a service. */
		local: boolean;
		/** What is being listened for, such as `pl-PL`. */
		language: string;
		onlanguage: (language: string) => void;
		onstop: () => void;
	}

	let { phase, interim, local, language, onlanguage, onstop }: Props = $props();

	let height = $state(0);

	// Messages appear at the bottom too, and would cover the panel: `Notices` puts them above it.
	$effect(() => {
		const { style } = document.documentElement;
		style.setProperty('--dictation-space', `${height + 30}px`);
		return () => style.removeProperty('--dictation-space');
	});

	const languages = $derived.by(() => {
		const known = dictationLanguages();
		// The browser may prefer a variant that is not among the common ones.
		if (known.some(({ tag }) => tag === language)) return known;
		return [{ tag: language, name: language }, ...known];
	});
</script>

<section class={['panel', phase]} aria-label={m['dictation.label']()} bind:offsetHeight={height}>
	<span class="mic" aria-hidden="true"><Mic size={22} /></span>
	<div class="middle">
		<div class="text" aria-live="polite">
			<strong>{m[`dictation.${phase}`]()}</strong>
			<span class="muted">
				{interim || (local ? m['dictation.speak_local']() : m['dictation.speak_online']())}
			</span>
		</div>
		<select
			aria-label={m['settings.dictation.title']()}
			title={m['settings.dictation.title']()}
			value={language}
			onchange={(event) => onlanguage(event.currentTarget.value)}
		>
			{#each languages as { tag, name } (tag)}
				<option value={tag} lang={tag}>{name}</option>
			{/each}
		</select>
	</div>
	<button type="button" class="button" onclick={onstop}>
		<Square size={14} fill="currentColor" />
		{m['common.stop']()}
	</button>
</section>

<style>
	.panel {
		position: fixed;
		z-index: 9;
		bottom: max(20px, env(safe-area-inset-bottom));
		left: 50%;
		display: flex;
		align-items: center;
		gap: 16px;
		width: min(30rem, calc(100vw - 24px));
		padding: 12px 14px;
		border: 2px solid var(--accent);
		border-radius: 16px;
		background: var(--surface);
		box-shadow: 0 8px 28px rgb(0 0 0 / 0.3);
		translate: -50% 0;
	}

	.mic {
		display: grid;
		flex: none;
		place-items: center;
		width: 44px;
		height: 44px;
		border-radius: 50%;
		background: var(--accent);
		color: var(--accent-text);
	}

	/* Waves spreading from the microphone, quicker while someone speaks. */
	.listening .mic,
	.hearing .mic {
		animation: wave 1.6s ease-out infinite;
	}

	.hearing .mic {
		animation-duration: 0.7s;
	}

	.starting .mic {
		opacity: 0.5;
	}

	@keyframes wave {
		from {
			box-shadow: 0 0 0 0 color-mix(in srgb, var(--accent) 60%, transparent);
		}

		to {
			box-shadow: 0 0 0 14px transparent;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.panel .mic {
			animation: none;
			outline: 3px solid var(--accent-soft);
		}
	}

	.middle {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		flex: 1;
		gap: 6px;
		justify-items: start;
		min-width: 0;
	}

	.text {
		display: grid;
		width: 100%;
		min-width: 0;
	}

	select {
		max-width: 100%;
		padding: 3px 6px;
		font-size: 0.85rem;
	}

	.text span {
		overflow: hidden;
		font-size: 0.85rem;
		text-overflow: ellipsis;
		white-space: nowrap;
	}
</style>
