<script lang="ts">
	import './layout.css';
	import type { LayoutProps } from './$types';
	import Footer from '#lib/components/Footer.svelte';
	import Navbar from '#lib/components/Navbar.svelte';
	import ScrollToTop from '#lib/components/ScrollToTop.svelte';

	let { children }: LayoutProps = $props();

	function handlePageShow(event: PageTransitionEvent) {
		if (event.persisted && window.scrollX !== 0) {
			window.scrollTo(0, window.scrollY);
		}
	}
</script>

<svelte:window onpageshow={handlePageShow} />

<Navbar />

<main class="factory-container">
	{@render children()}
</main>

<Footer />
<ScrollToTop />
