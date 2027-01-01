import { defineEnvVars } from '@sveltejs/kit/env';

const optionalString = (value: string | undefined): string => (value ?? '').trim();
const optionalUrl = (value: string | undefined): string => (value ?? '').trim().replace(/\/+$/, '');
const optionalBool = (value: string | undefined): boolean =>
	['1', 'true', 'yes'].includes((value ?? '').trim().toLowerCase());
const optionalAppMode = (value: string | undefined): 'web' | 'studio' =>
	(value ?? '').trim().toLowerCase() === 'studio' ? 'studio' : 'web';
const optionalAppEnv = (value: string | undefined): 'production' | 'staging' | 'development' => {
	const v = (value ?? '').trim().toLowerCase();
	if (v === 'staging') return 'staging';
	if (v === 'development' || v === 'dev') return 'development';
	return 'production';
};

export const variables = defineEnvVars({
	APP_MODE: { schema: optionalAppMode },
	APP_ENV: { schema: optionalAppEnv },
	SITE_REQUIRE_OWNER_AUTH: { schema: optionalBool },
	OWNER_EMAIL: { schema: optionalString },
	OWNER_GOOGLE_SUB: { schema: optionalString },
	OWNER_GITHUB_LOGIN: { schema: optionalString },
	SESSION_EPOCH: { schema: optionalString },
	PUBLIC_ARTIFACTS_BUCKET: { schema: optionalString },
	PRIVATE_ARTIFACTS_BUCKET: { schema: optionalString },
	FIRESTORE_DATABASE_ID: { schema: optionalString },
	MATH_FUN_API_URL: { schema: optionalUrl },
	SHINING_FORCE_API_URL: { schema: optionalUrl }
});
