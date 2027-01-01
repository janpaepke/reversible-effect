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

type IsIdentical<A, B> = (<T>() => T extends A ? 1 : 2) extends <T>() => T extends B ? 1 : 2 ? true : false;

/**
 * The `this` of a native listener: the class `Target` inherits `addEventListener` from, without the members subclasses add.
 * The method declares it for its listeners. It is only used if it has the very same method. Otherwise, such as for targets
 * with overloads of their own, `this` can depend on the event, so it is the target itself.
 */
type ListenerThis<Target> = Target extends { addEventListener: infer Method }
	? Method extends {
			(type: never, listener: infer TypedListener, ...args: never[]): unknown;
			(...args: never[]): unknown;
		}
		? ThisParameterType<TypedListener> extends { addEventListener: infer DeclaredMethod }
			? IsIdentical<Method, DeclaredMethod> extends true
				? ThisParameterType<TypedListener>
				: Target
			: Target
		: Target
	: Target;

type GlobalMethod = typeof globalThis extends { addEventListener: infer Method } ? Method : unknown;

/**
 * The known target declaring `Method` as its `addEventListener`, or `unknown`. The method can also be combined with the
 * global function, as is the case for `window`. Targets with identical members all match. They are intersected, because
 * with a union, TypeScript before version 7 can take half a minute for a listener passed through a generic helper.
 */
type DeclaringTarget<Method> = UnionToIntersection<
	EventMapMap[0] extends infer Target
		? Target extends { addEventListener: infer TargetMethod }
			? true extends IsIdentical<Method, TargetMethod> | IsIdentical<Method, TargetMethod & GlobalMethod>
				? Target
				: never
			: never
		: never
>;

/**
 * Members to tell `Target` from others, as a union of targets could otherwise pass for one of them. Global scopes only
 * need one member. Comparing all of them would be circular for global variables typed by a call to this function.
 */
type DistinctMembers<Target> = Target extends { isSecureContext: boolean } ? { isSecureContext: boolean } : Target;

/**
 * A native `addEventListener`. The first of its two overloads declares the `Names` of the typed events. TypeScript can
 * infer them, but no method is assignable because of the additional member.
 */
interface NativeMethod<Names> {
	(type: Names, ...args: never[]): unknown;
	(...args: never[]): unknown;
	notAssignable: never;
}

/**
 * Adds an event listener and returns a function to remove it.
 * @param target - object the listener should be attached to
 * @param type - event type
 * @param listener - event handler callback
 * @param options - addEventListener options
 * @returns cleanup function, removes the event listener
 * @see https://developer.mozilla.org/docs/Web/API/EventTarget/addEventListener
 */

// Overload: only for editors, which take the event names they suggest from the first overload while the listener is still
// missing. The next one can't provide them for generic targets. No call matches this overload, as no target does. Its
// additional parameter also keeps editors from showing it for calls that have a listener.
function addReversibleEventListener<Names extends string>(
	target: GenericInterface & { addEventListener: NativeMethod<Names> },
	type: string extends Names ? never : Names,
	listener: Listener,
	options: AddListenerOptions,
	neverMatches: never
): () => void;

// Overload: targets with known events. Others have no valid `K`. Constraining `T` to the known targets instead would be
// circular where the result types a member of the target, such as a class field.
// The condition only holds once `T` is known. Otherwise, this overload would hide the event names editors suggest for
// generic targets in complete calls, which come from the next one.
// Up to TypeScript 6, editors only show the description of the overload they display, so it is repeated here.
/**
 * Adds an event listener and returns a function to remove it.
 * @param target - object the listener should be attached to
 * @param type - event type
 * @param listener - event handler callback
 * @param options - addEventListener options
 * @returns cleanup function, removes the event listener
 * @see https://developer.mozilla.org/docs/Web/API/EventTarget/addEventListener
 */
function addReversibleEventListener<T extends GenericInterface, K extends keyof EventMapOf<T>>(
	target: T & ([T] extends [object] ? unknown : never),
	type: K,
	// oxlint-disable-next-line typescript/no-explicit-any -- as natively, `unknown` is circular for `() => cleanup()`
	listener: (this: ListenerThis<DescribedTarget<T>>, ev: EventMapOf<T>[K]) => any,
	options?: AddListenerOptions
): () => void;

// Overload: targets whose type is only known by its constraint, such as `this` in a class
function addReversibleEventListener<Method, K extends keyof EventMapOf<DeclaringTarget<Method>>>(
	target: GenericInterface & { addEventListener: Method } & DistinctMembers<DeclaringTarget<Method>>,
	type: K,
	// oxlint-disable-next-line typescript/no-explicit-any -- as natively, `unknown` is circular for `() => cleanup()`
	listener: (this: DeclaringTarget<Method>, ev: EventMapOf<DeclaringTarget<Method>>[K]) => any,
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
