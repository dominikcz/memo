import Archive from '@lucide/svelte/icons/archive';
import Bell from '@lucide/svelte/icons/bell';
import Notebook from '@lucide/svelte/icons/notebook';
import Star from '@lucide/svelte/icons/star';
import Trash2 from '@lucide/svelte/icons/trash-2';
import type { NoteView } from '../domain/list.ts';

export const VIEW_ICONS = {
	notes: Notebook,
	important: Star,
	reminders: Bell,
	archived: Archive,
	deleted: Trash2
} satisfies Record<NoteView, unknown>;
