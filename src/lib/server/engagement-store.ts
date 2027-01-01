import { createHash, randomUUID } from 'node:crypto';
import { FieldValue, Firestore } from '@google-cloud/firestore';
import type {
	AuthUser,
	PostComment,
	PostEngagement,
	PostStats,
	SubscribeResult,
	SubscriberRecord,
	SubscriberStatus,
	SubscriberTransitionResult
} from '#lib/types/engagement.js';

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function stripControlChars(text: string): string {
	let out = '';
	for (let i = 0; i < text.length; i++) {
		const code = text.charCodeAt(i);
		if (code === 0x0a || (code >= 0x20 && code !== 0x7f)) {
			out += text[i];
		}
	}
	return out;
}

export interface EngagementStore {
	readonly backend: 'firestore' | 'memory';
	getSummary(): Promise<Record<string, PostStats>>;
	getPostEngagement(postId: string, actorId?: string | null): Promise<PostEngagement>;
	toggleLike(postId: string, actorId: string): Promise<{ likes: number; liked: boolean }>;
	incrementView(postId: string): Promise<{ views: number }>;
	addComment(
		postId: string,
		user: AuthUser,
		body: string,
		parentId: string | null
	): Promise<PostComment>;
	deleteComment(
		postId: string,
		commentId: string,
		requester: AuthUser
	): Promise<{ deleted: boolean; forbidden?: boolean }>;
	subscribe(email: string): Promise<SubscribeResult>;
	confirmSubscription(email: string): Promise<SubscriberTransitionResult>;
	unsubscribe(email: string): Promise<SubscriberTransitionResult>;
}

export function isValidPostId(postId: string): boolean {
	return UUID_PATTERN.test(postId.trim());
}

export function validateCommentBody(raw: unknown): string | null {
	if (typeof raw !== 'string') return null;
	const cleaned = stripControlChars(raw.replace(/\r\n/g, '\n')).trim();
	if (cleaned.length < 1 || cleaned.length > 2000) return null;
	return cleaned;
}

export function isValidEmail(raw: unknown): string | null {
	if (typeof raw !== 'string') return null;
	const norm = raw.trim().toLowerCase();
	if (norm.length < 5 || norm.length > 254) return null;
	return EMAIL_PATTERN.test(norm) ? norm : null;
}

function sha256Hex(value: string): string {
	return createHash('sha256').update(value).digest('hex');
}

function resolveExistingStatus(data: Record<string, unknown> | undefined): SubscriberStatus {
	const status = data?.status;
	if (status === 'pending' || status === 'active' || status === 'unsubscribed') {
		return status;
	}
	// Legacy subscriber records written before double opt-in had no status field.
	return 'active';
}

interface MemoryPostRecord {
	likes: number;
	views: number;
	comments: PostComment[];
	likedActors: Set<string>;
}

export class MemoryEngagementStore implements EngagementStore {
	readonly backend = 'memory' as const;
	private posts = new Map<string, MemoryPostRecord>();
	private subscribers = new Map<string, SubscriberRecord>();

	private ensurePost(postId: string): MemoryPostRecord {
		let record = this.posts.get(postId);
		if (!record) {
			record = {
				likes: 0,
				views: 0,
				comments: [],
				likedActors: new Set()
			};
			this.posts.set(postId, record);
		}
		return record;
	}

	reset(): void {
		this.posts.clear();
		this.subscribers.clear();
	}

	getSummary(): Promise<Record<string, PostStats>> {
		const out: Record<string, PostStats> = {};
		for (const [id, rec] of this.posts.entries()) {
			out[id] = {
				likes: rec.likes,
				views: rec.views,
				commentsCount: rec.comments.length
			};
		}
		return Promise.resolve(out);
	}

