<script lang="ts">
	import { page } from '$app/state';
	import ThemeToggle from '#lib/components/ThemeToggle.svelte';
	import { NAV_LINKS } from '#lib/data/site.js';
	import { readingContext } from '#lib/stores/reading-context.svelte.js';
	import { uiModalStore } from '#lib/stores/ui-modals.svelte.js';
	import { observeSentinel } from '#lib/utils/sticky-sentinel.js';

	let { isVaultOwner = false }: { isVaultOwner?: boolean } = $props();

	let menuOpen = $state(false);
	let scrolled = $state(false);
	let toggleBtnEl: HTMLButtonElement | undefined = $state();
	let topSentinelEl: HTMLDivElement | undefined = $state();

	$effect(() => {
		if (!topSentinelEl) return;
		return observeSentinel(topSentinelEl, {
			onChange: (isIntersecting) => {
				scrolled = !isIntersecting;
			}
		});
	});

	function isActive(href: string): boolean {
		const path = page.url.pathname;
		if (href === '/blogs' && path.startsWith('/blogs')) return true;
		if (href === '/projects' && path.startsWith('/projects')) return true;
		return path === href;
	}

	function closeMenu() {
		menuOpen = false;
	}

	function handleWindowKeydown(event: KeyboardEvent) {
		if (event.key === 'Escape' && menuOpen) {
			menuOpen = false;
			toggleBtnEl?.focus();
		}
	}

	function scrollTopSmooth() {
		const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
		window.scrollTo({ top: 0, behavior: reduced ? 'auto' : 'smooth' });
	}
</script>

<svelte:window onkeydown={handleWindowKeydown} />

<div bind:this={topSentinelEl} aria-hidden="true" class="pointer-events-none h-px w-full"></div>

<header class={['factory-nav print:hidden', { scrolled }]}>
	<nav class="factory-container factory-nav-inner" aria-label="Primary navigation">
		<a href="/" class="factory-brand" onclick={closeMenu}>Gabriel Navarro</a>

		{#if readingContext.showHeaderContext && readingContext.articleTitle}
			<button
				type="button"
				class="nav-context"
				title="Scroll to top of article"
				onclick={scrollTopSmooth}
			>
				<span aria-hidden="true">/</span>
				<span class="nav-context-title">{readingContext.articleTitle}</span>
				{#if readingContext.activeSectionTitle}
					<span aria-hidden="true">·</span>
					<span class="nav-context-section">{readingContext.activeSectionTitle}</span>
				{/if}
			</button>
		{/if}

		<div id="primary-nav-links" class={['factory-nav-links', { open: menuOpen }]}>
			{#each NAV_LINKS as link (link.href)}
				<a
					href={link.href}
					class={['factory-nav-link', { active: isActive(link.href) }]}
					aria-current={isActive(link.href) ? 'page' : undefined}
					onclick={closeMenu}
				>
					{link.label}
				</a>
			{/each}
			{#if isVaultOwner}
				<a href="/studio" class="studio-nav-pill" onclick={closeMenu}>STUDIO</a>
			{/if}
		</div>

		<div class="factory-nav-controls">
			<button
				type="button"
				class="cmd-k-trigger"
				aria-label="Open command palette"
				onclick={() => uiModalStore.openCommandPalette()}
			>
				<svg
					width="14"
					height="14"
					viewBox="0 0 24 24"
					fill="none"
					stroke="currentColor"
					stroke-width="2"
					aria-hidden="true"
				>
					<circle cx="11" cy="11" r="7" />
					<path stroke-linecap="round" d="m20 20-3.5-3.5" />
				</svg>
				<span class="kbd-hint hidden md:inline">⌘K</span>
			</button>

			<ThemeToggle />

			<button
				bind:this={toggleBtnEl}
				type="button"
				class="factory-nav-toggle min-h-11 min-w-11"
				aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
				aria-expanded={menuOpen}
				aria-controls="primary-nav-links"
				onclick={() => (menuOpen = !menuOpen)}
			>
				<svg
					class="h-5 w-5"
					viewBox="0 0 24 24"
					fill="none"
					stroke="currentColor"
					stroke-width="2"
					aria-hidden="true"
				>
					{#if menuOpen}
						<path stroke-linecap="round" stroke-linejoin="round" d="M6 18L18 6M6 6l12 12" />
					{:else}
						<path stroke-linecap="round" stroke-linejoin="round" d="M4 6h16M4 12h16M4 18h16" />
					{/if}
				</svg>
			</button>
		</div>
	</nav>

	{#if readingContext.articleTitle}
		<div class="nav-progress-track" aria-hidden="true">
			<div class="nav-progress-fill" style={`width: ${readingContext.progress}%`}></div>
		</div>
	{/if}
</header>
