<script lang="ts">
	let visible = $state(false);

	function handleScroll() {
		visible = window.scrollY > 500;
	}

	function scrollToTop() {
		const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
		window.scrollTo({
			top: 0,
			behavior: reducedMotion ? 'auto' : 'smooth'
		});
	}
</script>

<svelte:window onscroll={handleScroll} />

{#if visible}
	<button type="button" class="scroll-top-btn" aria-label="Scroll to top" onclick={scrollToTop}>
		↑ TOP
	</button>
{/if}
