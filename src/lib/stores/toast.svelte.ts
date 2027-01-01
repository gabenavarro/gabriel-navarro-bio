export type ToastTone = 'info' | 'success' | 'error';

export interface ToastItem {
	id: string;
	tone: ToastTone;
	message: string;
	actionLabel?: string;
	onAction?: () => void;
	durationMs: number;
}

class ToastStore {
	items = $state<ToastItem[]>([]);
	#timers = new Map<string, ReturnType<typeof setTimeout>>();

	show(opts: {
		tone?: ToastTone;
		message: string;
		actionLabel?: string;
		onAction?: () => void;
		durationMs?: number;
	}): string {
		const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
		const item: ToastItem = {
			id,
			tone: opts.tone ?? 'info',
			message: opts.message,
			actionLabel: opts.actionLabel,
			onAction: opts.onAction,
			durationMs: opts.durationMs ?? (opts.tone === 'error' ? 6000 : 4200)
		};
		// Cap at 3 visible minimalist toasts.
		const next = [...this.items, item];
		if (next.length > 3) {
			const dropped = next.shift();
			if (dropped) this.#clearTimer(dropped.id);
		}
		this.items = next;
		this.resume(id);
		return id;
	}

	info(
		message: string,
		extra?: { actionLabel?: string; onAction?: () => void; durationMs?: number }
	) {
		return this.show({ tone: 'info', message, ...extra });
	}

	success(
		message: string,
		extra?: { actionLabel?: string; onAction?: () => void; durationMs?: number }
	) {
		return this.show({ tone: 'success', message, ...extra });
	}

	error(
		message: string,
		extra?: { actionLabel?: string; onAction?: () => void; durationMs?: number }
	) {
		return this.show({ tone: 'error', message, ...extra });
	}

	pause(id: string) {
		this.#clearTimer(id);
	}

	resume(id: string) {
		const found = this.items.find((t) => t.id === id);
		if (!found || found.durationMs <= 0) return;
		this.#clearTimer(id);
		const timer = setTimeout(() => {
			this.dismiss(id);
		}, found.durationMs);
		this.#timers.set(id, timer);
	}

	dismiss(id: string) {
		this.#clearTimer(id);
		this.items = this.items.filter((t) => t.id !== id);
	}

	#clearTimer(id: string) {
		const existing = this.#timers.get(id);
		if (existing !== undefined) {
			clearTimeout(existing);
			this.#timers.delete(id);
		}
	}
}

export const toastStore = new ToastStore();
