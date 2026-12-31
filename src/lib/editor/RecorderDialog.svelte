<!-- Recording sound or video and taking a photo, with the state of the device in sight. -->
<script lang="ts">
	import Camera from '@lucide/svelte/icons/camera';
	import Circle from '@lucide/svelte/icons/circle';
	import Square from '@lucide/svelte/icons/square';
	import SwitchCamera from '@lucide/svelte/icons/switch-camera';
	import { onDestroy, untrack } from 'svelte';
	import type { Attachment } from 'svelte/attachments';
	import { m } from '../paraglide/messages.js';
	import { platform } from '../platform/registry.ts';
	import type { CaptureMode, Facing, MediaKind, PickedFile, Recording } from '../platform/types.ts';

	interface Props {
		onsave: (kind: MediaKind, picked: PickedFile) => void;
		onclose: () => void;
	}

	let { onsave, onclose }: Props = $props();

	const capture = platform().capture;

	const MODES: readonly CaptureMode[] = ['audio', 'video', 'photo'];

	let mode = $state<CaptureMode>('audio');
	let facing: Facing = 'environment';
	let stream = $state.raw<MediaStream | null>(null);
	let recording = $state.raw<Recording | null>(null);
	let problem = $state('');
	let level = $state(0);
	let seconds = $state(0);
	let cameras = $state(0);
	let preview = $state.raw<HTMLVideoElement>();
	let timer: ReturnType<typeof setInterval> | undefined;
	let stopLevel: (() => void) | undefined;
	/** Devices opened for a choice made before this one are closed right away. */
	let request = 0;
	let closed = false;

	const clock = $derived(`${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`);

	function release() {
		request++;
		stopLevel?.();
		stopLevel = undefined;
		level = 0;
		if (stream) capture.close(stream);
		stream = null;
	}

	/** Opens the devices before recording, so that the user sees that they work. */
	async function prepare() {
		release();
		problem = '';
		const current = request;
		try {
			const opened = await capture.open(mode, facing);
			if (current !== request) return capture.close(opened);
			stream = opened;
			if (mode !== 'photo') stopLevel = capture.watchLevel(opened, (value) => (level = value));
			cameras = await capture.cameraCount();
		} catch (error) {
			if (current === request) problem = capture.describeError(error, mode);
		}
	}

	function choose(next: CaptureMode) {
		mode = next;
		void prepare();
	}

	function switchCamera() {
		facing = facing === 'environment' ? 'user' : 'environment';
		void prepare();
	}

	async function start() {
		if (!stream || mode === 'photo') return;
		const kind = mode;
		try {
			const session = capture.record(stream, kind);
			recording = session;
			seconds = 0;
			const started = Date.now();
			timer = setInterval(() => (seconds = Math.floor((Date.now() - started) / 1000)), 250);
			const file = await session.file;
			if (!closed) finish(kind, file);
		} catch (error) {
			clearInterval(timer);
			recording = null;
			problem = error instanceof Error ? error.message : String(error);
		}
	}

	async function shoot() {
		if (!preview) return;
		try {
			finish('image', await capture.takePhoto(preview));
		} catch (error) {
			problem = error instanceof Error ? error.message : String(error);
		}
	}

	function finish(kind: MediaKind, file: File) {
		onsave(kind, { file, handle: null });
		onclose();
	}

	const openModal: Attachment<HTMLDialogElement> = (dialog) => {
		dialog.showModal();
		// Untracked, or a change of the devices would close and reopen the dialog.
		untrack(() => void prepare());
		return () => dialog.close();
	};

	const show: Attachment<HTMLVideoElement> = (video) => {
		video.srcObject = stream;
		preview = video;
	};

	onDestroy(() => {
		closed = true;
		clearInterval(timer);
		recording?.stop();
		release();
	});
</script>

<dialog
	aria-labelledby="recorder-title"
	{@attach openModal}
	{onclose}
	oncancel={(event) => {
		// Escape must not throw a recording away by accident.
		if (recording) event.preventDefault();
	}}
