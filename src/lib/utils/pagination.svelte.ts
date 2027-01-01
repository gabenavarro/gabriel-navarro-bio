import { clampVisibleCount } from '#lib/utils/pagination.js';

export function createProgressiveList<T>(options: {
	getItems: () => T[];
	pageSize?: number;
	initialVisible?: number;
}) {
	const pageSize = options.pageSize ?? 12;
	let visibleCount = $state(options.initialVisible ?? pageSize);
	let autoLoadsUsed = $state(0);

	const totalCount = $derived(options.getItems().length);
	const clampedCount = $derived(Math.min(totalCount, Math.max(pageSize, visibleCount)));
	const visibleItems = $derived(options.getItems().slice(0, clampedCount));
	const hasMore = $derived(clampedCount < totalCount);
	const remainingCount = $derived(Math.max(0, totalCount - clampedCount));

	return {
		pageSize,
		get visibleItems() {
			return visibleItems;
		},
		get visibleCount() {
			return clampedCount;
		},
		get totalCount() {
			return totalCount;
		},
		get hasMore() {
			return hasMore;
		},
		get remainingCount() {
			return remainingCount;
		},
		get autoLoadsUsed() {
			return autoLoadsUsed;
		},
		setInitialVisible(requested: number) {
			visibleCount = clampVisibleCount(requested, Math.max(totalCount, requested), pageSize);
		},
		loadNext(source: 'auto' | 'manual') {
			if (!hasMore) return;
			visibleCount = Math.min(totalCount, clampedCount + pageSize);
			if (source === 'auto') autoLoadsUsed += 1;
		},
		reset() {
			visibleCount = pageSize;
			autoLoadsUsed = 0;
		}
	};
}
