import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { GET as robotsGet } from '../src/routes/robots.txt/+server.js';
import { GET as sitemapGet } from '../src/routes/sitemap.xml/+server.js';
import { GET as feedGet } from '../src/routes/feed.xml/+server.js';
import { GET as ogGet } from '../src/routes/og/[key].png/+server.js';
import { GET as summaryGet } from '../src/routes/api/engagement/summary/+server.js';
import { GET as postEngGet } from '../src/routes/api/posts/[id]/engagement/+server.js';
import { GET as healthGet } from '../src/routes/api/health/+server.js';
import { GET as adminHealthGet } from '../src/routes/api/admin/health/+server.js';
import { load as publicBlogLoad } from '../src/routes/blogs/slug/[slug]/+page.server.js';
import { load as legacyUuidLoad } from '../src/routes/blogs/[id]/+page.server.js';
import { load as publicProjectLoad } from '../src/routes/projects/[slug]/+page.server.js';
import { getAllPosts } from '#lib/server/blogs.js';
import { MemoryEngagementStore, setEngagementStoreForTest } from '#lib/server/engagement-store.js';
import {
	clearResponseCacheForTests,
	clearTokenCacheForTests,
	proxyServiceRequest,
	sanitizeProxyPath
} from '#lib/server/proxy.js';
import {
	MemoryVisibilityStore,
	resolveEffectiveVisibility,
	setVisibilityStoreForTest,
	VisibilityConflictError
} from '#lib/server/visibility.js';

