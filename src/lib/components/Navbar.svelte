<script lang="ts">
	import { page } from '$app/state';
	import ThemeToggle from '#lib/components/ThemeToggle.svelte';
	import { NAV_LINKS } from '#lib/data/site.js';

	let menuOpen = $state(false);
	let scrolled = $state(false);

	function isActive(href: string): boolean {
		const path = page.url.pathname;
		if (href === '/blogs' && path.startsWith('/blogs')) return true;
		return path === href;
	}

	function closeMenu() {
		menuOpen = false;
	}

	function handleScroll() {
		scrolled = window.scrollY > 12;
	}
</script>

<svelte:window onscroll={handleScroll} />

<nav class="factory-nav" class:scrolled aria-label="Primary navigation">
	<div class="factory-nav-inner">
		<a href="/" class="factory-brand" onclick={closeMenu}>GABRIEL</a>

		<div class="factory-nav-controls">
			<div class="factory-nav-links" class:open={menuOpen}>
				{#each NAV_LINKS as link (link.href)}
					<a
						href={link.href}
						class="factory-nav-link"
						class:active={isActive(link.href)}
						onclick={closeMenu}
					>
						{link.label}
					</a>
				{/each}
			</div>

			<ThemeToggle />

			<button
				type="button"
				class="factory-nav-toggle"
				aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
				aria-expanded={menuOpen}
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
	</div>
</nav>
