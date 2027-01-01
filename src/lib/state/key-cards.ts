/** The key cards of this device: the one in use and those it replaced. */
import { settings, updateSettings } from './settings.svelte.ts';

/**
 * Makes a card the one that locks backups. The one before stays at hand if it was ever used, as
 * its backups open with nothing else. `used` is for a card that comes from elsewhere.
 */
export function useKeyCard(code: string, used: boolean) {
	const known = settings.keyCards.find((card) => card.code === code);
	const before = settings.keyCards.filter((card) => card !== known && card.used);
	updateSettings({ keyCards: [{ code, used: used || !!known?.used }, ...before] });
}

/** From now on there is a backup that only this card opens. */
export function markKeyCardUsed(code: string) {
	updateSettings({
		keyCards: settings.keyCards.map((card) => (card.code === code ? { code, used: true } : card))
	});
}
