<script lang="ts">
	import './layout.css';
	import type { LayoutProps } from './$types';
	import Footer from '#lib/components/Footer.svelte';
	import Navbar from '#lib/components/Navbar.svelte';
	import ScrollToTop from '#lib/components/ScrollToTop.svelte';
	import { initThemeListener } from '#lib/theme.svelte.js';

	let { children }: LayoutProps = $props();

	$effect(() => {
		return initThemeListener();
	});

	function handlePageShow(event: PageTransitionEvent) {
		if (event.persisted && window.scrollX !== 0) {
			window.scrollTo(0, window.scrollY);
		}
	}
</script>

<svelte:window onpageshow={handlePageShow} />

<a href="#main-content" class="skip-link">Skip to main content</a>

<Navbar />

<main id="main-content" class="factory-container">
	{@render children()}
</main>

<Footer />
<ScrollToTop />
