<script lang="ts">
	import { page } from '$app/state';
	import ThemeToggle from '#lib/components/ThemeToggle.svelte';
	import { NAV_LINKS } from '#lib/data/site.js';

	let menuOpen = $state(false);
	let scrolled = $state(false);
	let toggleBtnEl: HTMLButtonElement | undefined = $state();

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

	function handleWindowKeydown(event: KeyboardEvent) {
		if (event.key === 'Escape' && menuOpen) {
			menuOpen = false;
			toggleBtnEl?.focus();
		}
	}
</script>

<svelte:window onscroll={handleScroll} onkeydown={handleWindowKeydown} />

<header class="factory-nav" class:scrolled>
	<nav class="factory-container factory-nav-inner" aria-label="Primary navigation">
		<a href="/" class="factory-brand" onclick={closeMenu}>GABRIEL</a>

		<div id="primary-nav-links" class="factory-nav-links" class:open={menuOpen}>
			{#each NAV_LINKS as link (link.href)}
				{@const active = isActive(link.href)}
				<a
					href={link.href}
					class="factory-nav-link"
					class:active
					aria-current={active ? 'page' : undefined}
					onclick={closeMenu}
				>
					{link.label}
				</a>
			{/each}
		</div>

		<div class="factory-nav-controls">
			<ThemeToggle />

			<button
				bind:this={toggleBtnEl}
				type="button"
				class="factory-nav-toggle"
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
</header>
