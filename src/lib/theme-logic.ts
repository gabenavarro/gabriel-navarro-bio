export type ThemePreference = 'light' | 'dark' | 'auto';
export type ResolvedTheme = 'light' | 'dark';

export function parseThemePreference(raw: string | null | undefined): ThemePreference {
	if (raw === 'light' || raw === 'dark' || raw === 'auto') {
		return raw;
	}
	return 'auto';
}

export function resolveTheme(pref: ThemePreference, prefersDark: boolean): ResolvedTheme {
	if (pref === 'auto') {
		return prefersDark ? 'dark' : 'light';
	}
	return pref;
}
