// A global variable can be typed by a call to the published functions without becoming circular.
// The `window` case needs TypeScript 7: with earlier versions, the types of these functions are circular there.
import { addReversibleEventListener } from 'reversible-effect';

function createApi() {
	const removeListener = addReversibleEventListener(window, 'unknown-event', () => void null);
	return { removeListener };
}

declare global {
	var api: ReturnType<typeof createApi>;
	interface Window {
		api: ReturnType<typeof createApi>;
	}
}

globalThis.api = createApi();

function createGlobalApi() {
	const removeListener = addReversibleEventListener(globalThis, 'keydown', () => void null);
	return { removeListener };
}

declare global {
	var globalApi: ReturnType<typeof createGlobalApi>;
	interface Window {
		globalApi: ReturnType<typeof createGlobalApi>;
	}
}

globalThis.globalApi = createGlobalApi();
