<script lang="ts">
	import type { Snippet } from 'svelte';

	interface Props {
		variant?: 'primary' | 'outline' | 'ghost';
		href?: string;
		class?: string;
		onclick?: (event: MouseEvent) => void;
		children: Snippet;
	}

	let {
		variant = 'primary',
		href = undefined,
		class: extraClass = '',
		onclick = undefined,
		children
	}: Props = $props();

	const btnClass = $derived(
		['factory-btn', `factory-btn-${variant}`, extraClass].filter(Boolean).join(' ')
	);
</script>

{#if href}
	<a {href} class={btnClass}>{@render children()}</a>
{:else}
	<button type="button" class={btnClass} {onclick}>{@render children()}</button>
{/if}
