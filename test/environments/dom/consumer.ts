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

// `this` is typed as it is natively, which excludes global variables
addReversibleEventListener(window, 'resize', function () {
	void this.innerWidth;
	// @ts-expect-error `CustomEvent` is a global variable, not a member of `Window`
	void this.CustomEvent;
});

// a listener can remove itself natively
addReversibleEventListener(window, 'keydown', function onKeydown(event) {
	window.removeEventListener('keydown', onKeydown);
	void event.key;
});
addReversibleEventListener(globalThis, 'keydown', function onKeydown(event) {
	globalThis.removeEventListener('keydown', onKeydown);
	void event.key;
});

// custom window types behave like `window`
declare const customWindow: Omit<typeof window, 'name'> & { name: 'custom' };
addReversibleEventListener(customWindow, 'keydown', function onKeydown(event) {
	customWindow.removeEventListener('keydown', onKeydown);
	void [this.innerWidth, event.key];
});

interface EmulatedWindow extends Omit<Window, 'self' | 'window'> {
	globalThis: EmulatedWindow;
	self: EmulatedWindow;
	window: EmulatedWindow;
}
declare const emulatedWindow: EmulatedWindow;
addReversibleEventListener(emulatedWindow, 'keydown', function (event) {
	void [this.innerWidth, event.key];
});

// interfaces extending `Window` can type their listeners themselves
interface AppWindow extends Window {
	app: string;
	addEventListener<K extends keyof WindowEventMap>(
		type: K,
		listener: (this: AppWindow, event: WindowEventMap[K]) => unknown,
		options?: boolean | AddEventListenerOptions
	): void;
	addEventListener(
		type: string,
		listener: EventListenerOrEventListenerObject,
		options?: boolean | AddEventListenerOptions
	): void;
}
declare const appWindow: AppWindow;
addReversibleEventListener(appWindow, 'keydown', function (event) {
	void [this.app, event.key];
});

// a reference to the global scope does not turn other targets into one
declare const socket: WebSocket & { globalThis: typeof globalThis };
addReversibleEventListener(socket, 'close', function (event) {
	void [this.url, event.code];
});
declare const eventBus: EventTarget & { globalThis: typeof globalThis };
addReversibleEventListener(eventBus, 'storage', event => void (event as CustomEvent<number>).detail);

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

// events are also typed where the target's type depends on a type parameter, such as `this` in a class
export class ClickCounter extends HTMLElement {
	clicks = 0;
	stopCounting = addReversibleEventListener(this, 'click', () => void this.clicks++);
	stopAfterFirst = addReversibleEventListener(this, 'click', () => this.stopAfterFirst());

	connectedCallback() {
		addReversibleEventListener(this, 'click', this.onClick);
		addReversibleEventListener(this, 'click', event => void event.button);
		addReversibleEventListener(this, 'counted', (event: Event) => void event.type);
		// @ts-expect-error a click listener receives a MouseEvent
		addReversibleEventListener(this, 'click', (event: KeyboardEvent) => void event);
	}

	onClick(event: MouseEvent) {
		void event;
	}
}

declare const clickCounter: ClickCounter;
addReversibleEventListener(clickCounter, 'click', function onClick(event) {
	clickCounter.removeEventListener('click', onClick);
	void event.button;
});

// elements can declare events of their own before or after the native ones
interface Tab extends HTMLElement {
	label: string;
	addEventListener(type: 'selected', listener: (this: HTMLElement, event: CustomEvent<number>) => unknown): void;
	addEventListener<K extends keyof HTMLElementEventMap>(
		type: K,
		listener: (this: Tab, event: HTMLElementEventMap[K]) => unknown,
		options?: boolean | AddEventListenerOptions
	): void;
}
declare const tab: Tab;
addReversibleEventListener(tab, 'click', function (event) {
	void [this.label, event.button];
});

interface Player extends HTMLElement {
	volume: number;
	addEventListener<K extends keyof HTMLElementEventMap>(
		type: K,
		listener: (this: Player, event: HTMLElementEventMap[K]) => unknown,
		options?: boolean | AddEventListenerOptions
	): void;
	addEventListener(type: 'started', listener: (this: HTMLElement, event: CustomEvent<number>) => unknown): void;
	addEventListener(type: 'stopped', listener: (this: HTMLElement, event: CustomEvent<number>) => unknown): void;
	addEventListener(
		type: string,
		listener: EventListenerOrEventListenerObject,
		options?: boolean | AddEventListenerOptions
	): void;
}
declare const player: Player;
addReversibleEventListener(player, 'click', function (event) {
	void [this.volume, event.button];
});

export function trackKeys<T extends HTMLElement>(element: T) {
	return addReversibleEventListener(element, 'keydown', function onKeydown(event) {
		element.removeEventListener('keydown', onKeydown);
		void [this.innerText, event.key];
	});
}

export function trackWindowKeys<T extends typeof window>(target: T) {
	return addReversibleEventListener(target, 'keydown', event => void event.key);
}

// the event type can depend on a type parameter as well
export function track<K extends keyof HTMLElementEventMap>(
	element: HTMLButtonElement,
	type: K,
	listener: (event: HTMLElementEventMap[K]) => void
) {
	return addReversibleEventListener(element, type, listener);
}

export function trackCustomEvents<T extends EventTarget>(target: T) {
	return addReversibleEventListener(target, 'keydown', event => {
		// @ts-expect-error an event target in general has no known events
		void event.key;
	});
}

// a union of targets does not pass for one of its members
declare const elementOrWindow: HTMLElement | Window;
addReversibleEventListener(elementOrWindow, 'keydown', event => {
	// @ts-expect-error natively, only the events of single targets are known
	void event.key;
});
declare const socketOrSource: WebSocket | EventSource;
addReversibleEventListener(socketOrSource, 'close', event => {
	// @ts-expect-error an event source has no such event
	void event.code;
});

// a listener can call the cleanup it belongs to
export const stopListening = addReversibleEventListener(document, 'click', () => stopListening());

// errors are reported for the wrong argument, not for the whole call
addReversibleEventListener(
	window,
	'keydown',
	// @ts-expect-error a keydown listener receives a KeyboardEvent
	(event: MouseEvent) => void event
);
addReversibleEventListener(
	globalThis,
	'keydown',
	// @ts-expect-error a keydown listener receives a KeyboardEvent
	(event: MouseEvent) => void event
);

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
