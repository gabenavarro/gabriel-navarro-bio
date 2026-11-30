import { beforeEach, describe, expect, it } from 'vitest';
import {
	isValidEmail,
	isValidPostId,
	MemoryEngagementStore,
	validateCommentBody
} from '#lib/server/engagement-store.js';
import type { AuthUser } from '#lib/types/engagement.js';

const POST_ID = 'b805efc1-8155-496e-bc7c-d48eb5bff03e';

const OWNER: AuthUser = {
	id: 'github:1',
	provider: 'github',
	name: 'Gabriel Navarro',
	handle: '@gabenavarro',
	avatarUrl: '',
	isOwner: true
};

const READER: AuthUser = {
	id: 'google:99',
	provider: 'google',
	name: 'Ada Reader',
	handle: 'ada@example.com',
	avatarUrl: '',
	isOwner: false
};

describe('engagement store & validators', () => {
	let store: MemoryEngagementStore;

	beforeEach(() => {
		store = new MemoryEngagementStore();
	});

	it('validates post UUIDs, comment bodies, and subscriber emails', () => {
		expect(isValidPostId(POST_ID)).toBe(true);
		expect(isValidPostId('not-a-uuid')).toBe(false);

		expect(validateCommentBody('  Hello world\r\nline 2  ')).toBe('Hello world\nline 2');
		expect(validateCommentBody('   ')).toBeNull();
		expect(validateCommentBody('x'.repeat(2001))).toBeNull();

		expect(isValidEmail(' Reader@Example.COM ')).toBe('reader@example.com');
		expect(isValidEmail('invalid-email')).toBeNull();
	});

	it('toggles likes per actor and increments views cleanly', async () => {
		const first = await store.toggleLike(POST_ID, 'anon:abc');
		expect(first).toEqual({ likes: 1, liked: true });

		const other = await store.toggleLike(POST_ID, `user:${READER.id}`);
		expect(other).toEqual({ likes: 2, liked: true });

		const unliked = await store.toggleLike(POST_ID, 'anon:abc');
		expect(unliked).toEqual({ likes: 1, liked: false });

		const v1 = await store.incrementView(POST_ID);
		const v2 = await store.incrementView(POST_ID);
		expect(v1.views).toBe(1);
		expect(v2.views).toBe(2);

		const eng = await store.getPostEngagement(POST_ID, `user:${READER.id}`);
		expect(eng.likes).toBe(1);
		expect(eng.views).toBe(2);
		expect(eng.liked).toBe(true);
	});

	it('supports 1-level comment replies and enforces author-or-owner deletion', async () => {
		const parent = await store.addComment(POST_ID, READER, 'Great analysis!', null);
		const reply = await store.addComment(POST_ID, OWNER, 'Thanks for reading.', parent.id);
		expect(reply.parentId).toBe(parent.id);

		// Another non-owner cannot delete Gabriel's or someone else's comment
		const unauthorized = await store.deleteComment(POST_ID, reply.id, READER);
		expect(unauthorized).toEqual({ deleted: false, forbidden: true });

		// Author can delete their own comment; owner can delete any comment (plus child replies)
		const deletedByOwner = await store.deleteComment(POST_ID, parent.id, OWNER);
		expect(deletedByOwner).toEqual({ deleted: true });

		const summary = await store.getSummary();
		expect(summary[POST_ID]).toEqual({ likes: 0, views: 0, commentsCount: 0 });
	});

	it('deduplicates email subscriptions', async () => {
		expect(await store.subscribe('ada@example.com')).toEqual({
			ok: true,
			alreadySubscribed: false
		});
		expect(await store.subscribe('ada@example.com')).toEqual({
			ok: true,
			alreadySubscribed: true
		});
	});
});
