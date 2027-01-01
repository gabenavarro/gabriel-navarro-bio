export function clampVisibleCount(requested: number, total: number, pageSize = 12): number {
	if (total <= 0) return 0;
	const safePage = Math.max(1, Math.floor(pageSize));
	const safeReq = Number.isFinite(requested) && requested > 0 ? Math.floor(requested) : safePage;
	const rounded = Math.ceil(safeReq / safePage) * safePage;
	return Math.min(total, Math.max(safePage, rounded));
}

export function parseShowParam(raw: string | null | undefined, pageSize = 12): number {
	if (!raw) return pageSize;
	const parsed = Number.parseInt(raw, 10);
	if (!Number.isFinite(parsed) || parsed <= pageSize) return pageSize;
	return Math.min(parsed, 500);
}
