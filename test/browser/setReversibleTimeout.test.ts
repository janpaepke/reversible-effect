import { describe, test, expect, beforeAll, afterAll, afterEach, vi } from 'vitest';
import { setReversibleTimeout } from '../../src';

describe('setReversibleTimeout', () => {
	beforeAll(() => {
		vi.useFakeTimers();
	});
	afterAll(() => {
		vi.useRealTimers();
	});
	afterEach(() => {
		vi.resetAllMocks();
	});

	test('triggers', () => {
		const callback = vi.fn();
		vi.spyOn(globalThis, 'setTimeout');
		setReversibleTimeout(callback, 1000);
		expect(setTimeout).toHaveBeenCalledTimes(1);
		expect(setTimeout).toHaveBeenLastCalledWith(callback, 1000);
		expect(callback).not.toHaveBeenCalled();
		vi.runAllTimers();
		expect(callback).toHaveBeenCalled();
		// shouldn't trigger again...
		vi.runAllTimers();
		vi.runAllTimers();
		vi.runAllTimers();
		expect(callback).toHaveBeenCalledTimes(1);
	});
	test('cancels', () => {
		const callback = vi.fn();
		vi.spyOn(globalThis, 'clearTimeout');
		const cancel = setReversibleTimeout(callback, 1000);
		expect(callback).not.toHaveBeenCalled();
		expect(clearTimeout).not.toHaveBeenCalled();
		cancel();
		expect(clearTimeout).toHaveBeenCalledTimes(1);
		vi.runAllTimers();
		expect(callback).not.toHaveBeenCalled();
	});
	test('passes extra arguments on to the callback', () => {
		const callback = vi.fn();
		vi.spyOn(globalThis, 'setTimeout');
		setReversibleTimeout(callback, 1000, 'an argument', 2);
		expect(setTimeout).toHaveBeenLastCalledWith(callback, 1000, 'an argument', 2);
		vi.runAllTimers();
		expect(callback).toHaveBeenCalledWith('an argument', 2);
	});
	test('cancel is idempotent', () => {
		const cancel = setReversibleTimeout(vi.fn(), 1000);
		cancel();
		cancel(); // second call should not throw
	});
});

// fake timers accept calls that browsers reject
test('setReversibleTimeout works with native timers', async () => {
	const cancelled = vi.fn();
	setReversibleTimeout(cancelled, 0)();
	await new Promise<void>(resolve => {
		setReversibleTimeout(resolve, 0);
	});
	expect(cancelled).not.toHaveBeenCalled();
});
