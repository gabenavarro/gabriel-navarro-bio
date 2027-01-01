<script lang="ts">
	import { observeSentinel } from '#lib/utils/sticky-sentinel.js';

	let visible = $state(false);
	let sentinelEl: HTMLDivElement | undefined = $state();

	$effect(() => {
		if (!sentinelEl) return;
		return observeSentinel(sentinelEl, {
			onChange: (isIntersecting) => {
				visible = !isIntersecting;
			}
		});
	});

	function scrollToTop() {
		const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
		window.scrollTo({
			top: 0,
			behavior: reducedMotion ? 'auto' : 'smooth'
		});
	}
</script>

<div
	bind:this={sentinelEl}
	aria-hidden="true"
	class="pointer-events-none absolute top-[500px] left-0 h-px w-px"
></div>

{#if visible}
	<button
		type="button"
		class="scroll-top-btn min-h-11 print:hidden"
		aria-label="Scroll to top"
		onclick={scrollToTop}
	>
		↑ TOP
	</button>
{/if}
