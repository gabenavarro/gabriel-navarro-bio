<script lang="ts">
	import type { Snippet } from 'svelte';

	interface Props {
		label?: string;
		children: Snippet;
	}

	let { label = 'NOTE', children }: Props = $props();
</script>

<aside class="margin-note" aria-label={label}>
	<span class="margin-note-label">{label}</span>
	{@render children()}
</aside>
