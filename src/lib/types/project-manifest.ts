export interface ProjectMetric {
	label: string;
	value: string;
	note?: string;
}

export interface ProjectMediaItem {
	file: string;
	alt: string;
	caption?: string;
	plateLabel?: string;
}

export interface ProjectScrollyStep {
	id: string;
	eyebrow?: string;
	title: string;
	body: string;
	media?: ProjectMediaItem;
}

export interface ProjectTableRow {
	[column: string]: string | number | boolean | null;
}

export interface ProjectBaseSection {
	id: string;
	eyebrow?: string;
	title: string;
	summary?: string;
	inverted?: boolean;
}

export interface ProjectProseSection extends ProjectBaseSection {
	kind: 'prose';
	paragraphs: string[];
	note?: { label?: string; text: string };
	media?: ProjectMediaItem;
}

export interface ProjectGallerySection extends ProjectBaseSection {
	kind: 'gallery';
	items: ProjectMediaItem[];
}

export interface ProjectScrollySection extends ProjectBaseSection {
	kind: 'scrolly';
	ratio?: '40-60' | '50-50' | '60-40';
	steps: ProjectScrollyStep[];
}

export interface ProjectComparisonSection extends ProjectBaseSection {
	kind: 'comparison';
	before: ProjectMediaItem;
	after: ProjectMediaItem;
}

export interface ProjectTableSection extends ProjectBaseSection {
	kind: 'table';
	columns: string[];
	rows: ProjectTableRow[];
}

export interface ProjectRelighterSection extends ProjectBaseSection {
	kind: 'relighter';
	albedoFile: string;
	normalFile: string;
	alt: string;
	caption?: string;
}

export type ProjectSection =
	| ProjectProseSection
	| ProjectGallerySection
	| ProjectScrollySection
	| ProjectComparisonSection
	| ProjectTableSection
	| ProjectRelighterSection;

export interface ProjectManifestV1 {
	schemaVersion: 1;
	slug: string;
	eyebrow?: string;
	title: string;
	subtitle: string;
	status?: string;
	updatedAt?: string;
	tags?: string[];
	metrics?: ProjectMetric[];
	heroMedia?: ProjectMediaItem;
	sections: ProjectSection[];
}

function isSafeRelativeFile(value: unknown): value is string {
	if (typeof value !== 'string') return false;
	const trimmed = value.trim();
	if (!trimmed || trimmed.startsWith('/') || trimmed.startsWith('\\')) return false;
	if (/^[a-zA-Z]+:/.test(trimmed)) return false;
	if (trimmed.includes('..') || trimmed.includes('\0') || trimmed.includes('\\')) return false;
	return /^[a-zA-Z0-9._/-]+$/.test(trimmed);
}

function asString(value: unknown): string | undefined {
	return typeof value === 'string' && value.trim() ? value.trim() : undefined;
}

function parseMedia(raw: unknown): ProjectMediaItem | null {
	if (!raw || typeof raw !== 'object') return null;
	const obj = raw as Record<string, unknown>;
	if (!isSafeRelativeFile(obj.file)) return null;
	const alt = asString(obj.alt) ?? obj.file;
	return {
		file: obj.file.trim(),
		alt,
		caption: asString(obj.caption),
		plateLabel: asString(obj.plateLabel)
	};
}

