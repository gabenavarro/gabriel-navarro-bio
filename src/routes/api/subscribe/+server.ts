import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { getEngagementStore, isValidEmail } from '#lib/server/engagement-store.js';
import { isSmtpConfigured, sendConfirmationEmail } from '#lib/server/mailer.js';
import { checkRateLimit, resolveClientIp } from '#lib/server/rate-limit.js';
import { createSubscriptionToken } from '#lib/server/subscription-tokens.js';

export const prerender = false;

let warnedMissingSmtp = false;

export const POST: RequestHandler = async ({ request, url, getClientAddress }) => {
	const ip = resolveClientIp(request, getClientAddress);

	const rate = checkRateLimit(`subscribe:${ip}`, 5, 300_000);
	if (!rate.allowed) {
		return json(
			{ error: 'Too many attempts. Please try again later.' },
			{ status: 429, headers: { 'Retry-After': String(rate.retryAfterSeconds) } }
		);
	}

	let payload: { email?: unknown; website?: unknown };
	try {
		payload = (await request.json()) as { email?: unknown; website?: unknown };
	} catch {
		return json({ error: 'Invalid JSON request body' }, { status: 400 });
	}

	// Silent honeypot for naive bots
	if (typeof payload.website === 'string' && payload.website.trim().length > 0) {
		return json({ ok: true });
	}

	const email = isValidEmail(payload.email);
	if (!email) {
		return json({ error: 'Please enter a valid email address.' }, { status: 400 });
	}

	let result;
	try {
		result = await getEngagementStore().subscribe(email);
	} catch (err) {
		console.error('[subscribe] Failed to save subscriber:', err);
		return json({ error: 'Subscription service temporarily unavailable.' }, { status: 503 });
	}

	if (result.alreadySubscribed) {
		return json({
			ok: true,
			status: 'active',
			alreadySubscribed: true,
			confirmationSent: false
		});
	}

	if (!isSmtpConfigured()) {
		if (!warnedMissingSmtp) {
			warnedMissingSmtp = true;
			console.warn(
				'[subscribe] SMTP_PASS not configured; saved pending subscriber without sending confirmation email.'
			);
		}
		return json({
			ok: true,
			status: 'pending',
			alreadySubscribed: false,
			confirmationSent: false
		});
	}

	const confirmToken = createSubscriptionToken('confirm', email);
	const unsubscribeToken = createSubscriptionToken('unsubscribe', email);
	if (!confirmToken || !unsubscribeToken) {
		console.error('[subscribe] Failed to sign subscription confirmation tokens.');
		return json(
			{ error: 'Subscription confirmation is temporarily unavailable.' },
			{ status: 503 }
		);
	}

	const origin = (process.env.ORIGIN?.trim() || url.origin).replace(/\/$/, '');
	const confirmUrl = `${origin}/subscribe/confirm?token=${encodeURIComponent(confirmToken)}`;
	const unsubscribeUrl = `${origin}/subscribe/unsubscribe?token=${encodeURIComponent(unsubscribeToken)}`;

	try {
		await sendConfirmationEmail({ to: email, confirmUrl, unsubscribeUrl });
		return json({
			ok: true,
			status: 'pending',
			alreadySubscribed: false,
			confirmationSent: true
		});
	} catch (err) {
		console.error('[subscribe] Failed to send confirmation email:', err);
		return json({ error: 'Subscription service temporarily unavailable.' }, { status: 503 });
	}
};
