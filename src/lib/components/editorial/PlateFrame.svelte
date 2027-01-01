<script lang="ts">
	import { uiModalStore } from '#lib/stores/ui-modals.svelte.js';

	interface Props {
		src: string;
		alt: string;
		caption?: string;
		plateLabel?: string;
		aspect?: '1 / 1' | '3 / 4' | '4 / 3' | '16 / 10' | '16 / 9';
		width?: number;
		height?: number;
		loading?: 'eager' | 'lazy';
		fetchpriority?: 'high' | 'low' | 'auto';
		zoomable?: boolean;
	}

	let {
		src,
		alt,
		caption = undefined,
		plateLabel = undefined,
		aspect = undefined,
		width = undefined,
		height = undefined,
		loading = 'lazy',
		fetchpriority = 'auto',
		zoomable = false
	}: Props = $props();

	function openZoom() {
		uiModalStore.openLightbox([{ kind: 'image', src, alt, caption }], 0);
	}
</script>

<figure class="plate-frame">
	<div class="plate-media">
		{#if zoomable}
			<button
				type="button"
				class="plate-media-btn"
				onclick={openZoom}
				aria-label={`Inspect image: ${alt}`}
			>
				<img
					{src}
					{alt}
					{width}
					{height}
					{loading}
					{fetchpriority}
					decoding="async"
					class="plate-img"
					style={aspect ? `aspect-ratio: ${aspect}` : undefined}
				/>
			</button>
		{:else}
			<img
				{src}
				{alt}
				{width}
				{height}
				{loading}
				{fetchpriority}
				decoding="async"
				class="plate-img"
				style={aspect ? `aspect-ratio: ${aspect}` : undefined}
			/>
		{/if}
	</div>
	{#if caption || plateLabel}
		<figcaption class="plate-caption">
			{#if caption}<span>{caption}</span>{/if}
			{#if plateLabel}<span>{plateLabel}</span>{/if}
		</figcaption>
	{/if}
</figure>
