import { SvelteMap } from 'svelte/reactivity';

export interface OptimisticMutationOptions<TSnapshot, TResult> {
	apply: () => TSnapshot;
	commit: (signal: AbortSignal) => Promise<TResult>;
	reconcile?: (result: TResult) => void;
	rollback: (snapshot: TSnapshot, error: unknown) => void;
	onError?: (message: string, error: unknown) => void;
}

/**
 * Per-key sequenced optimistic runner.
 * Prevents stale out-of-order network responses from clobbering newer toggles
 * and guarantees clean rollback on error.
 */
export class OptimisticQueue {
	#seq = new SvelteMap<string, number>();
	#controllers = new SvelteMap<string, AbortController>();
	pendingKeys = $state<Record<string, boolean>>({});

	async run<TSnapshot, TResult>(
		key: string,
		opts: OptimisticMutationOptions<TSnapshot, TResult>
	): Promise<{ ok: boolean; superseded?: boolean; result?: TResult }> {
		const nextSeq = (this.#seq.get(key) ?? 0) + 1;
		this.#seq.set(key, nextSeq);

		const prevController = this.#controllers.get(key);
		if (prevController) prevController.abort();
		const controller = new AbortController();
		this.#controllers.set(key, controller);

		const snapshot = opts.apply();
		this.pendingKeys[key] = true;

		try {
			const result = await opts.commit(controller.signal);
			if (this.#seq.get(key) !== nextSeq) {
				return { ok: true, superseded: true };
			}
			opts.reconcile?.(result);
			return { ok: true, result };
		} catch (err) {
			if (this.#seq.get(key) !== nextSeq) {
				return { ok: false, superseded: true };
			}
			opts.rollback(snapshot, err);
			const message = err instanceof Error ? err.message : 'Request failed. Reverted change.';
			opts.onError?.(message, err);
			return { ok: false };
		} finally {
			if (this.#seq.get(key) === nextSeq) {
				this.pendingKeys[key] = false;
				this.#controllers.delete(key);
			}
		}
	}
}
