import { describe, expect, test, vi } from 'vitest';
import { requestReversibleAnimationFrame } from '../../src';

/** Resolves once the browser has run every animation frame callback requested before. */
const nextFrame = () => new Promise<void>(resolve => requestAnimationFrame(() => resolve()));

describe('requestReversibleAnimationFrame', () => {
	test('triggers', async () => {
		const callback = vi.fn();
		requestReversibleAnimationFrame(callback);
		expect(callback).not.toHaveBeenCalled();
		await nextFrame();
		await nextFrame(); // runs only once
		expect(callback).toHaveBeenCalledExactlyOnceWith(expect.any(Number));
	});
	test('cancels', async () => {
		const callback = vi.fn();
		const cancel = requestReversibleAnimationFrame(callback);
		cancel();
		await nextFrame();
		expect(callback).not.toHaveBeenCalled();
	});
	test('cancel is idempotent', () => {
		const cancel = requestReversibleAnimationFrame(vi.fn());
		cancel();
		cancel(); // second call should not throw
	});
});
