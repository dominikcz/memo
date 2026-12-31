/**
 * A browser may delete the data of a site when the device runs short of space. It is asked not
 * to only once there is something to lose, because some browsers put the question to the user.
 */
import { platform } from '../platform/registry.ts';

let asked = false;

export async function protectData() {
	if (asked) return;
	asked = true;
	try {
		const { protection } = platform();
		if ((await protection.persisted()) === false) await protection.persist();
	} catch (error) {
		// The notes work the same, and the settings show that they are not protected.
		console.warn('Cannot ask to keep the data', error);
	}
}