	getPostEngagement(postId: string, actorId?: string | null): Promise<PostEngagement> {
		const rec = this.posts.get(postId);
		if (!rec) {
			return Promise.resolve({
				postId,
				likes: 0,
				views: 0,
				commentsCount: 0,
				liked: false,
				comments: []
			});
		}
		const liked = actorId ? rec.likedActors.has(sha256Hex(actorId)) : false;
		return Promise.resolve({
			postId,
			likes: rec.likes,
			views: rec.views,
			commentsCount: rec.comments.length,
			liked,
			comments: rec.comments.map((c) => ({ ...c }))
		});
	}

	toggleLike(postId: string, actorId: string): Promise<{ likes: number; liked: boolean }> {
		const rec = this.ensurePost(postId);
		const actorHash = sha256Hex(actorId);
		let liked: boolean;
		if (rec.likedActors.has(actorHash)) {
			rec.likedActors.delete(actorHash);
			rec.likes = Math.max(0, rec.likes - 1);
			liked = false;
		} else {
			rec.likedActors.add(actorHash);
			rec.likes += 1;
			liked = true;
		}
		return Promise.resolve({ likes: rec.likes, liked });
	}

	incrementView(postId: string): Promise<{ views: number }> {
		const rec = this.ensurePost(postId);
		rec.views += 1;
		return Promise.resolve({ views: rec.views });
	}

	addComment(
		postId: string,
		user: AuthUser,
		body: string,
		parentId: string | null
	): Promise<PostComment> {
		const rec = this.ensurePost(postId);
		const validParent =
			parentId && rec.comments.some((c) => c.id === parentId && c.parentId === null)
				? parentId
				: null;

		const comment: PostComment = {
			id: randomUUID(),
			postId,
			parentId: validParent,
			authorId: user.id,
			authorName: user.name,
			authorHandle: user.handle,
			authorAvatar: user.avatarUrl,
			authorProvider: user.provider,
			isOwner: user.isOwner,
			body,
			createdAt: new Date().toISOString()
		};
		rec.comments.push(comment);
		return Promise.resolve({ ...comment });
	}

	deleteComment(
		postId: string,
		commentId: string,
		requester: AuthUser
	): Promise<{ deleted: boolean; forbidden?: boolean }> {
		const rec = this.posts.get(postId);
		if (!rec) return Promise.resolve({ deleted: false });
		const target = rec.comments.find((c) => c.id === commentId);
		if (!target) return Promise.resolve({ deleted: false });

		if (!requester.isOwner && target.authorId !== requester.id) {
			return Promise.resolve({ deleted: false, forbidden: true });
		}

		// Delete target comment and any direct replies referencing it
		rec.comments = rec.comments.filter((c) => c.id !== commentId && c.parentId !== commentId);
		return Promise.resolve({ deleted: true });
	}

	getSubscriber(email: string): SubscriberRecord | null {
		const rec = this.subscribers.get(sha256Hex(email));
		return rec ? { ...rec } : null;
	}

	subscribe(email: string): Promise<SubscribeResult> {
		const key = sha256Hex(email);
		const now = new Date().toISOString();
		const existing = this.subscribers.get(key);

		if (!existing) {
			this.subscribers.set(key, {
				email,
				status: 'pending',
				createdAt: now,
				updatedAt: now
			});
			return Promise.resolve({
				ok: true,
				status: 'pending',
				alreadySubscribed: false,
				needsConfirmation: true
			});
		}

		if (existing.status === 'active') {
			return Promise.resolve({
				ok: true,
				status: 'active',
				alreadySubscribed: true,
				needsConfirmation: false
			});
		}

		if (existing.status === 'pending') {
			existing.email = email;
			existing.updatedAt = now;
			return Promise.resolve({
				ok: true,
				status: 'pending',
				alreadySubscribed: false,
				needsConfirmation: true
			});
		}

		delete existing.confirmedAt;
		delete existing.unsubscribedAt;
		existing.email = email;
		existing.status = 'pending';
		existing.updatedAt = now;
		return Promise.resolve({
			ok: true,
			status: 'pending',
			alreadySubscribed: false,
			needsConfirmation: true
		});
	}

