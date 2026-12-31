// Global variables can be typed by a call to the published functions without becoming circular.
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

declare global {
	var cleanup: ReturnType<typeof setup> | undefined;
	var cleanupGlobal: ReturnType<typeof setupGlobal> | undefined;
	var cleanupCustomWindow: ReturnType<typeof setupCustomWindow> | undefined;
}

globalThis.cleanup = setup();
globalThis.cleanupGlobal = setupGlobal();
globalThis.cleanupCustomWindow = setupCustomWindow();
