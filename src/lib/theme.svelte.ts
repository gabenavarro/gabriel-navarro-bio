import {
	parseThemePreference,
	resolveTheme,
	type ResolvedTheme,
	type ThemePreference
} from '#lib/theme-logic.js';

let preference = $state<ThemePreference>('auto');
let resolved = $state<ResolvedTheme>('light');

function applyDomTheme(pref: ThemePreference, res: ResolvedTheme): void {
	if (typeof document === 'undefined') return;
	document.documentElement.dataset.theme = res;
	document.documentElement.dataset.themePreference = pref;
}

function getOsPrefersDark(): boolean {
	if (typeof window === 'undefined') return false;
	return window.matchMedia('(prefers-color-scheme: dark)').matches;
}

export const themeState = {
	get preference(): ThemePreference {
		return preference;
	},
	get resolved(): ResolvedTheme {
		return resolved;
	}
};

export function setThemePreference(next: ThemePreference): void {
	preference = next;
	resolved = resolveTheme(next, getOsPrefersDark());
	try {
		localStorage.setItem('theme', next);
	} catch {
		// Ignore storage restrictions in private contexts
	}
	applyDomTheme(preference, resolved);
}

export function initThemeListener(): () => void {
	if (typeof window === 'undefined') {
		return () => {};
	}

	let stored: string | null;
	try {
		stored = localStorage.getItem('theme');
	} catch {
		stored = null;
	}

	preference = parseThemePreference(stored);
	const mql = window.matchMedia('(prefers-color-scheme: dark)');
	resolved = resolveTheme(preference, mql.matches);
	applyDomTheme(preference, resolved);

	const onMediaChange = (event: MediaQueryListEvent) => {
		if (preference === 'auto') {
			resolved = resolveTheme('auto', event.matches);
			applyDomTheme(preference, resolved);
		}
	};

	const onStorage = (event: StorageEvent) => {
		if (event.key === 'theme') {
			preference = parseThemePreference(event.newValue);
			resolved = resolveTheme(preference, mql.matches);
			applyDomTheme(preference, resolved);
		}
	};

	mql.addEventListener('change', onMediaChange);
	window.addEventListener('storage', onStorage);

	return () => {
		mql.removeEventListener('change', onMediaChange);
		window.removeEventListener('storage', onStorage);
	};
}
