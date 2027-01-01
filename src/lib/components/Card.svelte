<script lang="ts">
	import type { Snippet } from 'svelte';

	interface Props {
		padding?: 'sm' | 'md' | 'lg';
		href?: string;
		target?: string;
		rel?: string;
		interactive?: boolean;
		class?: string;
		header?: Snippet;
		footer?: Snippet;
		children: Snippet;
	}

	let {
		padding = 'md',
		href = undefined,
		target = undefined,
		rel = undefined,
		interactive = false,
		class: extraClass = '',
		header = undefined,
		footer = undefined,
		children
	}: Props = $props();

	const PADDING_CLASS: Record<'sm' | 'md' | 'lg', string> = {
		sm: 'factory-card-padding-sm',
		md: 'factory-card-padding-md',
		lg: 'factory-card-padding-lg'
	};

	const cardClass = $derived(
		[
			'factory-card',
			PADDING_CLASS[padding],
			interactive || href ? 'factory-card-interactive' : '',
			extraClass
		]
			.filter(Boolean)
			.join(' ')
	);
	const resolvedRel = $derived(rel ?? (target === '_blank' ? 'noopener noreferrer' : undefined));
</script>

{#if href}
	<a {href} {target} rel={resolvedRel} class={cardClass}>
		{#if header}
			<div class="factory-card-header">{@render header()}</div>
		{/if}
		<div class="factory-card-body">{@render children()}</div>
		{#if footer}
			<div class="factory-card-footer">{@render footer()}</div>
		{/if}
	</a>
{:else}
	<div class={cardClass}>
		{#if header}
			<div class="factory-card-header">{@render header()}</div>
		{/if}
		<div class="factory-card-body">{@render children()}</div>
		{#if footer}
			<div class="factory-card-footer">{@render footer()}</div>
		{/if}
	</div>
{/if}
