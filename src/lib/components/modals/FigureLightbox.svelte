<script lang="ts">
	import Dialog from '#lib/components/ui/Dialog.svelte';
	import { uiModalStore } from '#lib/stores/ui-modals.svelte.js';

	let zoomed = $state(false);

	const active = $derived(uiModalStore.lightboxFigures[uiModalStore.lightboxIndex]);
	const total = $derived(uiModalStore.lightboxFigures.length);

	$effect(() => {
		if (!uiModalStore.lightboxOpen) {
			zoomed = false;
		}
	});

	function step(delta: number) {
		if (total <= 1) return;
		zoomed = false;
		uiModalStore.lightboxIndex = (uiModalStore.lightboxIndex + delta + total) % total;
	}

	function handleKeydown(event: KeyboardEvent) {
		if (!uiModalStore.lightboxOpen) return;
		if (event.key === 'ArrowRight') {
			event.preventDefault();
			step(1);
		} else if (event.key === 'ArrowLeft') {
			event.preventDefault();
			step(-1);
		} else if (event.key === '+' || event.key === '=') {
			zoomed = true;
		} else if (event.key === '-') {
			zoomed = false;
		}
	}
</script>

<svelte:window onkeydown={handleKeydown} />

<Dialog
	bind:open={uiModalStore.lightboxOpen}
	title={active?.alt ?? 'Figure preview'}
	size="lightbox"
	hideHeader={true}
>
	{#if active}
		<div class="lightbox-shell">
			<div class="lightbox-toolbar">
				<span class="font-mono text-xs text-[var(--ink-muted)]">
					{total > 1 ? `FIGURE ${uiModalStore.lightboxIndex + 1} / ${total}` : 'FIGURE'}
				</span>
				<div class="flex items-center gap-2">
					{#if total > 1}
						<button
							type="button"
							class="lightbox-btn"
							aria-label="Previous figure"
							onclick={() => step(-1)}
						>
							←
						</button>
						<button
							type="button"
							class="lightbox-btn"
							aria-label="Next figure"
							onclick={() => step(1)}
						>
							→
						</button>
					{/if}
					<button type="button" class="lightbox-btn" onclick={() => (zoomed = !zoomed)}>
						{zoomed ? 'FIT' : '100%'}
					</button>
					<button
						type="button"
						class="lightbox-btn"
						aria-label="Close lightbox"
						onclick={() => (uiModalStore.lightboxOpen = false)}
					>
						CLOSE
					</button>
				</div>
			</div>

			<div class={['lightbox-stage', { zoomed }]}>
				{#if active.kind === 'svg' && active.svgHtml}
					<div class="lightbox-svg-frame">{@html active.svgHtml}</div>
				{:else if active.src}
					<img src={active.src} alt={active.alt} class="lightbox-image" />
				{/if}
			</div>

			{#if active.caption || active.alt}
				<p class="lightbox-caption">{active.caption || active.alt}</p>
			{/if}
		</div>
	{/if}
</Dialog>
