export interface DebouncedFn<Args extends unknown[]> {
	(...args: Args): void;
	cancel: () => void;
	flush: () => void;
	readonly pending: boolean;
}

export function createDebounce<Args extends unknown[]>(
	fn: (...args: Args) => void,
	delayMs = 220
): DebouncedFn<Args> {
	let timer: ReturnType<typeof setTimeout> | undefined;
	let lastArgs: Args | null = null;

	const debounced = ((...args: Args) => {
		lastArgs = args;
		if (timer !== undefined) clearTimeout(timer);
		timer = setTimeout(() => {
			timer = undefined;
			const toRun = lastArgs;
			lastArgs = null;
			if (toRun) fn(...toRun);
		}, delayMs);
	}) as DebouncedFn<Args>;

	debounced.cancel = () => {
		if (timer !== undefined) {
			clearTimeout(timer);
			timer = undefined;
		}
		lastArgs = null;
	};

	debounced.flush = () => {
		if (timer === undefined) return;
		clearTimeout(timer);
		timer = undefined;
		const toRun = lastArgs;
		lastArgs = null;
		if (toRun) fn(...toRun);
	};

	Object.defineProperty(debounced, 'pending', {
		get: () => timer !== undefined
	});

	return debounced;
}

export function createRafThrottle<Args extends unknown[]>(
	fn: (...args: Args) => void
): ((...args: Args) => void) & { cancel: () => void } {
	let rafId: number | null = null;
	let lastArgs: Args | null = null;

	const throttled = ((...args: Args) => {
		lastArgs = args;
		if (rafId !== null) return;
		rafId = requestAnimationFrame(() => {
			rafId = null;
			const toRun = lastArgs;
			lastArgs = null;
			if (toRun) fn(...toRun);
		});
	}) as ((...args: Args) => void) & { cancel: () => void };

	throttled.cancel = () => {
		if (rafId !== null) {
			cancelAnimationFrame(rafId);
			rafId = null;
		}
		lastArgs = null;
	};

	return throttled;
}
