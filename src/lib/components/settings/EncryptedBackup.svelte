<!-- A backup only its key card opens, to be kept or sent anywhere. -->
<script lang="ts">
	import KeyRound from '@lucide/svelte/icons/key-round';
	import LockKeyhole from '@lucide/svelte/icons/lock-keyhole';
	import Share2 from '@lucide/svelte/icons/share-2';
	import { newCode } from '../../domain/key-code.ts';
	import { m } from '../../paraglide/messages.js';
	import { platform } from '../../platform/registry.ts';
	import { useKeyCard } from '../../state/key-cards.ts';
	import { settings } from '../../state/settings.svelte.ts';
	import { backUpEncrypted } from '../../state/transfer.ts';
	import { cardNumber } from '../../storage/encryption.ts';
	import KeyCardReader from '../KeyCardReader.svelte';
	import KeyCardDialog from './KeyCardDialog.svelte';
	import ReplaceCardDialog from './ReplaceCardDialog.svelte';
	import Setting from './Setting.svelte';

	/** The open dialog. A new card is not used before the user has put it away. */
	type Step =
		| { name: 'show' | 'create'; code: string }
		| { name: 'read' }
		| { name: 'replace'; number: string; next: { code: string; number: string } | null };

	let busy = $state(false);
	let step = $state.raw<Step | null>(null);
	const current = $derived(settings.keyCards.at(0));
	const previous = $derived(settings.keyCards.slice(1));

	const close = () => (step = null);

	async function backUp(way: 'save' | 'share') {
		busy = true;
		await backUpEncrypted(current!.code, way);
		busy = false;
	}

	const create = () => (step = { name: 'create', code: newCode() });

	/** Without backups made with the current card there is nothing to warn about. */
	async function makeNew() {
		if (current?.used) {
			step = { name: 'replace', number: await cardNumber(current.code), next: null };
		} else create();
	}

	async function takeOver(code: string) {
		if (!current?.used) return use(code, true);
		const [number, next] = await Promise.all([cardNumber(current.code), cardNumber(code)]);
		step = { name: 'replace', number, next: { code, number: next } };
	}

	/** A card from elsewhere may have locked backups there. */
	function use(code: string, used: boolean) {
		useKeyCard(code, used);
		close();
	}

	function keep() {
		if (step?.name === 'create') use(step.code, false);
	}

	function agree() {
		if (step?.name !== 'replace') return;
		if (step.next) use(step.next.code, true);
		else create();
	}

	const check = async (code: string) =>
		code === current?.code ? m['key_card.in_use']({ number: await cardNumber(code) }) : null;
</script>

<Setting
	title={m['settings.encrypted.title']()}
	description={m['settings.encrypted.text']()}
	keywords={m['settings.encrypted.keywords']()}
>
	{#if current}
		<div class="actions">
			<button type="button" class="button primary" disabled={busy} onclick={() => backUp('save')}>
				<LockKeyhole size={16} />
				{m['settings.encrypted.save']()}
			</button>
			{#if platform().transfer.sharesAnyFile()}
				<button type="button" class="button" disabled={busy} onclick={() => backUp('share')}>
					<Share2 size={16} />
					{m['settings.encrypted.share']()}
				</button>
			{/if}
		</div>
		{#await cardNumber(current.code) then number}
			<p>{m['settings.encrypted.opens']({ number })}</p>
		{/await}
		<div class="actions">
			<button
				type="button"
				class="button"
				onclick={() => (step = { name: 'show', code: current.code })}
			>
				<KeyRound size={16} />
				{m['settings.encrypted.show']()}
			</button>
			<button type="button" class="button" disabled={busy} onclick={makeNew}>
				{m['key_card.replace']()}
			</button>
			<button
				type="button"
				class="button"
				disabled={busy}
				onclick={() => (step = { name: 'read' })}
			>
				{m['settings.encrypted.use_other']()}
			</button>
		</div>
		{#if previous.length}
			<details>
				<summary>{m['settings.encrypted.previous']()}</summary>
				<p class="muted">{m['settings.encrypted.previous_hint']()}</p>
				<div class="actions">
					{#each previous as { code } (code)}
						<button type="button" class="chip" onclick={() => (step = { name: 'show', code })}>
							<KeyRound size={14} />
							{#await cardNumber(code) then number}{number}{/await}
						</button>
					{/each}
				</div>
			</details>
		{/if}
	{:else}
		<div class="actions">
			<button type="button" class="button primary" onclick={create}>
				<KeyRound size={16} />
				{m['settings.encrypted.create']()}
			</button>
			<button type="button" class="button" onclick={() => (step = { name: 'read' })}>
				{m['settings.encrypted.use']()}
			</button>
		</div>
	{/if}
</Setting>

{#if step?.name === 'create'}
	<KeyCardDialog code={step.code} onkeep={keep} onclose={close} />
{:else if step?.name === 'show'}
	<KeyCardDialog code={step.code} onclose={close} />
{:else if step?.name === 'read'}
	<KeyCardReader
		title={current ? m['settings.encrypted.use_other']() : m['settings.encrypted.use']()}
		text={m['key_card.use_text']()}
		{check}
		onread={takeOver}
		onclose={close}
	/>
{:else if step?.name === 'replace' && current}
	<ReplaceCardDialog
		code={current.code}
		number={step.number}
		next={step.next?.number ?? null}
		onagree={agree}
		onclose={close}
	/>
{/if}

<style>
	.actions {
		display: flex;
		flex-wrap: wrap;
		gap: 8px;
	}

	p {
		margin: 0;
		font-size: 0.875rem;
	}

	summary {
		font-size: 0.875rem;
		cursor: pointer;
	}

	details p {
		margin: 6px 0 10px;
	}
</style>
