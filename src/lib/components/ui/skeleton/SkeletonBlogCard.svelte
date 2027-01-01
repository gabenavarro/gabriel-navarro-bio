<script lang="ts">
	import Skeleton from '#lib/components/ui/skeleton/Skeleton.svelte';
</script>

<div class="factory-card factory-card-padding-md" aria-hidden="true">
	<Skeleton width="7rem" height="0.65rem" class="mb-3" />
	<Skeleton variant="rect" aspect="16/10" class="mb-4" />
	<Skeleton width="92%" height="1.2rem" class="mb-2" />
	<Skeleton width="68%" height="1.2rem" class="mb-4" />
	<Skeleton width="100%" height="0.8rem" class="mb-2" />
	<Skeleton width="84%" height="0.8rem" class="mb-5" />
	<div class="flex items-center justify-between border-t border-[var(--border-subtle)] pt-3">
		<Skeleton width="5.5rem" height="0.65rem" />
		<Skeleton width="3.5rem" height="0.65rem" />
	</div>
</div>
