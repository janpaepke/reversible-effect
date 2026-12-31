// Global variables can be typed by a call to the published functions without becoming circular.
import { addReversibleEventListener } from 'reversible-effect';

function setup() {
	return addReversibleEventListener(window, 'keydown', () => void null);
}

function setupGlobal() {
	return addReversibleEventListener(globalThis, 'keydown', () => void null);
}

declare global {
	var cleanup: ReturnType<typeof setup> | undefined;
	var cleanupGlobal: ReturnType<typeof setupGlobal> | undefined;
}

globalThis.cleanup = setup();
globalThis.cleanupGlobal = setupGlobal();
