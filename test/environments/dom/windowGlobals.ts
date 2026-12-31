// Global variables that are declared on `Window`, too, can be typed by a call as well.
// Needs TypeScript 7, as the types can be circular with earlier versions. Some names (e.g. `x`) are circular even then.
import { addReversibleEventListener } from 'reversible-effect';

function createApi() {
	const removeListener = addReversibleEventListener(window, 'unknown-event', () => void null);
	return { removeListener };
}

function createGlobalApi() {
	const removeListener = addReversibleEventListener(globalThis, 'keydown', () => void null);
	return { removeListener };
}

declare global {
	var api: ReturnType<typeof createApi>;
	var globalApi: ReturnType<typeof createGlobalApi>;
	interface Window {
		api: ReturnType<typeof createApi>;
		globalApi: ReturnType<typeof createGlobalApi>;
	}
}

globalThis.api = createApi();
globalThis.globalApi = createGlobalApi();
