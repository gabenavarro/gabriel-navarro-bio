import { isRedirect, redirect } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import {
	appendQueryParamPreservingHash,
	consumeOAuthStateCookie,
	isOwnerAccount,
	setSessionCookie
} from '#lib/server/auth.js';

export const prerender = false;

interface GithubTokenResponse {
	access_token?: string;
	error?: string;
}

interface GithubUserResponse {
	id: number;
	login: string;
	name?: string | null;
	avatar_url?: string | null;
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

	if (!verified || !code) {
		redirectWithAuthError(returnTo, 'github_state');
	}

	const clientId = process.env.GITHUB_CLIENT_ID?.trim();
	const clientSecret = process.env.GITHUB_CLIENT_SECRET?.trim();
	if (!clientId || !clientSecret) {
		redirectWithAuthError(returnTo, 'github_unconfigured');
	}

	let accessToken: string | undefined;
	try {
		const tokenResp = await fetch('https://github.com/login/oauth/access_token', {
			method: 'POST',
			headers: {
				Accept: 'application/json',
				'Content-Type': 'application/json'
			},
			body: JSON.stringify({
				client_id: clientId,
				client_secret: clientSecret,
				code,
				redirect_uri: `${url.origin}/auth/github/callback`
			})
		});
		if (!tokenResp.ok) {
			redirectWithAuthError(returnTo, 'github_token');
		}
		const tokenJson = (await tokenResp.json()) as GithubTokenResponse;
		accessToken = tokenJson.access_token;
	} catch (err) {
		if (isRedirect(err)) throw err;
		redirectWithAuthError(returnTo, 'github_token');
	}

	if (!accessToken) {
		redirectWithAuthError(returnTo, 'github_token');
	}

	try {
		const userResp = await fetch('https://api.github.com/user', {
			headers: {
				Authorization: `Bearer ${accessToken}`,
				Accept: 'application/vnd.github+json',
				'User-Agent': 'gabriel-navarro-bio'
			}
		});
		if (!userResp.ok) {
			redirectWithAuthError(returnTo, 'github_profile');
		}
		const profile = (await userResp.json()) as GithubUserResponse;
		if (!profile?.id || !profile?.login) {
			redirectWithAuthError(returnTo, 'github_profile');
		}

		const stored = setSessionCookie(
			cookies,
			{
				id: `github:${profile.id}`,
				provider: 'github',
				name: profile.name?.trim() || profile.login,
				handle: `@${profile.login}`,
				avatarUrl: profile.avatar_url ?? '',
				isOwner: isOwnerAccount('github', profile.login)
			},
			secure
		);
		if (!stored) {
			redirectWithAuthError(returnTo, 'session_secret');
		}
	} catch (err) {
		if (isRedirect(err)) throw err;
		redirectWithAuthError(returnTo, 'github_profile');
	}

	redirect(302, returnTo);
};
