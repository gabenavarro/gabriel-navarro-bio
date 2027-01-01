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
	const clientId = process.env.GITHUB_CLIENT_ID?.trim();
	if (!providers.github || !clientId) {
		error(503, 'GitHub sign-in is not configured');
	}

	const returnTo = sanitizeReturnTo(url.searchParams.get('returnTo'), '/blogs');
	const stateObj = createOAuthStateToken(returnTo);
	if (!stateObj) {
		error(503, 'Session signing is not configured');
	}

	setOAuthStateCookie(cookies, stateObj.token, url.protocol === 'https:');

	const params = new URLSearchParams({
		client_id: clientId,
		redirect_uri: `${url.origin}/auth/github/callback`,
		scope: 'read:user',
		state: stateObj.nonce
	});

	redirect(302, `https://github.com/login/oauth/authorize?${params.toString()}`, {
		external: ['https://github.com']
	});
};