describe('privacy regression & visibility isolation', () => {
	let visStore: MemoryVisibilityStore;
	let engStore: MemoryEngagementStore;
	const origEnv = {
		APP_MODE: process.env.APP_MODE,
		APP_ENV: process.env.APP_ENV,
		SITE_REQUIRE_OWNER_AUTH: process.env.SITE_REQUIRE_OWNER_AUTH,
		K_SERVICE: process.env.K_SERVICE
	};

	beforeEach(() => {
		visStore = new MemoryVisibilityStore();
		engStore = new MemoryEngagementStore();
		setVisibilityStoreForTest(visStore);
		setEngagementStoreForTest(engStore);
		clearTokenCacheForTests();
		clearResponseCacheForTests();
		delete process.env.APP_MODE;
		delete process.env.APP_ENV;
		delete process.env.SITE_REQUIRE_OWNER_AUTH;
		delete process.env.K_SERVICE;
	});

	afterEach(() => {
		setVisibilityStoreForTest(null);
		setEngagementStoreForTest(null);
		for (const [k, v] of Object.entries(origEnv)) {
			if (v === undefined) delete process.env[k];
			else process.env[k] = v;
		}
	});

	it('serves dynamic /robots.txt disallowing all on staging/studio and allowing public prod', async () => {
		const prodRes = await robotsGet({} as Parameters<typeof robotsGet>[0]);
		const prodTxt = await prodRes.text();
		expect(prodTxt).toContain('Allow: /');
		expect(prodTxt).toContain('Disallow: /studio/');
		expect(prodTxt).toContain('Disallow: /private/');

		process.env.APP_ENV = 'staging';
		const stagingRes = await robotsGet({} as Parameters<typeof robotsGet>[0]);
		expect(await stagingRes.text()).toBe('User-agent: *\nDisallow: /\n');
		expect(stagingRes.headers.get('cache-control')).toBe('no-store');

		process.env.APP_ENV = 'production';
		process.env.APP_MODE = 'studio';
		const studioRes = await robotsGet({} as Parameters<typeof robotsGet>[0]);
		expect(await studioRes.text()).toBe('User-agent: *\nDisallow: /\n');
	});

	it('never leaks draft/private posts in sitemap, feed, OG, summary, or public routes even for owner sessions', async () => {
		const all = await getAllPosts({ includeDisabled: true });
		const draft = all.find((p) => p.disabled);
		const published = all.find((p) => !p.disabled);
		expect(draft).toBeDefined();
		expect(published).toBeDefined();

		// Also demote one published post via force_private kill-switch
		await visStore.setVisibility({
			kind: 'blog',
			slug: published!.slug,
			postId: published!.id,
			mode: 'force_private',
			expectedVersion: 0,
			actorEmail: 'gchinonavarro@gmail.com'
		});

		const ownerLocals = { isVaultOwner: true, user: { id: 'google:1', isOwner: true } };

		const sitemapXml = await (
			await sitemapGet({ locals: ownerLocals } as unknown as Parameters<typeof sitemapGet>[0])
		).text();
		expect(sitemapXml).not.toContain(draft!.slug);
		expect(sitemapXml).not.toContain(published!.slug);

		const feedXml = await (
			await feedGet({ locals: ownerLocals } as unknown as Parameters<typeof feedGet>[0])
		).text();
		expect(feedXml).not.toContain(draft!.slug);
		expect(feedXml).not.toContain(published!.slug);

		// OG returns 404 no-store for draft & force_private posts
		const setHeaders = vi.fn();
		await expect(
			ogGet({
				params: { key: `blog-${draft!.slug}` },
				locals: ownerLocals,
				setHeaders
			} as unknown as Parameters<typeof ogGet>[0])
		).rejects.toMatchObject({ status: 404 });
		expect(setHeaders).toHaveBeenCalledWith({ 'Cache-Control': 'no-store' });

		// Engagement summary filters out non-public IDs
		await engStore.incrementView(draft!.id);
		await engStore.incrementView(published!.id);
		const summaryJson = (await (
			await summaryGet({ locals: ownerLocals } as unknown as Parameters<typeof summaryGet>[0])
		).json()) as Record<string, unknown>;
		expect(summaryJson[draft!.id]).toBeUndefined();
		expect(summaryJson[published!.id]).toBeUndefined();

		// Direct engagement endpoint returns uniform 404
		const draftEngRes = await postEngGet({
			params: { id: draft!.id },
			locals: { user: null, isVaultOwner: false, sessionIat: null },
			cookies: {
				get: vi.fn(),
				set: vi.fn(),
				delete: vi.fn(),
				getAll: vi.fn(() => []),
				serialize: vi.fn(),
				parse: vi.fn()
			},
			url: new URL('https://gabriel.navarro.bio/api/posts/' + draft!.id + '/engagement')
		} as unknown as Parameters<typeof postEngGet>[0]);
		expect(draftEngRes.status).toBe(404);

		// Public blog, UUID redirect, and project routes return uniform 404 for non-public items
		await expect(
			publicBlogLoad({ params: { slug: draft!.slug } } as unknown as Parameters<
				typeof publicBlogLoad
			>[0])
		).rejects.toMatchObject({ status: 404 });

		await expect(
			legacyUuidLoad({ params: { id: published!.id } } as unknown as Parameters<
				typeof legacyUuidLoad
			>[0])
		).rejects.toMatchObject({ status: 404 });

		await expect(
			publicProjectLoad({ params: { slug: 'synthetic-private-project' } } as unknown as Parameters<
				typeof publicProjectLoad
			>[0])
		).rejects.toMatchObject({ status: 404 });
	});

	it('keeps public /api/health minimal and gates /api/admin/health', async () => {
		const pub = await healthGet({} as Parameters<typeof healthGet>[0]);
		expect(await pub.json()).toEqual({ status: 'ok' });

		const unauthAdmin = await adminHealthGet({
			locals: { user: null, isVaultOwner: false, sessionIat: null }
		} as unknown as Parameters<typeof adminHealthGet>[0]);
		expect(unauthAdmin.status).toBe(401);
	});

	it('enforces fail-closed visibility, CAS conflict detection, and audit logging', async () => {
		expect(resolveEffectiveVisibility('private', null)).toBe('private');
		expect(resolveEffectiveVisibility('public', null)).toBe('public');

		const doc1 = await visStore.setVisibility({
			kind: 'project',
			slug: 'alpha-sample',
			mode: 'force_public',
			expectedVersion: 0,
			actorEmail: 'gchinonavarro@gmail.com',
			note: 'initial launch'
		});
		expect(doc1.version).toBe(1);
		expect(resolveEffectiveVisibility('private', doc1)).toBe('public');

		await expect(
			visStore.setVisibility({
				kind: 'project',
				slug: 'alpha-sample',
				mode: 'force_private',
				expectedVersion: 0,
				actorEmail: 'gchinonavarro@gmail.com'
			})
		).rejects.toBeInstanceOf(VisibilityConflictError);

		const audit = await visStore.listAuditLog();
		expect(audit).toHaveLength(1);
		expect(audit[0]?.fromMode).toBe('inherit');
		expect(audit[0]?.toMode).toBe('force_public');
	});

	it('enforces auth, cache partitioning, traversal protection, and OIDC retry in proxy.ts', async () => {
		expect(sanitizeProxyPath('../secret')).toBeNull();
		expect(sanitizeProxyPath('foo/%2e%2e/bar')).toBeNull();
		expect(sanitizeProxyPath('items/list')).toBe('items/list');

		const fetcher = vi.fn();

		// Unauthenticated private call rejected BEFORE calling upstream or metadata server
		const denied = await proxyServiceRequest({
			serviceName: 'sample',
			serviceUrl: 'https://sample-api.run.app',
			access: 'private',
			isAuthenticatedOwner: false,
			method: 'GET',
			path: 'items',
			url: new URL('https://gabriel.navarro.bio/api/sample/items'),
			request: new Request('https://gabriel.navarro.bio/api/sample/items'),
			fetcher
		});
		expect(denied.status).toBe(401);
		expect(fetcher).not.toHaveBeenCalled();

		// Unconfigured URL returns 503
		const unconf = await proxyServiceRequest({
			serviceName: 'sample',
			serviceUrl: '',
			access: 'public',
			isAuthenticatedOwner: false,
			method: 'GET',
			path: 'items',
			url: new URL('https://gabriel.navarro.bio/api/sample/items'),
			request: new Request('https://gabriel.navarro.bio/api/sample/items'),
			fetcher
		});
		expect(unconf.status).toBe(503);

		// Cloud Run OIDC mint + retry once on 401 + public GET cache hit + private cache bypass
		process.env.K_SERVICE = 'spotlight-web';
		let tokenCalls = 0;
		let apiCalls = 0;
		const cloudFetcher = vi.fn((input: RequestInfo | URL) => {
			const href =
				typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
			if (href.startsWith('http://metadata.google.internal')) {
				tokenCalls += 1;
				return Promise.resolve(new Response(`tok-${tokenCalls}`, { status: 200 }));
			}
			apiCalls += 1;
			if (apiCalls === 1) {
				return Promise.resolve(new Response('unauthorized', { status: 401 }));
			}
			return Promise.resolve(
				new Response(JSON.stringify({ ok: true, apiCalls }), {
					status: 200,
					headers: { 'content-type': 'application/json' }
				})
			);
		});

		const firstPub = await proxyServiceRequest({
			serviceName: 'sample',
			serviceUrl: 'https://sample-api.run.app',
			access: 'public',
			isAuthenticatedOwner: false,
			method: 'GET',
			path: 'items',
			url: new URL('https://gabriel.navarro.bio/api/sample/items'),
			request: new Request('https://gabriel.navarro.bio/api/sample/items'),
			fetcher: cloudFetcher
		});
		expect(firstPub.status).toBe(200);
		expect(tokenCalls).toBe(2); // Initial mint + refresh after 401

		// Second public GET hits cache (no extra upstream API call)
		const cachedPub = await proxyServiceRequest({
			serviceName: 'sample',
			serviceUrl: 'https://sample-api.run.app',
			access: 'public',
			isAuthenticatedOwner: false,
			method: 'GET',
			path: 'items',
			url: new URL('https://gabriel.navarro.bio/api/sample/items'),
			request: new Request('https://gabriel.navarro.bio/api/sample/items'),
			fetcher: cloudFetcher
		});
		expect(cachedPub.headers.get('x-spotlight-proxy-cache')).toBe('hit');
		expect(apiCalls).toBe(2);

		// Private GET never uses cache and sets private, no-store
		const priv = await proxyServiceRequest({
			serviceName: 'sample',
			serviceUrl: 'https://sample-api.run.app',
			access: 'private',
			isAuthenticatedOwner: true,
			method: 'GET',
			path: 'items',
			url: new URL('https://studio.navarro.bio/api/sample/items'),
			request: new Request('https://studio.navarro.bio/api/sample/items'),
			fetcher: cloudFetcher
		});
		expect(priv.status).toBe(200);
		expect(priv.headers.get('cache-control')).toBe('private, no-store, max-age=0');
		expect(apiCalls).toBe(3);

		// Timeout returns 504
		const timeoutRes = await proxyServiceRequest({
			serviceName: 'sample',
			serviceUrl: 'https://sample-api.run.app',
			access: 'public',
			isAuthenticatedOwner: false,
			method: 'GET',
			path: 'slow',
			url: new URL('https://gabriel.navarro.bio/api/sample/slow'),
			request: new Request('https://gabriel.navarro.bio/api/sample/slow'),
			fetcher: vi.fn(() => Promise.reject(new DOMException('timed out', 'TimeoutError')))
		});
		expect(timeoutRes.status).toBe(504);
	});
});