	confirmSubscription(email: string): Promise<SubscriberTransitionResult> {
		const rec = this.subscribers.get(sha256Hex(email));
		if (!rec) {
			return Promise.resolve({ ok: false, status: 'not_found' });
		}
		if (rec.status === 'active') {
			return Promise.resolve({ ok: true, status: 'active', email: rec.email });
		}
		if (rec.status === 'unsubscribed') {
			return Promise.resolve({ ok: false, status: 'unsubscribed', email: rec.email });
		}

		const now = new Date().toISOString();
		rec.status = 'active';
		rec.confirmedAt = now;
		rec.updatedAt = now;
		return Promise.resolve({ ok: true, status: 'active', email: rec.email });
	}

	unsubscribe(email: string): Promise<SubscriberTransitionResult> {
		const rec = this.subscribers.get(sha256Hex(email));
		if (!rec) {
			return Promise.resolve({ ok: false, status: 'not_found' });
		}
		if (rec.status === 'unsubscribed') {
			return Promise.resolve({ ok: true, status: 'unsubscribed', email: rec.email });
		}

		const now = new Date().toISOString();
		rec.status = 'unsubscribed';
		rec.unsubscribedAt = now;
		rec.updatedAt = now;
		return Promise.resolve({ ok: true, status: 'unsubscribed', email: rec.email });
	}
}

const SUMMARY_CACHE_TTL_MS = 30_000;

export class FirestoreEngagementStore implements EngagementStore {
	readonly backend = 'firestore' as const;
	private db: Firestore;
	private summaryCache: { data: Record<string, PostStats>; expiresAt: number } | null = null;

	constructor() {
		const databaseId = process.env.FIRESTORE_DATABASE_ID?.trim() || undefined;
		this.db = new Firestore({
			ignoreUndefinedProperties: true,
			...(databaseId ? { databaseId } : {})
		});
	}

	async getSummary(): Promise<Record<string, PostStats>> {
		const now = Date.now();
		if (this.summaryCache && this.summaryCache.expiresAt > now) {
			return { ...this.summaryCache.data };
		}

		const snap = await this.db.collection('posts').get();
		const out: Record<string, PostStats> = {};
		for (const doc of snap.docs) {
			const data = doc.data();
			out[doc.id] = {
				likes: Number(data.likes ?? 0),
				views: Number(data.views ?? 0),
				commentsCount: Number(data.commentsCount ?? 0)
			};
		}
		this.summaryCache = { data: out, expiresAt: now + SUMMARY_CACHE_TTL_MS };
		return { ...out };
	}

	async getPostEngagement(postId: string, actorId?: string | null): Promise<PostEngagement> {
		const postRef = this.db.collection('posts').doc(postId);
		const commentsRef = postRef.collection('comments').orderBy('createdAt', 'asc');
		const likeRef = actorId ? postRef.collection('likes').doc(sha256Hex(actorId)) : null;

		const [postSnap, commentsSnap, likeSnap] = await Promise.all([
			postRef.get(),
			commentsRef.get(),
			likeRef ? likeRef.get() : Promise.resolve(null)
		]);

		const postData = postSnap.exists ? postSnap.data() : undefined;
		const comments: PostComment[] = commentsSnap.docs.map((doc) => {
			const d = doc.data();
			return {
				id: doc.id,
				postId,
				parentId: typeof d.parentId === 'string' ? d.parentId : null,
				authorId: String(d.authorId ?? ''),
				authorName: String(d.authorName ?? 'Reader'),
				authorHandle: String(d.authorHandle ?? ''),
				authorAvatar: String(d.authorAvatar ?? ''),
				authorProvider: d.authorProvider === 'google' ? 'google' : 'github',
				isOwner: Boolean(d.isOwner),
				body: String(d.body ?? ''),
				createdAt: String(d.createdAt ?? new Date(0).toISOString())
			};
		});

		return {
			postId,
			likes: Number(postData?.likes ?? 0),
			views: Number(postData?.views ?? 0),
			commentsCount: Number(postData?.commentsCount ?? comments.length),
			liked: Boolean(likeSnap?.exists),
			comments
		};
	}

