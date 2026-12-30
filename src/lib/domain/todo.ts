/**
 * Operations on a TODO list kept as a flat array: an item's subtasks are the following items
 * with a greater depth. Every operation returns a new array and keeps the depths consistent.
 */
export interface TodoItem {
	text: string;
	checked: boolean;
	important: boolean;
	remindAt: string | null;
	/** When the item was checked; recorded only while done tasks are listed in that order. */
	doneAt: string | null;
	depth: number;
	/** How the item was written in Markdown; kept for as long as `text` stays unchanged. */
	source?: { text: string; markdown: string };
}

export const emptyItem = (depth = 0): TodoItem => ({
	text: '',
	checked: false,
	important: false,
	remindAt: null,
	doneAt: null,
	depth
});

/** Index just past the item and its subtasks. */
export function subtreeEnd(items: readonly TodoItem[], index: number): number {
	let end = index + 1;
	while (end < items.length && items[end].depth > items[index].depth) end++;
	return end;
}

/** A new item directly below: the first subtask of a parent, otherwise a sibling. */
export function itemBelow(items: readonly TodoItem[], index: number): TodoItem {
	const hasSubtasks = subtreeEnd(items, index) > index + 1;
	return emptyItem(items[index].depth + (hasSubtasks ? 1 : 0));
}

export function removeItem<T extends TodoItem>(items: readonly T[], index: number): T[] {
	return [...items.slice(0, index), ...items.slice(subtreeEnd(items, index))];
}

const shift = <T extends TodoItem>(items: readonly T[], by: number): T[] =>
	items.map((item) => ({ ...item, depth: item.depth + by }));

/** `direction` 1 makes the item a subtask of the one above, -1 moves it a level up. */
export function indentItem<T extends TodoItem>(
	items: readonly T[],
	index: number,
	direction: 1 | -1
): T[] | null {
	const { depth } = items[index];
	const allowed = direction > 0 ? index > 0 && items[index - 1].depth >= depth : depth > 0;
	if (!allowed) return null;
	const end = subtreeEnd(items, index);
	return [
		...items.slice(0, index),
		...shift(items.slice(index, end), direction),
		...items.slice(end)
	];
}

/** Depths the item may take when inserted between `items[at - 1]` and `items[at]`. */
export function depthRange(items: readonly TodoItem[], at: number): [number, number] {
	return [items[at]?.depth ?? 0, at > 0 ? items[at - 1].depth + 1 : 0];
}

/**
 * Moves the item with its subtasks before `items[target]` (`items.length` = the end),
 * at the depth closest to `depth` that fits there.
 */
export function moveItem<T extends TodoItem>(
	items: readonly T[],
	index: number,
	target: number,
	depth: number
): T[] | null {
	const end = subtreeEnd(items, index);
	if (target > index && target < end) return null;
	const moved = items.slice(index, end);
	const rest = [...items.slice(0, index), ...items.slice(end)];
	const at = target >= end ? target - moved.length : target;
	const [min, max] = depthRange(rest, at);
	const next = Math.max(min, Math.min(max, depth));
	if (at === index && next === items[index].depth) return null;
	rest.splice(at, 0, ...shift(moved, next - items[index].depth));
	return rest;
}

/** Swaps the item with the previous or next sibling shown in the same part of the list. */
export function moveAmongSiblings<T extends TodoItem>(
	items: readonly T[],
	index: number,
	direction: 1 | -1,
	section: (item: T) => boolean = (item) => item.checked
): T[] | null {
	const { depth } = items[index];
	for (let i = index + direction; i >= 0 && i < items.length; i += direction) {
		if (items[i].depth < depth) break;
		if (items[i].depth > depth || section(items[i]) !== section(items[index])) continue;
		return moveItem(items, index, direction < 0 ? i : subtreeEnd(items, i), depth);
	}
	return null;
}

/**
 * Order on screen: done items sink to the bottom of their sibling group, ordered by `rank`
 * when given. Returns indexes into `items`; the stored order does not change.
 */
export function displayOrder<T extends TodoItem>(
	items: readonly T[],
	sinks: (item: T) => boolean = (item) => item.checked,
	rank?: (index: number) => string
): number[] {
	const compare = (a: number, b: number) => {
		const bySinking = Number(sinks(items[a])) - Number(sinks(items[b]));
		if (bySinking || !rank || !sinks(items[a])) return bySinking;
		const [x, y] = [rank(a), rank(b)];
		return x < y ? -1 : x > y ? 1 : 0;
	};
	const order = (from: number, to: number): number[] => {
		const siblings: number[] = [];
		for (let i = from; i < to; i = subtreeEnd(items, i)) siblings.push(i);
		return siblings.sort(compare).flatMap((i) => [i, ...order(i + 1, subtreeEnd(items, i))]);
	};
	return order(0, items.length);
}

export const DONE_ORDERS = {
	inline: 'Keep in place',
	original: 'Move to the end, in list order',
	completion: 'Move to the end, in the order of completion'
} as const;

export type DoneOrder = keyof typeof DONE_ORDERS;

export interface Arranged {
	index: number;
	/** Shown only to tell where a subtask belongs; the item itself is in the other part. */
	context: boolean;
}

/**
 * The list as shown on screen. Without grouping everything is in `open`; with it, done items
 * move to `done`, and both parts repeat the parents of their subtasks.
 */
export function arrangeItems<T extends TodoItem>(
	items: readonly T[],
	{ order, group }: { order: DoneOrder; group: boolean },
	isDone: (item: T) => boolean = (item) => item.checked
): { open: Arranged[]; done: Arranged[] } {
	/** The latest completion within the item and its done subtasks. */
	const completed = (index: number) =>
		items
			.slice(index, subtreeEnd(items, index))
			.reduce(
				(latest, item) => (isDone(item) && (item.doneAt ?? '') > latest ? item.doneAt! : latest),
				''
			);
	const rank = order === 'completion' ? completed : undefined;
	const own = (index: number) => ({ index, context: false });

	if (!group) {
		const indexes =
			order === 'inline' ? items.map((_, index) => index) : displayOrder(items, isDone, rank);
		return { open: indexes.map(own), done: [] };
	}

	const parents: number[] = [];
	items.forEach((item, index) => {
		let parent = index - 1;
		while (parent >= 0 && items[parent].depth >= item.depth) parent = parents[parent];
		parents.push(parent);
	});
	const part = (indexes: number[], belongs: (item: T) => boolean): Arranged[] => {
		const shown = new Set<number>();
		items.forEach((item, index) => {
			if (!belongs(item)) return;
			for (let i = index; i >= 0 && !shown.has(i); i = parents[i]) shown.add(i);
		});
		return indexes
			.filter((i) => shown.has(i))
			.map((index) => ({ index, context: !belongs(items[index]) }));
	};
	return {
		open: part(
			items.map((_, index) => index),
			(item) => !isDone(item)
		),
		done: part(
			displayOrder(items, () => true, rank),
			isDone
		)
	};
}
