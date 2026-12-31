import type { GlobalInstance } from './environment';
import type { EventMapMap } from './eventMaps.generated';

/*
 * Listener and option types follow the environment's own EventTarget (DOM or Node). Environments without one fall
 * back to structural types.
 */
type NativeEventTarget = GlobalInstance<'EventTarget'>;
type HasNativeEventTarget = [NativeEventTarget] extends [never] ? false : true;

type Listener = HasNativeEventTarget extends true
	? NonNullable<Parameters<NativeEventTarget['addEventListener']>[1]>
	: ((event: never) => unknown) | { handleEvent(event: never): unknown };

type AddListenerOptions = HasNativeEventTarget extends true
	? Parameters<NativeEventTarget['addEventListener']>[2]
	: boolean | { capture?: boolean; once?: boolean; passive?: boolean };

type RemoveListenerOptions = HasNativeEventTarget extends true
	? Parameters<NativeEventTarget['removeEventListener']>[2]
	: boolean | { capture?: boolean };

interface GenericInterface {
	addEventListener(type: string, listener: Listener, options?: AddListenerOptions): void;
	removeEventListener(type: string, listener: Listener, options?: RemoveListenerOptions): void;
}

type FirstExistingInstance<Names> = Names extends [infer Name, ...infer Rest]
	? [GlobalInstance<Name & string>] extends [never]
		? FirstExistingInstance<Rest>
		: GlobalInstance<Name & string>
	: unknown;

/** Class describing the global scope. The web worker lib declares all worker scopes, but `globalThis` as a dedicated one. */
type GlobalScope = FirstExistingInstance<
	['Window', 'DedicatedWorkerGlobalScope', 'ServiceWorkerGlobalScope', 'SharedWorkerGlobalScope']
>;

/*
 * Global scopes are recognised by members that other targets lack. Comparing targets with all of `typeof globalThis`
 * would make TypeScript resolve every global variable, which is circular for those typed by a call to this function.
 */
type GlobalTarget = GenericInterface & { globalThis: unknown; isSecureContext: boolean };

/** The first worker scope `T` is assignable to, or else the class describing `globalThis`. */
type ScopeOf<
	T,
	Names = ['ServiceWorkerGlobalScope', 'SharedWorkerGlobalScope', 'DedicatedWorkerGlobalScope'],
> = Names extends [infer Name, ...infer Rest]
	? T extends GlobalInstance<Name & string>
		? GlobalInstance<Name & string>
		: ScopeOf<T, Rest>
	: GlobalScope;

/**
 * The class describing `T` if it is a global scope, such as `globalThis` or `window`, whose own types include all global
 * variables. Native listeners only get the members of the class as `this`. Every other target stays as it is.
 */
type DescribedTarget<T> = T extends GlobalTarget ? ScopeOf<T> : T;

type UnionToIntersection<U> = (U extends unknown ? (union: U) => void : never) extends (intersection: infer I) => void
	? I
	: never;

/*
 * The event maps of every known target `T` is assignable to, merged. Matching supertypes (rather than `T` itself)
 * covers subclasses as well — including ones the list cannot know, such as custom elements — and resolves to the most
 * specific map, since event maps extend their parents'. `T` is wrapped to keep a union target from distributing.
 */
type MatchingEventMaps<T> = EventMapMap extends infer Pair
	? Pair extends [infer Target, infer Map]
		? [T] extends [Target]
			? Map
			: never
		: never
	: never;
export type EventMapOf<T> = UnionToIntersection<MatchingEventMaps<DescribedTarget<T>>>;

/**
 * Adds an event listener and returns a function to remove it.
 * @param target - object the listener should be attached to
 * @param type - event type
 * @param listener - event handler callback
 * @param options - addEventListener options
 * @returns callback to remove event listener
 * @see https://developer.mozilla.org/docs/Web/API/EventTarget/addEventListener
 */

// Overload: targets with known events. Others have no valid `K`. Constraining `T` to the known targets instead would be
// circular where the result types a member of the target, such as a class field.
function addReversibleEventListener<T extends GenericInterface, K extends keyof EventMapOf<T>>(
	target: T,
	type: K,
	listener: (this: DescribedTarget<T>, ev: EventMapOf<T>[K]) => unknown,
	options?: AddListenerOptions
): () => void;

// Overload: generic version
function addReversibleEventListener(
	target: GenericInterface,
	type: string,
	listener: Listener,
	options?: AddListenerOptions
): () => void;

// implementation
function addReversibleEventListener(
	target: GenericInterface,
	type: string,
	listener: Listener,
	options?: AddListenerOptions
): () => void {
	target.addEventListener(type, listener, options);
	const capture = isCapturing(options); // read after adding, because the target may set it
	const remove = target.removeEventListener.bind(target, type, listener);
	// Listeners are matched by their capture flag, so if it changed since adding, the original value is restored.
	// Otherwise `options` itself is passed, because custom targets may compare it by identity.
	return () => remove(isCapturing(options) === capture ? options : { ...(options as object), capture });
}

function isCapturing(options?: AddListenerOptions) {
	return Boolean(typeof options === 'object' ? options?.capture : options);
}

export default addReversibleEventListener;
