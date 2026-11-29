<script lang="ts">
	import { setThemePreference, themeState } from '#lib/theme.svelte.js';
	import type { ThemePreference } from '#lib/theme-logic.js';

	const MODES: Array<{ id: ThemePreference; label: string }> = [
		{ id: 'light', label: 'Light theme' },
		{ id: 'auto', label: 'Auto theme (follow system)' },
		{ id: 'dark', label: 'Dark theme' }
	];
</script>

<div class="theme-toggle" role="group" aria-label="Color theme">
	{#each MODES as mode (mode.id)}
		<button
			type="button"
			class="theme-toggle-btn"
			class:active={themeState.preference === mode.id}
			aria-label={mode.label}
			title={mode.label}
			aria-pressed={themeState.preference === mode.id}
			onclick={() => setThemePreference(mode.id)}
		>
			{#if mode.id === 'light'}
				<svg
					width="14"
					height="14"
					viewBox="0 0 24 24"
					fill="none"
					stroke="currentColor"
					stroke-width="2"
					stroke-linecap="round"
					stroke-linejoin="round"
					aria-hidden="true"
				>
					<circle cx="12" cy="12" r="4" />
					<path
						d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"
					/>
				</svg>
			{:else if mode.id === 'auto'}
				<svg
					width="14"
					height="14"
					viewBox="0 0 24 24"
					fill="none"
					stroke="currentColor"
					stroke-width="2"
					stroke-linecap="round"
					stroke-linejoin="round"
					aria-hidden="true"
				>
					<circle cx="12" cy="12" r="9" />
					<path d="M12 3a9 9 0 0 0 0 18Z" fill="currentColor" stroke="none" />
				</svg>
			{:else}
				<svg
					width="14"
					height="14"
					viewBox="0 0 24 24"
					fill="none"
					stroke="currentColor"
					stroke-width="2"
					stroke-linecap="round"
					stroke-linejoin="round"
					aria-hidden="true"
				>
					<path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
				</svg>
			{/if}
		</button>
	{/each}
</div>
