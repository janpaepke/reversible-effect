// Global variables and members can be typed by a call to the published functions without becoming circular.
import { addReversibleEventListener } from 'reversible-effect';

function setup() {
	return addReversibleEventListener(window, 'keydown', () => void null);
}

function setupGlobal() {
	return addReversibleEventListener(globalThis, 'keydown', () => void null);
}

// a mapped type makes TypeScript resolve all global variables if it is compared with all of `typeof globalThis`
declare const customWindow: Omit<typeof window, 'name'> & { name: 'custom' };
function setupCustomWindow() {
	return addReversibleEventListener(customWindow, 'keydown', () => void null);
}

function setupWindow() {
	return addReversibleEventListener(window, 'keydown', () => void null);
}

function createGlobalApi() {
	const removeListener = addReversibleEventListener(globalThis, 'keydown', () => void null);
	return { removeListener };
}

export class CustomTarget extends EventTarget {
	removeListener = addReversibleEventListener(this, 'custom', () => void null);
}

declare global {
	interface Window {
		cleanupWindow: ReturnType<typeof setupWindow> | undefined;
		globalApi: ReturnType<typeof createGlobalApi>;
	}
	var globalApi: ReturnType<typeof createGlobalApi>;
	var cleanup: ReturnType<typeof setup> | undefined;
	var cleanupGlobal: ReturnType<typeof setupGlobal> | undefined;
	var cleanupCustomWindow: ReturnType<typeof setupCustomWindow> | undefined;
}

window.cleanupWindow = setupWindow();
globalThis.globalApi = createGlobalApi();
globalThis.cleanup = setup();
globalThis.cleanupGlobal = setupGlobal();
globalThis.cleanupCustomWindow = setupCustomWindow();
