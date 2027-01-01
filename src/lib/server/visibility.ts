import { Firestore } from '@google-cloud/firestore';

export type ResourceKind = 'blog' | 'project' | 'page';
export type VisibilityMode = 'inherit' | 'force_private' | 'force_public';
export type EffectiveVisibility = 'public' | 'private';

export interface CatalogVisibilityDoc {
	kind: ResourceKind;
	slug: string;
	postId?: string;
	mode: VisibilityMode;
	version: number;
	updatedAt: string;
	updatedBy: string;
	promotedAt?: string;
	note?: string;
}

export interface VisibilityAuditEvent {
	id: string;
	docId: string;
	kind: ResourceKind;
	slug: string;
	fromMode: VisibilityMode;
	toMode: VisibilityMode;
	actorEmail: string;
	note?: string;
	timestamp: string;
}

export interface UpdateVisibilityInput {
	kind: ResourceKind;
	slug: string;
	postId?: string;
	mode: VisibilityMode;
	expectedVersion: number;
	actorEmail: string;
	note?: string;
}

export class VisibilityConflictError extends Error {
	constructor(message: string) {
		super(message);
		this.name = 'VisibilityConflictError';
	}
}

export interface VisibilityStore {
	readonly backend: 'firestore' | 'memory';
	getSnapshot(): Promise<Map<string, CatalogVisibilityDoc>>;
	getDoc(kind: ResourceKind, slug: string): Promise<CatalogVisibilityDoc | null>;
	setVisibility(input: UpdateVisibilityInput): Promise<CatalogVisibilityDoc>;
	listAuditLog(limit?: number): Promise<VisibilityAuditEvent[]>;
	invalidateCache(): void;
}

export function visibilityDocId(kind: ResourceKind, slug: string): string {
	return `${kind}:${slug.trim().toLowerCase()}`;
}

/**
 * Fail-closed visibility resolution:
 *  - `force_private` always wins (instant kill-switch).
 *  - `force_public` promotes explicitly.
 *  - `inherit` or missing/error falls back to `defaultVisibility`.
 */
export function resolveEffectiveVisibility(
	defaultVisibility: EffectiveVisibility,
	doc: CatalogVisibilityDoc | null | undefined
): EffectiveVisibility {
	if (doc?.mode === 'force_private') return 'private';
	if (doc?.mode === 'force_public') return 'public';
	return defaultVisibility;
}

export class MemoryVisibilityStore implements VisibilityStore {
	readonly backend = 'memory' as const;
	private docs = new Map<string, CatalogVisibilityDoc>();
	private audit: VisibilityAuditEvent[] = [];

	getSnapshot(): Promise<Map<string, CatalogVisibilityDoc>> {
		return Promise.resolve(new Map(this.docs));
	}

	getDoc(kind: ResourceKind, slug: string): Promise<CatalogVisibilityDoc | null> {
		return Promise.resolve(this.docs.get(visibilityDocId(kind, slug)) ?? null);
	}

	setVisibility(input: UpdateVisibilityInput): Promise<CatalogVisibilityDoc> {
		const id = visibilityDocId(input.kind, input.slug);
		const existing = this.docs.get(id);
		const currentVersion = existing?.version ?? 0;
		if (currentVersion !== input.expectedVersion) {
			return Promise.reject(
				new VisibilityConflictError(
					`Visibility version conflict for ${id}: expected ${input.expectedVersion}, got ${currentVersion}`
				)
			);
		}
		const now = new Date().toISOString();
		const updated: CatalogVisibilityDoc = {
			kind: input.kind,
			slug: input.slug.trim().toLowerCase(),
			...(input.postId || existing?.postId ? { postId: input.postId ?? existing?.postId } : {}),
			mode: input.mode,
			version: currentVersion + 1,
			updatedAt: now,
			updatedBy: input.actorEmail,
			...(input.mode === 'force_public'
				? { promotedAt: now }
				: existing?.promotedAt
					? { promotedAt: existing.promotedAt }
					: {}),
			...(input.note ? { note: input.note.trim().slice(0, 280) } : {})
		};
		this.docs.set(id, updated);
		this.audit.unshift({
			id: `audit-${this.audit.length + 1}`,
			docId: id,
			kind: updated.kind,
			slug: updated.slug,
			fromMode: existing?.mode ?? 'inherit',
			toMode: updated.mode,
			actorEmail: input.actorEmail,
			...(updated.note ? { note: updated.note } : {}),
			timestamp: now
		});
		return Promise.resolve(updated);
	}

	listAuditLog(limit = 30): Promise<VisibilityAuditEvent[]> {
		return Promise.resolve(this.audit.slice(0, limit));
	}

	invalidateCache(): void {
		// In-memory store is always fresh.
	}
}