>
	<h2 id="recorder-title">{m['recorder.title']()}</h2>
	<div class="modes" role="group" aria-label={m['recorder.what']()}>
		{#each MODES as value (value)}
			<button
				type="button"
				class="chip"
				aria-pressed={mode === value}
				disabled={!!recording}
				onclick={() => choose(value)}
			>
				{m[`recorder.${value}`]()}
			</button>
		{/each}
	</div>

	{#if mode !== 'audio'}
		<div class="view">
			<video autoplay muted playsinline aria-label={m['recorder.camera_preview']()} {@attach show}
			></video>
			{#if cameras > 1 && !recording}
				<button
					type="button"
					class="icon-button switch"
					aria-label={m['recorder.switch_camera']()}
					title={m['recorder.switch_camera']()}
					onclick={switchCamera}
				>
					<SwitchCamera size={20} />
				</button>
			{/if}
		</div>
	{/if}

	{#if problem}
		<p class="problem" role="alert">{problem}</p>
	{:else}
		<p class={['state', { recording }]} aria-live="polite">
			{#if recording}
				<span class="dot" aria-hidden="true"></span>
				{m['recorder.recording']()} <span class="clock">{clock}</span>
			{:else if stream}
				{mode === 'photo' ? m['recorder.ready']() : m['recorder.ready_microphone']()}
			{:else}
				{m['recorder.waiting']()}
			{/if}
		</p>
	{/if}

	{#if mode !== 'photo' && stream}
		<div
			class="meter"
			role="meter"
			aria-label={m['recorder.level']()}
			aria-valuemin="0"
			aria-valuemax="100"
			aria-valuenow={Math.round(level * 100)}
		>
			<span style:width="{level * 100}%"></span>
		</div>
	{/if}

	<div class="actions">
		<button type="button" class="button" onclick={onclose}>
			{recording ? m['recorder.discard']() : m['common.cancel']()}
		</button>
		{#if problem && !stream}
			<button type="button" class="button primary" onclick={prepare}>
				{m['recorder.try_again']()}
			</button>
		{:else if recording}
			<button type="button" class="button primary" onclick={() => recording?.stop()}>
				<Square size={14} fill="currentColor" />
				{m['recorder.stop_and_add']()}
			</button>
		{:else if mode === 'photo'}
			<button type="button" class="button primary" disabled={!stream} onclick={shoot}>
				<Camera size={16} />
				{m['recorder.take_photo']()}
			</button>
		{:else}
			<button type="button" class="button primary" disabled={!stream} onclick={start}>
				<Circle size={14} fill="currentColor" />
				{m['recorder.start']()}
			</button>
		{/if}
	</div>
</dialog>

<style>
	dialog {
		width: min(32rem, calc(100vw - 24px));
		padding: 20px;
		border: 1px solid var(--border);
		border-radius: var(--radius);
		background: var(--surface);
		color: var(--text);
	}

	dialog::backdrop {
		background: rgb(0 0 0 / 0.55);
	}

	h2 {
		margin: 0 0 14px;
		font-size: 1.05rem;
	}

	.modes,
	.actions {
		display: flex;
		flex-wrap: wrap;
		gap: 8px;
	}

	.modes {
		margin-bottom: 12px;
	}

	.view {
		position: relative;
	}

	video {
		display: block;
		width: 100%;
		max-height: 50vh;
		border-radius: 8px;
		background: #000;
		object-fit: contain;
	}

	.switch {
		position: absolute;
		top: 8px;
		right: 8px;
		background: var(--surface);
	}

	.state {
		display: flex;
		align-items: center;
		gap: 8px;
		margin: 14px 0 8px;
	}

	.state.recording {
		color: var(--danger);
		font-weight: 600;
	}

	.dot {
		width: 14px;
		height: 14px;
		border-radius: 50%;
		background: var(--danger);
		animation: blink 1s ease-in-out infinite;
	}

	@keyframes blink {
		50% {
			opacity: 0.25;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.dot {
			animation: none;
		}
	}

	.clock {
		font-variant-numeric: tabular-nums;
	}

	.meter {
		height: 10px;
		overflow: hidden;
		border-radius: 999px;
		background: var(--subtle);
	}

	.meter span {
		display: block;
		height: 100%;
		background: var(--accent);
		transition: width 60ms linear;
	}

	.problem {
		color: var(--danger);
	}

	.actions {
		justify-content: flex-end;
		margin-top: 16px;
	}
</style>
