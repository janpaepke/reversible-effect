import { describe, test, expect, beforeAll, afterAll, afterEach, vi } from 'vitest';
import { setReversibleInterval } from '../../src';

describe('setReversibleInterval', () => {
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
		vi.spyOn(globalThis, 'setInterval');
		setReversibleInterval(callback, 1000);
		expect(setInterval).toHaveBeenCalledTimes(1);
		expect(setInterval).toHaveBeenLastCalledWith(callback, 1000);
		expect(callback).not.toHaveBeenCalled();
		vi.runOnlyPendingTimers();
		expect(callback).toHaveBeenCalled();
		vi.runOnlyPendingTimers();
		vi.runOnlyPendingTimers();
		vi.runOnlyPendingTimers();
		expect(callback).toHaveBeenCalledTimes(4);
	});
	test('cancels', () => {
		const callback = vi.fn();
		vi.spyOn(globalThis, 'clearInterval');
		const cancel = setReversibleInterval(callback, 1000);
		expect(callback).not.toHaveBeenCalled();
		expect(clearInterval).not.toHaveBeenCalled();
		cancel();
		expect(clearInterval).toHaveBeenCalledTimes(1);
		vi.runOnlyPendingTimers();
		expect(callback).not.toHaveBeenCalled();
	});
	test('passes extra arguments on to the callback', () => {
		const callback = vi.fn();
		vi.spyOn(globalThis, 'setInterval');
		setReversibleInterval(callback, 1000, 'an argument', 2);
		expect(setInterval).toHaveBeenLastCalledWith(callback, 1000, 'an argument', 2);
		vi.runOnlyPendingTimers();
		expect(callback).toHaveBeenCalledWith('an argument', 2);
	});
	test('cancel is idempotent', () => {
		const cancel = setReversibleInterval(vi.fn(), 1000);
		cancel();
		cancel(); // second call should not throw
	});
});

// fake timers accept calls that browsers reject
test('setReversibleInterval works with native timers', async () => {
	const cancelled = vi.fn();
	setReversibleInterval(cancelled, 0)();
	await new Promise<void>(resolve => {
		const cancel = setReversibleInterval(() => {
			cancel();
			resolve();
		}, 0);
	});
	expect(cancelled).not.toHaveBeenCalled();
});
