// Consumes the published declarations inside a dedicated web worker.
import { addReversibleEventListener, setReversibleTimeout } from 'reversible-effect';

// the worker's global scope receives typed messages
addReversibleEventListener(self, 'message', event => {
	const data: unknown = event.data;
	void data;
});

addReversibleEventListener(globalThis, 'message', event => {
	const data: unknown = event.data;
	void data;
	// @ts-expect-error only a service worker's message can be extended
	void event.waitUntil;
});

addReversibleEventListener(globalThis, 'message', function (this: DedicatedWorkerGlobalScope, event) {
	this.postMessage(event.data);
});

addReversibleEventListener(globalThis, 'message', function (event) {
	this.postMessage(event.data);
});

export const cancelTimeout: () => void = setReversibleTimeout(() => void null, 10);
