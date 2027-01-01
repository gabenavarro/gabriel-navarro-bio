import { isRedirect, redirect } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import {
	appendQueryParamPreservingHash,
	consumeOAuthStateCookie,
	isOwnerAccount,
	setSessionCookie
} from '#lib/server/auth.js';

export const prerender = false;

interface GoogleTokenResponse {
	access_token?: string;
}

interface GoogleUserInfo {
	sub?: string;
	name?: string;
	email?: string;
	email_verified?: boolean;
	picture?: string;
}

function redirectWithAuthError(returnTo: string, code: string): never {
	redirect(302, appendQueryParamPreservingHash(returnTo, 'auth_error', code));
}

export const GET: RequestHandler = async ({ url, cookies, setHeaders }) => {
	setHeaders({ 'Cache-Control': 'no-store' });

	const state = url.searchParams.get('state');
	const code = url.searchParams.get('code');
	const secure = url.protocol === 'https:';

	const verified = consumeOAuthStateCookie(cookies, state, secure);
	const returnTo = verified?.returnTo ?? '/blogs';

	if (!verified || !code || !verified.codeVerifier) {
		redirectWithAuthError(returnTo, 'google_state');
	}

	const clientId = process.env.GOOGLE_CLIENT_ID?.trim();
	const clientSecret = process.env.GOOGLE_CLIENT_SECRET?.trim();
	if (!clientId || !clientSecret) {
		redirectWithAuthError(returnTo, 'google_unconfigured');
	}

	let accessToken: string | undefined;
	try {
		const tokenResp = await fetch('https://oauth2.googleapis.com/token', {
			method: 'POST',
			headers: {
				'Content-Type': 'application/x-www-form-urlencoded'
			},
			body: new URLSearchParams({
				code,
				client_id: clientId,
				client_secret: clientSecret,
				redirect_uri: `${url.origin}/auth/google/callback`,
				code_verifier: verified.codeVerifier,
				grant_type: 'authorization_code'
			})
		});
		if (!tokenResp.ok) {
			redirectWithAuthError(returnTo, 'google_token');
		}
		const tokenJson = (await tokenResp.json()) as GoogleTokenResponse;
		accessToken = tokenJson.access_token;
	} catch (err) {
		if (isRedirect(err)) throw err;
		redirectWithAuthError(returnTo, 'google_token');
	}

	if (!accessToken) {
		redirectWithAuthError(returnTo, 'google_token');
	}

	try {
		const infoResp = await fetch('https://openidconnect.googleapis.com/v1/userinfo', {
			headers: {
				Authorization: `Bearer ${accessToken}`
			}
		});
		if (!infoResp.ok) {
			redirectWithAuthError(returnTo, 'google_profile');
		}
		const profile = (await infoResp.json()) as GoogleUserInfo;
		if (!profile?.sub) {
			redirectWithAuthError(returnTo, 'google_profile');
		}

		const verifiedEmail = profile.email_verified ? profile.email?.trim() : '';
		const isOwner = Boolean(verifiedEmail && isOwnerAccount('google', verifiedEmail));

		const stored = setSessionCookie(
			cookies,
			{
				id: `google:${profile.sub}`,
				provider: 'google',
				name: profile.name?.trim() || 'Google Reader',
				handle: '',
				avatarUrl: profile.picture ?? '',
				isOwner
			},
			secure,
			{
				sub: profile.sub,
				email: verifiedEmail || undefined,
				emailVerified: profile.email_verified === true
			}
		);
		if (!stored) {
			redirectWithAuthError(returnTo, 'session_secret');
		}
	} catch (err) {
		if (isRedirect(err)) throw err;
		redirectWithAuthError(returnTo, 'google_profile');
	}

	redirect(302, returnTo);
};
