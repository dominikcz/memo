import type { Component } from 'svelte';

export interface MenuItem<T extends string = string> {
	value: T;
	label: string;
	icon: Component<{ size?: number }>;
	/** Set where the items are choices of which one is in force. */
	checked?: boolean;
	/** An action that takes something away. */
	danger?: boolean;
}
