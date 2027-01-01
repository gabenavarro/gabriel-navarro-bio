import { error, redirect } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import {
	createOAuthStateToken,
	getConfiguredProviders,
	sanitizeReturnTo,
	setOAuthStateCookie
} from '#lib/server/auth.js';

export const prerender = false;

export const GET: RequestHandler = ({ url, cookies, setHeaders }) => {
	setHeaders({ 'Cache-Control': 'no-store' });

	const providers = getConfiguredProviders();
	const clientId = process.env.GOOGLE_CLIENT_ID?.trim();
	if (!providers.google || !clientId) {
		error(503, 'Google sign-in is not configured');
	}

	const returnTo = sanitizeReturnTo(url.searchParams.get('returnTo'), '/blogs');
	const stateObj = createOAuthStateToken(returnTo, undefined, Date.now(), { pkce: true });
	if (!stateObj || !stateObj.codeChallenge) {
		error(503, 'Session signing is not configured');
	}

	setOAuthStateCookie(cookies, stateObj.token, url.protocol === 'https:');

	const params = new URLSearchParams({
		client_id: clientId,
		redirect_uri: `${url.origin}/auth/google/callback`,
		response_type: 'code',
		scope: 'openid email profile',
		state: stateObj.nonce,
		code_challenge: stateObj.codeChallenge,
		code_challenge_method: 'S256',
		prompt: 'select_account'
	});

	redirect(302, `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`, {
		external: ['https://accounts.google.com']
	});
};
