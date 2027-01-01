import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { POST as subscribePost } from '../src/routes/api/subscribe/+server.js';
import { load as confirmLoad } from '../src/routes/subscribe/confirm/+page.server.js';
import { load as unsubscribeLoad } from '../src/routes/subscribe/unsubscribe/+page.server.js';
import { POST as unsubscribePost } from '../src/routes/subscribe/unsubscribe/+server.js';
import { isCsrfRequestForbidden } from '#lib/server/csrf.js';
import { MemoryEngagementStore, setEngagementStoreForTest } from '#lib/server/engagement-store.js';
import {
	buildConfirmationEmail,
	setMailSenderForTest,
	type ConfirmationEmailParams
} from '#lib/server/mailer.js';
import { resetRateLimitsForTest } from '#lib/server/rate-limit.js';
import {
	CONFIRM_TOKEN_TTL_MS,
	createSubscriptionToken,
	verifySubscriptionToken
} from '#lib/server/subscription-tokens.js';

const TEST_SECRET = 'subscription-test-session-secret-012345';

describe('subscription tokens, mailer, routes, and CSRF guard', () => {
	let store: MemoryEngagementStore;
	const origEnv = {
		SESSION_SECRET: process.env.SESSION_SECRET,
		SMTP_PASS: process.env.SMTP_PASS,
		ORIGIN: process.env.ORIGIN
	};

	beforeEach(() => {
		store = new MemoryEngagementStore();
		setEngagementStoreForTest(store);
		setMailSenderForTest(null);
		resetRateLimitsForTest();
		process.env.SESSION_SECRET = TEST_SECRET;
		delete process.env.SMTP_PASS;
		process.env.ORIGIN = 'https://gabriel.navarro.bio';
	});

	afterEach(() => {
		setEngagementStoreForTest(null);
		setMailSenderForTest(null);
		resetRateLimitsForTest();
		for (const [k, v] of Object.entries(origEnv)) {
			if (v === undefined) delete process.env[k];
			else process.env[k] = v;
		}
	});

	it('creates and verifies domain-separated confirmation and unsubscribe tokens', () => {
		const now = 1_700_000_000_000;
		const confirmToken = createSubscriptionToken('confirm', 'Ada@Example.COM', TEST_SECRET, now);
		const unsubToken = createSubscriptionToken('unsubscribe', 'Ada@Example.COM', TEST_SECRET, now);

		expect(confirmToken).not.toBeNull();
		expect(unsubToken).not.toBeNull();

		expect(verifySubscriptionToken(confirmToken, 'confirm', TEST_SECRET, now + 1_000)).toEqual({
			email: 'ada@example.com'
		});
		// Expired confirmation rejected
		expect(
			verifySubscriptionToken(confirmToken, 'confirm', TEST_SECRET, now + CONFIRM_TOKEN_TTL_MS + 1)
		).toBeNull();

		// Cross-action tokens rejected
		expect(verifySubscriptionToken(unsubToken, 'confirm', TEST_SECRET, now + 1_000)).toBeNull();
		expect(
			verifySubscriptionToken(confirmToken, 'unsubscribe', TEST_SECRET, now + 1_000)
		).toBeNull();

		// Tampered or wrong secret rejected
		const tampered = `${confirmToken?.slice(0, -4)}xxxx`;
		expect(verifySubscriptionToken(tampered, 'confirm', TEST_SECRET, now + 1_000)).toBeNull();
		expect(
			verifySubscriptionToken(confirmToken, 'confirm', 'other-secret-0123456789', now + 1_000)
		).toBeNull();

		// Unsubscribe links remain valid long-term
		expect(
			verifySubscriptionToken(
				unsubToken,
				'unsubscribe',
				TEST_SECRET,
				now + 1000 * 60 * 60 * 24 * 180
			)
		).toEqual({
			email: 'ada@example.com'
		});

		expect(createSubscriptionToken('confirm', 'not-an-email', TEST_SECRET, now)).toBeNull();
	});

	it('builds confirmation emails with RFC 8058 headers, escaped HTML links, and zero em-dashes', () => {
		const built = buildConfirmationEmail({
			to: 'reader@example.com',
			confirmUrl: 'https://gabriel.navarro.bio/subscribe/confirm?token=abc&v=1',
			unsubscribeUrl: 'https://gabriel.navarro.bio/subscribe/unsubscribe?token=xyz&v=1'
		});

		expect(built.subject).toBe('Confirm your subscription to Gabriel Navarro');
		expect(built.headers['List-Unsubscribe']).toBe(
			'<https://gabriel.navarro.bio/subscribe/unsubscribe?token=xyz&v=1>'
		);
		expect(built.headers['List-Unsubscribe-Post']).toBe('List-Unsubscribe=One-Click');
		expect(built.text).toContain('https://gabriel.navarro.bio/subscribe/confirm?token=abc&v=1');
		expect(built.text).toContain('https://gabriel.navarro.bio/subscribe/unsubscribe?token=xyz&v=1');
		expect(built.html).toContain('https://gabriel.navarro.bio/subscribe/confirm?token=abc&amp;v=1');
		expect(built.html).toContain(
			'https://gabriel.navarro.bio/subscribe/unsubscribe?token=xyz&amp;v=1'
		);
		expect(built.subject).not.toContain('—');
		expect(built.text).not.toContain('—');
		expect(built.html).not.toContain('—');
	});

	it('handles POST /api/subscribe across SMTP unset, active deduplication, SMTP send, and failure', async () => {
		const sent: ConfirmationEmailParams[] = [];
		setMailSenderForTest((params) => {
			sent.push(params);
			return Promise.resolve();
		});

		// Silent honeypot
		const botReq = new Request('https://gabriel.navarro.bio/api/subscribe', {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify({ email: 'bot@example.com', website: 'https://spam.invalid' })
		});
		const botRes = await subscribePost({
			request: botReq,
			url: new URL(botReq.url),
			getClientAddress: () => '198.51.100.1'
		} as unknown as Parameters<typeof subscribePost>[0]);
		expect(botRes.status).toBe(200);
		expect(await botRes.json()).toEqual({ ok: true });
		expect(store.getSubscriber('bot@example.com')).toBeNull();

		// SMTP_PASS unset falls back cleanly to pending without invoking mailer
		const fallbackReq = new Request('https://gabriel.navarro.bio/api/subscribe', {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify({ email: 'pending@example.com' })
		});
		const fallbackRes = await subscribePost({
			request: fallbackReq,
			url: new URL(fallbackReq.url),
			getClientAddress: () => '198.51.100.2'
		} as unknown as Parameters<typeof subscribePost>[0]);
		expect(fallbackRes.status).toBe(200);
		expect(await fallbackRes.json()).toEqual({
			ok: true,
			status: 'pending',
			alreadySubscribed: false,
			confirmationSent: false
		});
		expect(sent).toHaveLength(0);

		// With SMTP_PASS configured, confirmation email is sent with valid signed URLs
		process.env.SMTP_PASS = 'app-password-for-test';
		const sendReq = new Request('https://gabriel.navarro.bio/api/subscribe', {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify({ email: 'Ada@Example.COM' })
		});
		const sendRes = await subscribePost({
			request: sendReq,
			url: new URL(sendReq.url),
			getClientAddress: () => '198.51.100.3'
		} as unknown as Parameters<typeof subscribePost>[0]);
		expect(sendRes.status).toBe(200);
		expect(await sendRes.json()).toEqual({
			ok: true,
			status: 'pending',
			alreadySubscribed: false,
			confirmationSent: true
		});
		expect(sent).toHaveLength(1);
		expect(sent[0]?.to).toBe('ada@example.com');

		// Confirm using the exact URL delivered in the email
		const deliveredConfirmUrl = sent[0]?.confirmUrl ?? '';
		expect(deliveredConfirmUrl).toContain('/subscribe/confirm?token=');
		const confirmUrl = new URL(deliveredConfirmUrl);
		const setHeadersConfirm = vi.fn();
		const confirmData = await confirmLoad({
			url: confirmUrl,
			setHeaders: setHeadersConfirm
		} as unknown as Parameters<typeof confirmLoad>[0]);
		expect(setHeadersConfirm).toHaveBeenCalledWith({ 'Cache-Control': 'no-store' });
		expect(confirmData).toEqual({ state: 'confirmed', email: 'ada@example.com' });

		// Subsequent subscribe sees active status and does NOT resend mail
		const activeReq = new Request('https://gabriel.navarro.bio/api/subscribe', {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify({ email: 'ada@example.com' })
		});
		const activeRes = await subscribePost({
			request: activeReq,
			url: new URL(activeReq.url),
			getClientAddress: () => '198.51.100.4'
		} as unknown as Parameters<typeof subscribePost>[0]);
		expect(activeRes.status).toBe(200);
		expect(await activeRes.json()).toEqual({
			ok: true,
			status: 'active',
			alreadySubscribed: true,
			confirmationSent: false
		});
		expect(sent).toHaveLength(1);

		// Mailer error surfaces 503
		setMailSenderForTest(() => Promise.reject(new Error('SMTP down')));
		const failReq = new Request('https://gabriel.navarro.bio/api/subscribe', {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify({ email: 'broken@example.com' })
		});
		const failRes = await subscribePost({
			request: failReq,
			url: new URL(failReq.url),
			getClientAddress: () => '198.51.100.5'
		} as unknown as Parameters<typeof subscribePost>[0]);
		expect(failRes.status).toBe(503);
	});

	it('handles confirm invalid/unsubscribed states and GET + RFC 8058 POST unsubscribe routes', async () => {
		const setHeaders = vi.fn();

		expect(
			await confirmLoad({
				url: new URL('https://gabriel.navarro.bio/subscribe/confirm?token=bad'),
				setHeaders
			} as unknown as Parameters<typeof confirmLoad>[0])
		).toEqual({ state: 'invalid' });
		expect(setHeaders).toHaveBeenCalledWith({ 'Cache-Control': 'no-store' });

		// Unsubscribe invalid GET + invalid POST
		expect(
			await unsubscribeLoad({
				url: new URL('https://gabriel.navarro.bio/subscribe/unsubscribe?token=bad'),
				setHeaders
			} as unknown as Parameters<typeof unsubscribeLoad>[0])
		).toEqual({ state: 'invalid' });

		const badPostRes = await unsubscribePost({
			url: new URL('https://gabriel.navarro.bio/subscribe/unsubscribe?token=bad')
		} as unknown as Parameters<typeof unsubscribePost>[0]);
		expect(badPostRes.status).toBe(400);
		expect(badPostRes.headers.get('cache-control')).toBe('no-store');

		// Seed active subscriber then test RFC 8058 POST unsubscribe
		await store.subscribe('oneclick@example.com');
		await store.confirmSubscription('oneclick@example.com');
		const unsubTok = createSubscriptionToken('unsubscribe', 'oneclick@example.com');
		const confirmTok = createSubscriptionToken('confirm', 'oneclick@example.com');

		const postRes = await unsubscribePost({
			url: new URL(`https://gabriel.navarro.bio/subscribe/unsubscribe?token=${unsubTok}`)
		} as unknown as Parameters<typeof unsubscribePost>[0]);
		expect(postRes.status).toBe(200);
		expect(postRes.headers.get('cache-control')).toBe('no-store');
		expect(await postRes.json()).toEqual({ ok: true, status: 'unsubscribed' });
		expect(store.getSubscriber('oneclick@example.com')?.status).toBe('unsubscribed');

		// Stale confirm link returns unsubscribed state instead of re-activating
		expect(
			await confirmLoad({
				url: new URL(`https://gabriel.navarro.bio/subscribe/confirm?token=${confirmTok}`),
				setHeaders
			} as unknown as Parameters<typeof confirmLoad>[0])
		).toEqual({ state: 'unsubscribed', email: 'oneclick@example.com' });

		// GET unsubscribe page is idempotent and returns unsubscribed
		expect(
			await unsubscribeLoad({
				url: new URL(`https://gabriel.navarro.bio/subscribe/unsubscribe?token=${unsubTok}`),
				setHeaders
			} as unknown as Parameters<typeof unsubscribeLoad>[0])
		).toEqual({ state: 'unsubscribed', email: 'oneclick@example.com' });
	});

	it('enforces strict production CSRF protection across all mutating methods while allowing RFC 8058 unsubscribe', () => {
		const logoutUrl = new URL('https://gabriel.navarro.bio/auth/logout');
		const missingOriginLogout = new Request(logoutUrl, {
			method: 'POST',
			headers: { 'Content-Type': 'application/x-www-form-urlencoded' }
		});
		const crossOriginLogout = new Request(logoutUrl, {
			method: 'POST',
			headers: {
				Origin: 'https://evil.example',
				'Content-Type': 'application/x-www-form-urlencoded'
			}
		});
		const sameOriginLogout = new Request(logoutUrl, {
			method: 'POST',
			headers: {
				Origin: 'https://gabriel.navarro.bio',
				'Content-Type': 'application/x-www-form-urlencoded'
			}
		});
		const crossSiteFetch = new Request(logoutUrl, {
			method: 'POST',
			headers: {
				Origin: 'https://gabriel.navarro.bio',
				'Sec-Fetch-Site': 'cross-site',
				'Content-Type': 'application/json'
			}
		});

		expect(isCsrfRequestForbidden(missingOriginLogout, logoutUrl, true)).toBe(true);
		expect(isCsrfRequestForbidden(crossOriginLogout, logoutUrl, true)).toBe(true);
		expect(isCsrfRequestForbidden(crossSiteFetch, logoutUrl, true)).toBe(true);
		expect(isCsrfRequestForbidden(sameOriginLogout, logoutUrl, true)).toBe(false);
		expect(isCsrfRequestForbidden(missingOriginLogout, logoutUrl, false)).toBe(false);

		const subUrl = new URL('https://gabriel.navarro.bio/api/subscribe');
		const jsonSubscribeNoOrigin = new Request(subUrl, {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' }
		});
		const jsonSubscribeSameOrigin = new Request(subUrl, {
			method: 'POST',
			headers: {
				Origin: 'https://gabriel.navarro.bio',
				'Content-Type': 'application/json'
			}
		});
		expect(isCsrfRequestForbidden(jsonSubscribeNoOrigin, subUrl, true)).toBe(true);
		expect(isCsrfRequestForbidden(jsonSubscribeSameOrigin, subUrl, true)).toBe(false);

		const unsubUrl = new URL('https://gabriel.navarro.bio/subscribe/unsubscribe?token=abc');
		const rfc8058Unsub = new Request(unsubUrl, {
			method: 'POST',
			headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
			body: 'List-Unsubscribe=One-Click'
		});
		expect(isCsrfRequestForbidden(rfc8058Unsub, unsubUrl, true)).toBe(false);
	});
});