const SNAPSHOT_TTL_MS = 10_000;

export class FirestoreVisibilityStore implements VisibilityStore {
	readonly backend = 'firestore' as const;
	private db: Firestore;
	private cache: { map: Map<string, CatalogVisibilityDoc>; expiresAt: number } | null = null;

	constructor() {
		const databaseId = process.env.FIRESTORE_DATABASE_ID?.trim() || undefined;
		this.db = new Firestore({
			ignoreUndefinedProperties: true,
			...(databaseId ? { databaseId } : {})
		});
	}

	invalidateCache(): void {
		this.cache = null;
	}

	async getSnapshot(): Promise<Map<string, CatalogVisibilityDoc>> {
		if (this.cache && this.cache.expiresAt > Date.now()) {
			return this.cache.map;
		}
		try {
			const snap = await this.db.collection('catalog_visibility').get();
			const map = new Map<string, CatalogVisibilityDoc>();
			for (const doc of snap.docs) {
				map.set(doc.id, doc.data() as CatalogVisibilityDoc);
			}
			this.cache = { map, expiresAt: Date.now() + SNAPSHOT_TTL_MS };
			return map;
		} catch (err) {
			console.error('[visibility] Failed to load Firestore snapshot (fail-closed):', err);
			return new Map();
		}
	}

	async getDoc(kind: ResourceKind, slug: string): Promise<CatalogVisibilityDoc | null> {
		const snap = await this.getSnapshot();
		return snap.get(visibilityDocId(kind, slug)) ?? null;
	}

	async setVisibility(input: UpdateVisibilityInput): Promise<CatalogVisibilityDoc> {
		const id = visibilityDocId(input.kind, input.slug);
		const docRef = this.db.collection('catalog_visibility').doc(id);
		const auditRef = this.db.collection('visibility_audit_log').doc();

		const updated = await this.db.runTransaction(async (tx) => {
			const snap = await tx.get(docRef);
			const existing = snap.exists ? (snap.data() as CatalogVisibilityDoc) : undefined;
			const currentVersion = existing?.version ?? 0;
			if (currentVersion !== input.expectedVersion) {
				throw new VisibilityConflictError(
					`Visibility version conflict for ${id}: expected ${input.expectedVersion}, got ${currentVersion}`
				);
			}
			const now = new Date().toISOString();
			const nextDoc: CatalogVisibilityDoc = {
				kind: input.kind,
				slug: input.slug.trim().toLowerCase(),
				...(input.postId || existing?.postId ? { postId: input.postId ?? existing?.postId } : {}),
				mode: input.mode,
				version: currentVersion + 1,
				updatedAt: now,
				updatedBy: input.actorEmail,
				...(input.mode === 'force_public'
					? { promotedAt: now }
					: existing?.promotedAt
						? { promotedAt: existing.promotedAt }
						: {}),
				...(input.note ? { note: input.note.trim().slice(0, 280) } : {})
			};
			tx.set(docRef, nextDoc);
			tx.set(auditRef, {
				docId: id,
				kind: nextDoc.kind,
				slug: nextDoc.slug,
				fromMode: existing?.mode ?? 'inherit',
				toMode: nextDoc.mode,
				actorEmail: input.actorEmail,
				...(nextDoc.note ? { note: nextDoc.note } : {}),
				timestamp: now
			});
			return nextDoc;
		});

		this.invalidateCache();
		return updated;
	}

	async listAuditLog(limit = 30): Promise<VisibilityAuditEvent[]> {
		const snap = await this.db
			.collection('visibility_audit_log')
			.orderBy('timestamp', 'desc')
			.limit(Math.min(Math.max(limit, 1), 100))
			.get();
		return snap.docs.map((d) => ({
			id: d.id,
			...(d.data() as Omit<VisibilityAuditEvent, 'id'>)
		}));
	}
}

let cachedVisibilityStore: VisibilityStore | null = null;

function shouldUseFirestore(): boolean {
	if (process.env.ENGAGEMENT_BACKEND === 'memory') return false;
	if (process.env.ENGAGEMENT_BACKEND === 'firestore') return true;
	return (
		process.env.NODE_ENV === 'production' &&
		Boolean(process.env.K_SERVICE || process.env.GOOGLE_CLOUD_PROJECT || process.env.GCLOUD_PROJECT)
	);
}

export function getVisibilityStore(): VisibilityStore {
	if (!cachedVisibilityStore) {
		cachedVisibilityStore = shouldUseFirestore()
			? new FirestoreVisibilityStore()
			: new MemoryVisibilityStore();
	}
	return cachedVisibilityStore;
}

export function setVisibilityStoreForTest(store: VisibilityStore | null): void {
	cachedVisibilityStore = store;
}
