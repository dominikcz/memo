/** Cards can be picked for actions on several notes at once. */
export interface Selection {
	active: boolean;
	ids: ReadonlySet<string>;
	start: (id: string) => void;
	toggle: (id: string) => void;
}

export type SelectionAction =
	| 'delete'
	| 'archive'
	| 'unarchive'
	| 'restore'
	| 'label'
	| 'share'
	| 'copy'
	| 'export'
	| 'duplicate';
