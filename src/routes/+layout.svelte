<script lang="ts">
	import './layout.css';
	import type { LayoutProps } from './$types';
	import Footer from '#lib/components/Footer.svelte';
	import Navbar from '#lib/components/Navbar.svelte';
	import ScrollToTop from '#lib/components/ScrollToTop.svelte';
	import ToastRegion from '#lib/components/ui/ToastRegion.svelte';
	import CommandPalette from '#lib/components/modals/CommandPalette.svelte';
	import AuthModal from '#lib/components/modals/AuthModal.svelte';
	import FigureLightbox from '#lib/components/modals/FigureLightbox.svelte';
	import { initThemeListener } from '#lib/theme.svelte.js';
	import type { SessionResponse } from '#lib/types/engagement.js';

	let { children }: LayoutProps = $props();
	let session = $state<SessionResponse | null>(null);

	$effect(() => {
		return initThemeListener();
	});

	$effect(() => {
		let cancelled = false;
		void fetch('/api/auth/session')
			.then(async (res) => {
				if (!cancelled && res.ok) {
					session = (await res.json()) as SessionResponse;
				}
			})
			.catch(() => {
				// Graceful offline fallback
			});
		return () => {
			cancelled = true;
		};
	});

	function handlePageShow(event: PageTransitionEvent) {
		if (event.persisted && window.scrollX !== 0) {
			window.scrollTo(0, window.scrollY);
		}
	}
</script>

<svelte:window onpageshow={handlePageShow} />

<a href="#main-content" class="skip-link">Skip to main content</a>

<div id="app-shell">
	<Navbar isVaultOwner={Boolean(session?.user?.isVaultOwner)} />

	<main id="main-content" class="factory-container">
		{@render children()}
	</main>

	<Footer />
	<ScrollToTop />
</div>

<ToastRegion />
<CommandPalette isVaultOwner={Boolean(session?.user?.isVaultOwner)} />
<AuthModal
	{session}
	onSignedOut={() => {
		if (session) session = { ...session, user: null };
	}}
/>
<FigureLightbox />
