export interface ScrollyStepMeta {
	id: string;
	eyebrow?: string;
	title: string;
	body: string;
}

export interface ScrollyObserverOptions {
	onStepChange: (index: number) => void;
	onProgress?: (progress: number) => void;
	rootMargin?: string;
}

/**
 * Pure IntersectionObserver scrollytelling controller with opt-in rAF progress.
 * Respects `prefers-reduced-motion` by skipping progress animation updates.
 */
export function attachScrollyObserver(
	container: HTMLElement,
	stepElements: HTMLElement[],
	opts: ScrollyObserverOptions
): () => void {
	if (typeof window === 'undefined' || stepElements.length === 0) {
		return () => {};
	}

	const prefersReduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
	const rootMargin = opts.rootMargin ?? '-28% 0px -42% 0px';

	let currentIndex = 0;
	const visibleRatios = new Map<number, number>();

	const observer =
		typeof IntersectionObserver !== 'undefined'
			? new IntersectionObserver(
					(entries) => {
						for (const entry of entries) {
							const idxAttr = (entry.target as HTMLElement).dataset.scrollyIndex;
							const idx = idxAttr !== undefined ? Number.parseInt(idxAttr, 10) : -1;
							if (idx < 0) continue;
							if (entry.isIntersecting) {
								visibleRatios.set(idx, entry.intersectionRatio);
							} else {
								visibleRatios.delete(idx);
							}
						}

						if (visibleRatios.size === 0) return;
						let bestIdx = currentIndex;
						let bestRatio = -1;
						for (const [idx, ratio] of visibleRatios.entries()) {
							if (ratio > bestRatio) {
								bestRatio = ratio;
								bestIdx = idx;
							}
						}
						if (bestIdx !== currentIndex) {
							currentIndex = bestIdx;
							opts.onStepChange(bestIdx);
						}
					},
					{
						rootMargin,
						threshold: [0, 0.25, 0.5, 0.75, 1]
					}
				)
			: null;

	stepElements.forEach((el, idx) => {
		el.dataset.scrollyIndex = String(idx);
		observer?.observe(el);
	});

	let rafId = 0;
	let containerOnscreen = true;

	const updateProgress = () => {
		rafId = 0;
		if (!opts.onProgress || prefersReduced || !containerOnscreen) return;
		const rect = container.getBoundingClientRect();
		const total = Math.max(1, rect.height - window.innerHeight * 0.5);
		const raw = (-rect.top + window.innerHeight * 0.2) / total;
		const clamped = Math.max(0, Math.min(1, raw));
		container.style.setProperty('--step-progress', clamped.toFixed(4));
		opts.onProgress(clamped);
	};

	const onScroll = () => {
		if (!opts.onProgress || prefersReduced || rafId !== 0) return;
		rafId = window.requestAnimationFrame(updateProgress);
	};

	const visibilityObserver =
		opts.onProgress && !prefersReduced && typeof IntersectionObserver !== 'undefined'
			? new IntersectionObserver(
					(entries) => {
						containerOnscreen = entries.some((e) => e.isIntersecting);
						if (containerOnscreen) onScroll();
					},
					{ threshold: 0 }
				)
			: null;

	if (opts.onProgress && !prefersReduced) {
		visibilityObserver?.observe(container);
		updateProgress();
		window.addEventListener('scroll', onScroll, { passive: true });
		window.addEventListener('resize', onScroll, { passive: true });
	}

	return () => {
		observer?.disconnect();
		visibilityObserver?.disconnect();
		if (rafId !== 0) window.cancelAnimationFrame(rafId);
		window.removeEventListener('scroll', onScroll);
		window.removeEventListener('resize', onScroll);
	};
}
