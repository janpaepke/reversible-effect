import { afterEach, describe, expect, test, vi } from 'vitest';
import { requestReversibleIdleCallback } from '../src';

afterEach(() => {
	vi.restoreAllMocks();
});

/** Resolves once the browser has run every idle callback requested before. */
const idle = () => new Promise<void>(resolve => requestIdleCallback(() => resolve()));

describe('requestReversibleIdleCallback', () => {
	test('triggers', async () => {
		const callback = vi.fn();
		requestReversibleIdleCallback(callback);
		expect(callback).not.toHaveBeenCalled();
		await idle();
		expect(callback).toHaveBeenCalledTimes(1);
		expect(callback).toHaveBeenCalledWith(expect.any(IdleDeadline));
	});
	test('passes options', () => {
		const callback = vi.fn();
		const request = vi.spyOn(window, 'requestIdleCallback');
		requestReversibleIdleCallback(callback, { timeout: 1000 });
		expect(request).toHaveBeenCalledWith(callback, { timeout: 1000 });
	});
	test('cancels', async () => {
		const callback = vi.fn();
		const cancel = requestReversibleIdleCallback(callback);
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
