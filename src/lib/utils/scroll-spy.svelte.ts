import { createRafThrottle } from '#lib/utils/timing.js';

export interface ScrollSpyTarget {
	id: string;
	text: string;
}

/**
 * Reliable heading scroll-spy: computes the last heading whose top edge
 * is at or above `offsetPx`, avoiding empty-intersection dead zones.
 */
export function attachScrollSpy(
	targets: ScrollSpyTarget[],
	onActive: (target: ScrollSpyTarget) => void,
	offsetPx = 128
): () => void {
	if (targets.length === 0) return () => {};
	const els = targets
		.map((target) => ({ target, el: document.getElementById(target.id) }))
		.filter((item): item is { target: ScrollSpyTarget; el: HTMLElement } => item.el !== null);

	if (els.length === 0) return () => {};

	let currentId = '';
	const evaluate = () => {
		let winner = els[0];
		for (const item of els) {
			if (item.el.getBoundingClientRect().top <= offsetPx) {
				winner = item;
			} else {
				break;
			}
		}
		// Ensure final item activates when scrolled near page bottom.
		const atBottom =
			window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 40;
		if (atBottom) {
			winner = els[els.length - 1];
		}
		if (winner.target.id !== currentId) {
			currentId = winner.target.id;
			onActive(winner.target);
		}
	};

	const throttled = createRafThrottle(evaluate);
	const observer =
		typeof IntersectionObserver !== 'undefined'
			? new IntersectionObserver(() => throttled(), {
					rootMargin: `-${offsetPx}px 0px -40% 0px`,
					threshold: [0, 1]
				})
			: null;

	for (const { el } of els) {
		observer?.observe(el);
	}
	window.addEventListener('scroll', throttled, { passive: true });
	window.addEventListener('resize', throttled, { passive: true });
	evaluate();

	return () => {
		observer?.disconnect();
		throttled.cancel();
		window.removeEventListener('scroll', throttled);
		window.removeEventListener('resize', throttled);
	};
}
