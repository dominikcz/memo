<!-- How done tasks are listed. -->
<script lang="ts">
	import { DONE_ORDERS, type DoneOrder } from '../../domain/todo.ts';
	import TodoEditor from '../../editor/TodoEditor.svelte';
	import { serializeTodo } from '../../markdown/todo.ts';
	import { settings, updateSettings } from '../../state/settings.svelte.ts';
	import Setting from './Setting.svelte';
	import SettingGroup from './SettingGroup.svelte';
	import { sampleTasks } from './samples.ts';

	const sampleList = serializeTodo({ items: sampleTasks, media: [] });
</script>

<SettingGroup label="Done tasks">
	<Setting
		title="Order of done tasks"
		description="Where a task goes once it is checked."
		keywords="Strike through {Object.values(DONE_ORDERS).join(' ')}"
	>
		<div class="stack" role="radiogroup" aria-label="Order of done tasks">
			{#each Object.entries(DONE_ORDERS) as [value, label] (value)}
				{const doneOrder = $derived(value as DoneOrder)}
				<label class="option">
					<input
						type="radio"
						name="done-order"
						{value}
						checked={settings.doneOrder === doneOrder}
						onchange={() => updateSettings({ doneOrder })}
					/>
					<span>Strike through and {label.toLowerCase()}</span>
				</label>
			{/each}
		</div>
	</Setting>

	<Setting
		title="Group done tasks"
		description="Done tasks go to a list at the end that is closed until you open it. A done subtask is shown there under its parent."
		keywords="Group done tasks at the end"
	>
		<label class="option">
			<input
				type="checkbox"
				checked={settings.groupDone}
				onchange={(event) => updateSettings({ groupDone: event.currentTarget.checked })}
			/>
			<span>Group done tasks at the end</span>
		</label>
	</Setting>

	<!-- The very editor of TODO lists, so that checking and “Done” work as they do there. -->
	{#snippet preview()}
		<TodoEditor value={sampleList} sample />
	{/snippet}
</SettingGroup>
