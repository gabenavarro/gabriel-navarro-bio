export function observeSentinel(
	node: HTMLElement,
	options: {
		onChange: (isIntersecting: boolean) => void;
		rootMargin?: string;
		threshold?: number;
	}
): () => void {
	if (typeof IntersectionObserver === 'undefined') {
		return () => {};
	}
	const observer = new IntersectionObserver(
		(entries) => {
			for (const entry of entries) {
				options.onChange(entry.isIntersecting);
			}
		},
		{
			rootMargin: options.rootMargin ?? '0px',
			threshold: options.threshold ?? 0
		}
	);
	observer.observe(node);
	return () => observer.disconnect();
}
