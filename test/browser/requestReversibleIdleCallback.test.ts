import { afterEach, describe, expect, test, vi } from 'vitest';
import { requestReversibleIdleCallback } from '../../src';

afterEach(() => {
	vi.restoreAllMocks();
});

// without a timeout, a busy browser may never run the callbacks
const options = { timeout: 1000 };

/** Resolves once the browser has run every idle callback requested before with the same options. */
const idle = () => new Promise<void>(resolve => requestIdleCallback(() => resolve(), options));

describe('requestReversibleIdleCallback', () => {
	test('triggers', async () => {
		const callback = vi.fn();
		requestReversibleIdleCallback(callback, options);
		expect(callback).not.toHaveBeenCalled();
		await idle();
		expect(callback).toHaveBeenCalledTimes(1);
		expect(callback).toHaveBeenCalledWith(expect.any(IdleDeadline));
	});
	test('passes options', () => {
		const callback = vi.fn();
		const request = vi.spyOn(window, 'requestIdleCallback');
		requestReversibleIdleCallback(callback, options);
		expect(request).toHaveBeenCalledWith(callback, options);
	});
	test('cancels', async () => {
		const callback = vi.fn();
		const cancel = requestReversibleIdleCallback(callback, options);
		cancel();
		await idle();
		expect(callback).not.toHaveBeenCalled();
	});
	test('cancel is idempotent', () => {
		const cancel = requestReversibleIdleCallback(vi.fn());
		cancel();
		cancel(); // second call should not throw
	});
});
