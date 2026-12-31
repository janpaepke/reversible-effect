// Global variables that are declared on `Window`, too, can be typed by a call with `window` as well.
// Needs TypeScript 7: with earlier versions, native calls are circular here, too.
import { addReversibleEventListener } from 'reversible-effect';

function createApi() {
	const removeListener = addReversibleEventListener(window, 'unknown-event', () => void null);
	return { removeListener };
}

declare global {
	var api: ReturnType<typeof createApi>;
	var x: ReturnType<typeof createApi>; // some event targets have a member of this name
	interface Window {
		api: ReturnType<typeof createApi>;
		x: ReturnType<typeof createApi>;
	}
}

globalThis.api = createApi();
globalThis.x = createApi();
