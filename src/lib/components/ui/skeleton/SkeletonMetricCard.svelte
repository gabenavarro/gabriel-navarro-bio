<script lang="ts">
	import Skeleton from '#lib/components/ui/skeleton/Skeleton.svelte';
</script>

<div
	class="rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-card)] p-4"
	aria-hidden="true"
>
	<Skeleton width="5rem" height="0.65rem" class="mb-2" />
	<Skeleton width="7rem" height="1.3rem" class="mb-2" />
	<Skeleton width="9rem" height="0.7rem" />
</div>
