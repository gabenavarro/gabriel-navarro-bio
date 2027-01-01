<script lang="ts">
	import { prefersReducedMotion } from '#lib/utils/media.svelte.js';

	interface Props {
		hasMore: boolean;
		loading?: boolean;
		remainingCount?: number;
		itemLabel?: string;
		maxAutoLoads?: number;
		autoLoadsUsed?: number;
		rootMargin?: string;
		onLoadMore: (source: 'auto' | 'manual') => void | Promise<void>;
	}

	let {
		hasMore,
		loading = false,
		remainingCount = 0,
		itemLabel = 'items',
		maxAutoLoads = 1,
		autoLoadsUsed = 0,
		rootMargin = '0px 0px 240px 0px',
		onLoadMore
	}: Props = $props();

	let sentinelEl: HTMLDivElement | undefined = $state();

	$effect(() => {
		if (!hasMore || loading || !sentinelEl) return;
		if (autoLoadsUsed >= maxAutoLoads) return;
		if (prefersReducedMotion()) return;
		if (typeof IntersectionObserver === 'undefined') return;

		const observer = new IntersectionObserver(
			(entries) => {
				if (entries.some((e) => e.isIntersecting)) {
					observer.disconnect();
					void onLoadMore('auto');
				}
			},
			{ rootMargin, threshold: 0 }
		);
		observer.observe(sentinelEl);
		return () => observer.disconnect();
	});
</script>

{#if hasMore}
	<div bind:this={sentinelEl} class="infinite-sentinel print:hidden">
		<button
			type="button"
			class="factory-btn factory-btn-outline min-h-11"
			disabled={loading}
			onclick={() => onLoadMore('manual')}
		>
			{#if loading}
				LOADING MORE {itemLabel.toUpperCase()}...
			{:else if remainingCount > 0}
				LOAD MORE {itemLabel.toUpperCase()} ({remainingCount} REMAINING)
			{:else}
				LOAD MORE {itemLabel.toUpperCase()}
			{/if}
		</button>
	</div>
{/if}
