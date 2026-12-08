import { createSignedToken, resolveSessionSecret, verifySignedPayload } from '#lib/server/auth.js';
import { isValidEmail } from '#lib/server/engagement-store.js';

export type SubscriptionTokenAction = 'confirm' | 'unsubscribe';

export const CONFIRM_TOKEN_TTL_MS = 1000 * 60 * 60 * 48; // 48 hours

interface SubscriptionTokenPayload {
	act: SubscriptionTokenAction;
	email: string;
	exp?: number;
}

/**
 * Mint an HMAC-signed token for subscription confirmation (48h expiry) or
 * long-lived one-click unsubscribe links.
 */
export function createSubscriptionToken(
	action: SubscriptionTokenAction,
	email: string,
	overrideSecret?: string,
	nowMs = Date.now()
): string | null {
	const normalized = isValidEmail(email);
	if (!normalized) return null;

	const payload: SubscriptionTokenPayload =
		action === 'confirm'
			? { act: action, email: normalized, exp: nowMs + CONFIRM_TOKEN_TTL_MS }
			: { act: action, email: normalized };

	return createSignedToken(payload, overrideSecret);
}

/**
 * Verify a signed subscription action token using constant-time HMAC comparison.
 */
export function verifySubscriptionToken(
	token: string | null | undefined,
	expectedAction: SubscriptionTokenAction,
	overrideSecret?: string,
	nowMs = Date.now()
): { email: string } | null {
	if (!token) return null;
	const secret = resolveSessionSecret(overrideSecret);
	const payload = verifySignedPayload<SubscriptionTokenPayload>(token, secret);
	if (!payload || payload.act !== expectedAction) {
		return null;
	}

	const normalized = isValidEmail(payload.email);
	if (!normalized) {
		return null;
	}

	if (expectedAction === 'confirm') {
		if (typeof payload.exp !== 'number' || payload.exp <= nowMs) {
			return null;
		}
	} else if (payload.exp !== undefined) {
		if (typeof payload.exp !== 'number' || payload.exp <= nowMs) {
			return null;
		}
	}

	return { email: normalized };
}