function parseSection(raw: unknown, index: number): ProjectSection | null {
	if (!raw || typeof raw !== 'object') return null;
	const obj = raw as Record<string, unknown>;
	const kind = asString(obj.kind);
	const title = asString(obj.title);
	if (!kind || !title) return null;

	const base: ProjectBaseSection = {
		id: asString(obj.id) ?? `section-${index + 1}`,
		eyebrow: asString(obj.eyebrow),
		title,
		summary: asString(obj.summary),
		inverted: obj.inverted === true
	};

	if (kind === 'prose') {
		const paragraphs = Array.isArray(obj.paragraphs)
			? obj.paragraphs.filter((p): p is string => typeof p === 'string' && Boolean(p.trim()))
			: [];
		const rawNote =
			obj.note && typeof obj.note === 'object' ? (obj.note as Record<string, unknown>) : null;
		const noteText = rawNote ? asString(rawNote.text) : undefined;
		return {
			...base,
			kind: 'prose',
			paragraphs,
			note: noteText ? { label: asString(rawNote?.label), text: noteText } : undefined,
			media: parseMedia(obj.media) ?? undefined
		};
	}

	if (kind === 'gallery') {
		const items = Array.isArray(obj.items)
			? obj.items.map(parseMedia).filter((item): item is ProjectMediaItem => item !== null)
			: [];
		if (items.length === 0) return null;
		return { ...base, kind: 'gallery', items };
	}

	if (kind === 'scrolly') {
		const ratio =
			obj.ratio === '40-60' || obj.ratio === '50-50' || obj.ratio === '60-40' ? obj.ratio : '40-60';
		const steps = Array.isArray(obj.steps)
			? obj.steps
					.map((step, sIdx): ProjectScrollyStep | null => {
						if (!step || typeof step !== 'object') return null;
						const sObj = step as Record<string, unknown>;
						const stepTitle = asString(sObj.title);
						const body = asString(sObj.body);
						if (!stepTitle || !body) return null;
						return {
							id: asString(sObj.id) ?? `step-${sIdx + 1}`,
							eyebrow: asString(sObj.eyebrow),
							title: stepTitle,
							body,
							media: parseMedia(sObj.media) ?? undefined
						};
					})
					.filter((s): s is ProjectScrollyStep => s !== null)
			: [];
		if (steps.length === 0) return null;
		return { ...base, kind: 'scrolly', ratio, steps };
	}

	if (kind === 'comparison') {
		const before = parseMedia(obj.before);
		const after = parseMedia(obj.after);
		if (!before || !after) return null;
		return { ...base, kind: 'comparison', before, after };
	}

	if (kind === 'table') {
		const columns = Array.isArray(obj.columns)
			? obj.columns.filter((c): c is string => typeof c === 'string' && Boolean(c.trim()))
			: [];
		const rows = Array.isArray(obj.rows)
			? obj.rows.filter((r): r is ProjectTableRow =>
					Boolean(r && typeof r === 'object' && !Array.isArray(r))
				)
			: [];
		if (columns.length === 0 || rows.length === 0) return null;
		return { ...base, kind: 'table', columns, rows };
	}

	if (kind === 'relighter') {
		if (!isSafeRelativeFile(obj.albedoFile) || !isSafeRelativeFile(obj.normalFile)) return null;
		return {
			...base,
			kind: 'relighter',
			albedoFile: obj.albedoFile.trim(),
			normalFile: obj.normalFile.trim(),
			alt: asString(obj.alt) ?? title,
			caption: asString(obj.caption)
		};
	}

	return null;
}

/**
 * Validate and normalize an untrusted project manifest payload loaded from GCS.
 * Returns null if the payload is not a valid ProjectManifestV1 document.
 */
export function parseProjectManifest(raw: unknown, fallbackSlug: string): ProjectManifestV1 | null {
	if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
	const obj = raw as Record<string, unknown>;
	if (obj.schemaVersion !== 1) return null;

	const title = asString(obj.title);
	const subtitle = asString(obj.subtitle) ?? '';
	if (!title) return null;

	const rawSlug = asString(obj.slug);
	const slug =
		rawSlug && isSafeRelativeFile(rawSlug) && !rawSlug.includes('/') ? rawSlug : fallbackSlug;

	const tags = Array.isArray(obj.tags)
		? obj.tags.filter((t): t is string => typeof t === 'string' && Boolean(t.trim()))
		: undefined;

	const metrics = Array.isArray(obj.metrics)
		? obj.metrics
				.map((m): ProjectMetric | null => {
					if (!m || typeof m !== 'object') return null;
					const mObj = m as Record<string, unknown>;
					const label = asString(mObj.label);
					const value = asString(mObj.value);
					if (!label || !value) return null;
					return { label, value, note: asString(mObj.note) };
				})
				.filter((m): m is ProjectMetric => m !== null)
		: undefined;

	const sections = Array.isArray(obj.sections)
		? obj.sections
				.map((s, idx) => parseSection(s, idx))
				.filter((s): s is ProjectSection => s !== null)
		: [];

	return {
		schemaVersion: 1,
		slug,
		eyebrow: asString(obj.eyebrow),
		title,
		subtitle,
		status: asString(obj.status),
		updatedAt: asString(obj.updatedAt),
		tags,
		metrics,
		heroMedia: parseMedia(obj.heroMedia) ?? undefined,
		sections
	};
}

/**
 * Build a same-origin media URL routed through the strict BFF media endpoint.
 */
export function projectMediaUrl(slug: string, file: string): string {
	const safeSlug = encodeURIComponent(slug);
	const safeFile = file
		.split('/')
		.filter((seg) => seg && seg !== '.' && seg !== '..')
		.map(encodeURIComponent)
		.join('/');
	return `/api/media/project/${safeSlug}/${safeFile}`;
}
