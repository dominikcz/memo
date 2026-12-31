<!-- How done tasks are listed. -->
<script lang="ts">
	import { DONE_ORDERS } from '../../domain/todo.ts';
	import TodoEditor from '../../editor/TodoEditor.svelte';
	import { serializeTodo } from '../../markdown/todo.ts';
	import { m } from '../../paraglide/messages.js';
	import { settings, updateSettings } from '../../state/settings.svelte.ts';
	import Setting from './Setting.svelte';
	import SettingGroup from './SettingGroup.svelte';
	import { sampleTasks } from './samples.ts';

	const sampleList = $derived(serializeTodo({ items: sampleTasks(), media: [] }));
</script>

<SettingGroup label={m['settings.done_group']()}>
	<Setting
		title={m['settings.done_order.title']()}
		description={m['settings.done_order.text']()}
		keywords={DONE_ORDERS.map((order) => m[`settings.done_order.${order}`]()).join(' ')}
	>
		<div class="stack" role="radiogroup" aria-label={m['settings.done_order.title']()}>
			{#each DONE_ORDERS as doneOrder (doneOrder)}
				<label class="option">
					<input
						type="radio"
						name="done-order"
						value={doneOrder}
						checked={settings.doneOrder === doneOrder}
						onchange={() => updateSettings({ doneOrder })}
					/>
					<span>{m[`settings.done_order.${doneOrder}`]()}</span>
				</label>
			{/each}
		</div>
	</Setting>

	<Setting
		title={m['settings.group_done.title']()}
		description={m['settings.group_done.text']()}
		keywords={m['settings.group_done.option']()}
	>
		<label class="option">
			<input
				type="checkbox"
				checked={settings.groupDone}
				onchange={(event) => updateSettings({ groupDone: event.currentTarget.checked })}
			/>
			<span>{m['settings.group_done.option']()}</span>
		</label>
	</Setting>

	<!-- The very editor of TODO lists, so that checking and “Done” work as they do there. -->
	{#snippet preview()}
		<!-- The editor reads its list once, so another language needs a new one. -->
		{#key sampleList}
			<TodoEditor value={sampleList} sample />
		{/key}
	{/snippet}
</SettingGroup>
