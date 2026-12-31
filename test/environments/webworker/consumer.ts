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

// a listener can remove itself natively
addReversibleEventListener(self, 'error', function onError(event) {
	self.removeEventListener('error', onError);
	void event.message;
});

// other worker scopes keep their own events and members
declare const serviceWorker: ServiceWorkerGlobalScope & typeof globalThis;
addReversibleEventListener(serviceWorker, 'fetch', function onFetch(event) {
	serviceWorker.removeEventListener('fetch', onFetch);
	void [this.clients, event.request];
	// @ts-expect-error only a dedicated worker can post messages to its creator
	void this.postMessage;
});

declare const sharedWorker: SharedWorkerGlobalScope & typeof globalThis;
addReversibleEventListener(sharedWorker, 'connect', function onConnect(event) {
	sharedWorker.removeEventListener('connect', onConnect);
	void [this.onconnect, event.ports];
	// @ts-expect-error only a dedicated worker can post messages to its creator
	void this.postMessage;
});

// so does the scope all workers have in common
declare const anyWorker: WorkerGlobalScope;
addReversibleEventListener(anyWorker, 'error', function onError(event) {
	anyWorker.removeEventListener('error', onError);
	void [this.location, event.message];
});

// events are also typed where the target's type depends on a type parameter
export function trackMessages<T extends DedicatedWorkerGlobalScope>(scope: T) {
	return addReversibleEventListener(scope, 'message', function (event) {
		this.postMessage(event.data);
	});
}

export const cancelTimeout: () => void = setReversibleTimeout(() => void null, 10);
