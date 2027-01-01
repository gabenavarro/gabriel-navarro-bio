<script lang="ts">
	import type { Snippet } from 'svelte';

	interface Props {
		variant?: 'primary' | 'outline' | 'ghost';
		href?: string;
		type?: 'button' | 'submit' | 'reset';
		disabled?: boolean;
		class?: string;
		onclick?: (event: MouseEvent) => void;
		children: Snippet;
	}

	let {
		variant = 'primary',
		href = undefined,
		type = 'button',
		disabled = false,
		class: extraClass = '',
		onclick = undefined,
		children
	}: Props = $props();

	const btnClass = $derived(
		['factory-btn', `factory-btn-${variant}`, extraClass].filter(Boolean).join(' ')
	);
</script>

{#if href}
	<a {href} class={btnClass} aria-disabled={disabled || undefined}>{@render children()}</a>
{:else}
	<button {type} class={btnClass} {disabled} {onclick}>{@render children()}</button>
{/if}
