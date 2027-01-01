import { afterEach, describe, expect, it, vi } from 'vitest';
import { OptimisticQueue } from '#lib/utils/optimistic.svelte.js';
import { clampVisibleCount, parseShowParam } from '#lib/utils/pagination.js';
import { createDebounce } from '#lib/utils/timing.js';

describe('UI pattern pure helpers', () => {
	afterEach(() => {
		vi.useRealTimers();
	});

	it('debounces, cancels, flushes, and tracks pending state', () => {
		vi.useFakeTimers();
		const spy = vi.fn();
		const fn = createDebounce(spy, 200);

		fn('a');
		fn('ab');
		expect(fn.pending).toBe(true);
		expect(spy).not.toHaveBeenCalled();

		vi.advanceTimersByTime(199);
		expect(spy).not.toHaveBeenCalled();

		vi.advanceTimersByTime(1);
		expect(fn.pending).toBe(false);
		expect(spy).toHaveBeenCalledTimes(1);
		expect(spy).toHaveBeenCalledWith('ab');

		fn('cancel-me');
		fn.cancel();
		vi.advanceTimersByTime(300);
		expect(fn.pending).toBe(false);
		expect(spy).toHaveBeenCalledTimes(1);

		fn('flush-me');
		fn.flush();
		expect(fn.pending).toBe(false);
		expect(spy).toHaveBeenCalledTimes(2);
		expect(spy).toHaveBeenLastCalledWith('flush-me');
	});

	it('clamps visible batch counts and parses ?show= cleanly', () => {
		expect(clampVisibleCount(1, 27, 12)).toBe(12);
		expect(clampVisibleCount(13, 27, 12)).toBe(24);
		expect(clampVisibleCount(100, 27, 12)).toBe(27);
		expect(clampVisibleCount(12, 0, 12)).toBe(0);

		expect(parseShowParam(null, 12)).toBe(12);
		expect(parseShowParam('bad', 12)).toBe(12);
		expect(parseShowParam('24', 12)).toBe(24);
		expect(parseShowParam('9999', 12)).toBe(500);
	});

	it('sequences OptimisticQueue mutations, ignores stale responses, and rolls back on failure', async () => {
		const queue = new OptimisticQueue();
		let state = 0;

		let resolveFirst!: (v: number) => void;
		const firstPromise = queue.run('like:1', {
			apply: () => {
				const snap = state;
				state = 1;
				return snap;
			},
			commit: () =>
				new Promise<number>((resolve) => {
					resolveFirst = resolve;
				}),
			reconcile: (v) => {
				state = v;
			},
			rollback: (snap) => {
				state = snap;
			}
		});

		const secondPromise = queue.run('like:1', {
			apply: () => {
				const snap = state;
				state = 2;
				return snap;
			},
			commit: () => Promise.resolve(99),
			reconcile: (v) => {
				state = v;
			},
			rollback: (snap) => {
				state = snap;
			}
		});

		resolveFirst(11);
		const [res1, res2] = await Promise.all([firstPromise, secondPromise]);
		expect(res1.superseded).toBe(true);
		expect(res2.ok).toBe(true);
		expect(state).toBe(99);

		const onError = vi.fn();
		const failed = await queue.run('like:1', {
			apply: () => {
				const snap = state;
				state = 123;
				return snap;
			},
			commit: () => Promise.reject(new Error('boom')),
			rollback: (snap) => {
				state = snap;
			},
			onError
		});
		expect(failed.ok).toBe(false);
		expect(state).toBe(99);
		expect(onError).toHaveBeenCalledWith('boom', expect.any(Error));
	});
});
