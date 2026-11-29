import { describe, expect, it } from 'vitest';
import { parseThemePreference, resolveTheme } from '#lib/theme-logic.js';

describe('theme preference resolution', () => {
	it('parses valid theme preferences and defaults invalid values to auto', () => {
		expect(parseThemePreference('light')).toBe('light');
		expect(parseThemePreference('dark')).toBe('dark');
		expect(parseThemePreference('auto')).toBe('auto');
		expect(parseThemePreference(null)).toBe('auto');
		expect(parseThemePreference(undefined)).toBe('auto');
		expect(parseThemePreference('sepia')).toBe('auto');
	});

	it('resolves auto from OS preference and respects explicit overrides', () => {
		expect(resolveTheme('auto', true)).toBe('dark');
		expect(resolveTheme('auto', false)).toBe('light');
		expect(resolveTheme('light', true)).toBe('light');
		expect(resolveTheme('dark', false)).toBe('dark');
	});
});
