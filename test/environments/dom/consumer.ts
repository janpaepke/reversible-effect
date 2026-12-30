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
