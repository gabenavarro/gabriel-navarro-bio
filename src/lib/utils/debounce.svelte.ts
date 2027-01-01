export class DebouncedState<T> {
	current = $state<T>() as T;
	isPending = $state(false);
	#timer: ReturnType<typeof setTimeout> | undefined;
	#delayMs: number;

	constructor(initial: T, delayMs = 220) {
		this.current = initial;
		this.#delayMs = delayMs;
	}

	sync(next: T, immediate = false): () => void {
		if (this.#timer !== undefined) {
			clearTimeout(this.#timer);
			this.#timer = undefined;
		}
		if (immediate || Object.is(next, this.current)) {
			this.current = next;
			this.isPending = false;
			return () => {};
		}
		this.isPending = true;
		this.#timer = setTimeout(() => {
			this.#timer = undefined;
			this.current = next;
			this.isPending = false;
		}, this.#delayMs);
		return () => {
			if (this.#timer !== undefined) {
				clearTimeout(this.#timer);
				this.#timer = undefined;
			}
			this.isPending = false;
		};
	}

	setImmediate(next: T): void {
		if (this.#timer !== undefined) {
			clearTimeout(this.#timer);
			this.#timer = undefined;
		}
		this.current = next;
		this.isPending = false;
	}
}

export function useDebounced<T>(
	getValue: () => T,
	delayMs = 220,
	shouldFlushImmediately: (val: T) => boolean = (val) => val === ''
): {
	readonly value: T;
	readonly isPending: boolean;
	flush: () => void;
} {
	const store = new DebouncedState<T>(getValue(), delayMs);

	$effect(() => {
		const next = getValue();
		return store.sync(next, shouldFlushImmediately(next));
	});

	return {
		get value() {
			return store.current;
		},
		get isPending() {
			return store.isPending;
		},
		flush() {
			store.setImmediate(getValue());
		}
	};
}
