<script lang="ts">
	import type { Snippet } from 'svelte';

	interface Props {
		variant?: 'asymmetric-65-35' | 'asymmetric-35-65' | 'magazine-50-50';
		hairline?: boolean;
		inverted?: boolean;
		stickyPrimary?: boolean;
		stickySecondary?: boolean;
		class?: string;
		primary: Snippet;
		secondary: Snippet;
	}

	let {
		variant = 'asymmetric-65-35',
		hairline = false,
		inverted = false,
		stickyPrimary = false,
		stickySecondary = false,
		class: className = '',
		primary,
		secondary
	}: Props = $props();
</script>

<div
	class={[
		'editorial-spread',
		`spread-${variant}`,
		{
			'editorial-spread-hairline': hairline,
			'contrast-plate': inverted
		},
		className
	]}
>
	<div class={{ 'editorial-spread-sticky': stickyPrimary }}>{@render primary()}</div>
	<div class={{ 'editorial-spread-sticky': stickySecondary }}>{@render secondary()}</div>
</div>
