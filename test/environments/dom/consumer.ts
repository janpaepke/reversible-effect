// Consumes the published declarations in a browser environment, including an augmented event map.
import {
	addReversibleEventListener,
	requestReversibleAnimationFrame,
	requestReversibleIdleCallback,
	setReversibleInterval,
	setReversibleTimeout,
} from 'reversible-effect';

declare global {
	interface WindowEventMap {
		'custom:event': CustomEvent<number>;
	}
}

// augmented events keep their type
addReversibleEventListener(window, 'custom:event', event => {
	const detail: number = event.detail;
	void detail;
});

// known events keep their precise type
addReversibleEventListener(document, 'keydown', event => {
	const key: string = event.key;
	void key;
});

// events of the global scope keep their type, too
addReversibleEventListener(globalThis, 'keydown', event => {
	const key: string = event.key;
	void key;
});
addReversibleEventListener(globalThis, 'custom:event', event => {
	const detail: number = event.detail;
	void detail;
});

addReversibleEventListener(globalThis, 'resize', function (this: Window, event) {
	const view: Window | null = event.view;
	void [this.innerWidth, view];
});

// `window` is typed as the global scope as well, so its listeners can access globals through `this`
addReversibleEventListener(window, 'resize', function () {
	void [this.innerWidth, this.CustomEvent];
});

// a listener can remove itself natively
addReversibleEventListener(globalThis, 'keydown', function onKeydown(event) {
	globalThis.removeEventListener('keydown', onKeydown);
	void event.key;
});

// a union with the global scope keeps the events, too
const windowOrGlobal = globalThis as Window | typeof globalThis;
addReversibleEventListener(windowOrGlobal, 'keydown', event => void event.key);

// listeners passed through a generic helper get the event, too
const passThrough = <F extends (...args: never[]) => unknown>(listener: F): F => listener;
addReversibleEventListener(
	globalThis,
	'keydown',
	passThrough(event => void event.key),
	{ once: true }
);
addReversibleEventListener(
	document,
	'keydown',
	passThrough(event => void event.key),
	{ once: true }
);

// @ts-expect-error a plain event target does not receive the global scope's events
addReversibleEventListener(new EventTarget(), 'keydown', event => void event.key);

// @ts-expect-error a reference to the global scope does not make an object an event target
addReversibleEventListener({ globalThis }, 'keydown', () => void null);

// subclasses get their parent's events, including custom elements the package cannot know
class CustomElement extends HTMLElement {
	custom = true;
}
addReversibleEventListener(new CustomElement(), 'focus', event => {
	const related: EventTarget | null = event.relatedTarget;
	void related;
});

// unknown events fall back to a generic event
addReversibleEventListener(document.body, 'unknown-event', event => {
	const generic: Event = event;
	void generic;
	// @ts-expect-error a generic event has no key
	void event.key;
});

// @ts-expect-error a keydown listener receives a KeyboardEvent, not a MouseEvent
addReversibleEventListener(document, 'keydown', (event: MouseEvent) => void event);

export const cancelFrame: () => void = requestReversibleAnimationFrame(time => {
	const timestamp: number = time;
	void timestamp;
});

export const cancelIdle: () => void = requestReversibleIdleCallback(
	deadline => {
		const remaining: number = deadline.timeRemaining();
		void remaining;
	},
	{ timeout: 1000 }
);

export const cancelTimeout: () => void = setReversibleTimeout((value: string) => void value, 10, 'passed on');
export const cancelInterval: () => void = setReversibleInterval((value: string) => void value, 10, 'passed on');