	async toggleLike(postId: string, actorId: string): Promise<{ likes: number; liked: boolean }> {
		const postRef = this.db.collection('posts').doc(postId);
		const likeRef = postRef.collection('likes').doc(sha256Hex(actorId));
		const now = new Date().toISOString();

		const result = await this.db.runTransaction(async (tx) => {
			const [postSnap, likeSnap] = await Promise.all([tx.get(postRef), tx.get(likeRef)]);
			const currentLikes = Number(postSnap.data()?.likes ?? 0);

			if (likeSnap.exists) {
				const nextLikes = Math.max(0, currentLikes - 1);
				tx.delete(likeRef);
				tx.set(postRef, { likes: nextLikes, updatedAt: now }, { merge: true });
				return { likes: nextLikes, liked: false };
			}

			const nextLikes = currentLikes + 1;
			tx.set(likeRef, { createdAt: now });
			tx.set(postRef, { likes: nextLikes, updatedAt: now }, { merge: true });
			return { likes: nextLikes, liked: true };
		});
		this.summaryCache = null;
		return result;
	}

	async incrementView(postId: string): Promise<{ views: number }> {
		const postRef = this.db.collection('posts').doc(postId);
		const now = new Date().toISOString();

		await postRef.set({ views: FieldValue.increment(1), updatedAt: now }, { merge: true });
		const snap = await postRef.get();
		this.summaryCache = null;
		return { views: Number(snap.data()?.views ?? 1) };
	}

	async addComment(
		postId: string,
		user: AuthUser,
		body: string,
		parentId: string | null
	): Promise<PostComment> {
		const postRef = this.db.collection('posts').doc(postId);
		const commentRef = postRef.collection('comments').doc(randomUUID());
		const now = new Date().toISOString();

		const comment = await this.db.runTransaction(async (tx) => {
			let resolvedParentId: string | null = null;
			if (parentId) {
				const parentSnap = await tx.get(postRef.collection('comments').doc(parentId));
				const parentData = parentSnap.exists ? parentSnap.data() : undefined;
				if (parentSnap.exists && (parentData?.parentId ?? null) === null) {
					resolvedParentId = parentId;
				}
			}

			const nextComment: PostComment = {
				id: commentRef.id,
				postId,
				parentId: resolvedParentId,
				authorId: user.id,
				authorName: user.name,
				authorHandle: user.handle,
				authorAvatar: user.avatarUrl,
				authorProvider: user.provider,
				isOwner: user.isOwner,
				body,
				createdAt: now
			};

			tx.set(commentRef, nextComment);
			tx.set(
				postRef,
				{
					commentsCount: FieldValue.increment(1),
					updatedAt: now
				},
				{ merge: true }
			);
			return nextComment;
		});
		this.summaryCache = null;
		return comment;
	}

	async deleteComment(
		postId: string,
		commentId: string,
		requester: AuthUser
	): Promise<{ deleted: boolean; forbidden?: boolean }> {
		const postRef = this.db.collection('posts').doc(postId);
		const targetRef = postRef.collection('comments').doc(commentId);
		const repliesQuery = postRef.collection('comments').where('parentId', '==', commentId);
		const now = new Date().toISOString();

		const result = await this.db.runTransaction(async (tx) => {
			const [postSnap, targetSnap, repliesSnap] = await Promise.all([
				tx.get(postRef),
				tx.get(targetRef),
				tx.get(repliesQuery)
			]);

			if (!targetSnap.exists) return { deleted: false };
			const authorId = String(targetSnap.data()?.authorId ?? '');
			if (!requester.isOwner && authorId !== requester.id) {
				return { deleted: false, forbidden: true };
			}

			let removedCount = 1;
			tx.delete(targetRef);
			for (const replyDoc of repliesSnap.docs) {
				tx.delete(replyDoc.ref);
				removedCount += 1;
			}

			const currentCount = Number(postSnap.data()?.commentsCount ?? removedCount);
			tx.set(
				postRef,
				{ commentsCount: Math.max(0, currentCount - removedCount), updatedAt: now },
				{ merge: true }
			);
			return { deleted: true };
		});
		if (result.deleted) {
			this.summaryCache = null;
		}
		return result;
	}

