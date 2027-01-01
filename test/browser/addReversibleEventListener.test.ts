import { describe, test, expect, afterEach, vi } from 'vitest';
import { addReversibleEventListener } from '../../src';

afterEach(() => {
	vi.resetModules();
});

describe('addReversibleEventListener', () => {
	test('triggers', () => {
		const callback = vi.fn();
		const event = new MouseEvent('click');
		const options = { passive: true };
		vi.spyOn(window, 'addEventListener');
		expect(addEventListener).not.toHaveBeenCalled();
		addReversibleEventListener(window, 'click', callback, options);
		expect(addEventListener).toHaveBeenCalledTimes(1);
		expect(addEventListener).toHaveBeenCalledWith('click', callback, options);
		expect(callback).not.toHaveBeenCalled();
		window.dispatchEvent(event);
		expect(callback).toHaveBeenCalledTimes(1);
		expect(callback).toHaveBeenCalledWith(event);
		window.dispatchEvent(event);
		expect(callback).toHaveBeenCalledTimes(2);
	});
	test('cancels', () => {
		const callback = vi.fn();
		const event = new MouseEvent('click');
		vi.spyOn(window, 'removeEventListener');
		expect(removeEventListener).not.toHaveBeenCalled();
		const cancel = addReversibleEventListener(window, 'click', callback);
		expect(removeEventListener).not.toHaveBeenCalled();
		cancel();
		cancel(); // subsequent call should have no effect
		window.dispatchEvent(event);
		expect(callback).not.toHaveBeenCalled();
	});
	// a listener is only removed when the capture flag matches
	test.each([true, { capture: true }])('cancels a capturing listener added with %o', options => {
		const callback = vi.fn();
		const cancel = addReversibleEventListener(window, 'click', callback, options);
		cancel();
		window.dispatchEvent(new MouseEvent('click'));
		expect(callback).not.toHaveBeenCalled();
	});
	test.each([
		{ added: { capture: true }, mutated: { capture: false } },
		{ added: { capture: false }, mutated: { capture: true } },
		{ added: {}, mutated: { capture: true } },
	])('cancels when options changed from $added to $mutated', ({ added, mutated }) => {
		const callback = vi.fn();
		const options = { ...added };
		const cancel = addReversibleEventListener(window, 'click', callback, options);
		Object.assign(options, mutated);
		cancel();
		window.dispatchEvent(new MouseEvent('click'));
		expect(callback).not.toHaveBeenCalled();
	});
	test('tolerates null as options', () => {
		const callback = vi.fn();
		// not allowed by the types, but by browsers
		const cancel = addReversibleEventListener(window, 'click', callback, null as never);
		cancel();
		window.dispatchEvent(new MouseEvent('click'));
		expect(callback).not.toHaveBeenCalled();
	});
	describe('with a custom target', () => {
		const createTarget = () => ({ addEventListener: vi.fn(), removeEventListener: vi.fn() });

		test('passes the same options object to both methods', () => {
			const target = createTarget();
			const listener = vi.fn();
			const options = { capture: true, namespace: 'custom' };
			const cancel = addReversibleEventListener(target, 'custom', listener, options);
			expect(target.addEventListener).toHaveBeenCalledExactlyOnceWith('custom', listener, options);
			expect(target.addEventListener.mock.lastCall?.[2]).toBe(options);
			expect(target.removeEventListener).not.toHaveBeenCalled();
			cancel();
			expect(target.removeEventListener).toHaveBeenCalledExactlyOnceWith('custom', listener, options);
			// the identity covers inherited options, too
			expect(target.removeEventListener.mock.lastCall?.[2]).toBe(options);
			expect(target.removeEventListener.mock.contexts).toEqual([target]);
		});
		test('passes the same options object when the target sets the capture flag itself', () => {
			const target = createTarget();
			const options: { capture?: boolean } = {};
			target.addEventListener.mockImplementation(() => {
				options.capture = true;
			});
			addReversibleEventListener(target, 'custom', vi.fn(), options)();
			expect(target.removeEventListener.mock.lastCall?.[2]).toBe(options);
		});
		test('passes the same options object when an unset capture flag became false', () => {
			const target = createTarget();
			const options: { capture?: boolean } = {};
			const cancel = addReversibleEventListener(target, 'custom', vi.fn(), options);
			options.capture = false;
			cancel();
			expect(target.removeEventListener.mock.lastCall?.[2]).toBe(options);
		});
		test('keeps the other options when the capture flag changed', () => {
			const target = createTarget();
			const listener = vi.fn();
			const options = { capture: true, namespace: 'custom' };
			const cancel = addReversibleEventListener(target, 'custom', listener, options);
			options.capture = false;
			cancel();
			expect(target.removeEventListener).toHaveBeenCalledExactlyOnceWith('custom', listener, {
				capture: true,
				namespace: 'custom',
			});
		});
	});
	test('accepts a listener object', () => {
		const listener = { handleEvent: vi.fn() };
		const cancel = addReversibleEventListener(window, 'click', listener);
		window.dispatchEvent(new MouseEvent('click'));
		expect(listener.handleEvent).toHaveBeenCalledTimes(1);
		cancel();
		window.dispatchEvent(new MouseEvent('click'));
		expect(listener.handleEvent).toHaveBeenCalledTimes(1);
	});
	test('predictably overlaps', () => {
		const callback = vi.fn();
		const event = new MouseEvent('click');
		const options = { passive: true };
		const cancel1 = addReversibleEventListener(window, 'click', callback, options);
		cancel1();
		window.dispatchEvent(event);
		expect(callback).not.toHaveBeenCalled();
		addReversibleEventListener(window, 'click', callback, options); // same params as cancel1
		cancel1(); // will also cancel second addition, even though it has its own cleanup function
		window.dispatchEvent(event);
		expect(callback).not.toHaveBeenCalled();
		addReversibleEventListener(window, 'click', callback, options); // add more
		addReversibleEventListener(window, 'click', callback, options); // add more
		window.dispatchEvent(event);
		expect(callback).toHaveBeenCalledTimes(1); // if the same reference is added multiple times it has no additional effect (-> https://developer.mozilla.org/en-US/docs/Web/API/EventTarget/addEventListener)
		// let's add more listeners, which are referentially different
		addReversibleEventListener(window, 'click', () => callback(), options);
		addReversibleEventListener(window, 'click', callback.bind(null), options);
		window.dispatchEvent(event);
		expect(callback).toHaveBeenCalledTimes(4); // the above two should fire as well now. (plus the original one makes 3 more calls)
	});
});