	async subscribe(email: string): Promise<SubscribeResult> {
		const ref = this.db.collection('subscribers').doc(sha256Hex(email));
		const now = new Date().toISOString();
		return this.db.runTransaction(async (tx) => {
			const snap = await tx.get(ref);
			if (!snap.exists) {
				tx.set(ref, {
					email,
					status: 'pending',
					createdAt: now,
					updatedAt: now
				});
				return {
					ok: true,
					status: 'pending',
					alreadySubscribed: false,
					needsConfirmation: true
				};
			}

			const data = snap.data();
			const currentStatus = resolveExistingStatus(data);
			if (currentStatus === 'active') {
				return {
					ok: true,
					status: 'active',
					alreadySubscribed: true,
					needsConfirmation: false
				};
			}

			if (currentStatus === 'pending') {
				tx.set(ref, { email, status: 'pending', updatedAt: now }, { merge: true });
				return {
					ok: true,
					status: 'pending',
					alreadySubscribed: false,
					needsConfirmation: true
				};
			}

			tx.set(
				ref,
				{
					email,
					status: 'pending',
					updatedAt: now,
					confirmedAt: FieldValue.delete(),
					unsubscribedAt: FieldValue.delete()
				},
				{ merge: true }
			);
			return {
				ok: true,
				status: 'pending',
				alreadySubscribed: false,
				needsConfirmation: true
			};
		});
	}

	async confirmSubscription(email: string): Promise<SubscriberTransitionResult> {
		const ref = this.db.collection('subscribers').doc(sha256Hex(email));
		const now = new Date().toISOString();
		return this.db.runTransaction(async (tx) => {
			const snap = await tx.get(ref);
			if (!snap.exists) {
				return { ok: false, status: 'not_found' };
			}
			const data = snap.data();
			const storedEmail = String(data?.email ?? email);
			const currentStatus = resolveExistingStatus(data);
			if (currentStatus === 'active') {
				return { ok: true, status: 'active', email: storedEmail };
			}
			if (currentStatus === 'unsubscribed') {
				return { ok: false, status: 'unsubscribed', email: storedEmail };
			}
			tx.set(ref, { status: 'active', confirmedAt: now, updatedAt: now }, { merge: true });
			return { ok: true, status: 'active', email: storedEmail };
		});
	}

	async unsubscribe(email: string): Promise<SubscriberTransitionResult> {
		const ref = this.db.collection('subscribers').doc(sha256Hex(email));
		const now = new Date().toISOString();
		return this.db.runTransaction(async (tx) => {
			const snap = await tx.get(ref);
			if (!snap.exists) {
				return { ok: false, status: 'not_found' };
			}
			const data = snap.data();
			const storedEmail = String(data?.email ?? email);
			const currentStatus = resolveExistingStatus(data);
			if (currentStatus === 'unsubscribed') {
				return { ok: true, status: 'unsubscribed', email: storedEmail };
			}
			tx.set(ref, { status: 'unsubscribed', unsubscribedAt: now, updatedAt: now }, { merge: true });
			return { ok: true, status: 'unsubscribed', email: storedEmail };
		});
	}
}

let cachedStore: EngagementStore | null = null;

function shouldUseFirestore(): boolean {
	if (process.env.ENGAGEMENT_BACKEND === 'memory') return false;
	if (process.env.ENGAGEMENT_BACKEND === 'firestore') return true;
	return (
		process.env.NODE_ENV === 'production' &&
		Boolean(process.env.K_SERVICE || process.env.GOOGLE_CLOUD_PROJECT || process.env.GCLOUD_PROJECT)
	);
}

export function getEngagementStore(): EngagementStore {
	if (!cachedStore) {
		cachedStore = shouldUseFirestore()
			? new FirestoreEngagementStore()
			: new MemoryEngagementStore();
	}
	return cachedStore;
}

export function setEngagementStoreForTest(store: EngagementStore | null): void {
	cachedStore = store;
}
