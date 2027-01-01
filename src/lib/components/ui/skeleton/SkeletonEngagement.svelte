<script lang="ts">
	import Skeleton from '#lib/components/ui/skeleton/Skeleton.svelte';
</script>

<div
	class="skeleton-region mt-10 space-y-6"
	role="status"
	aria-busy="true"
	aria-label="Loading engagement and comments"
>
	<div
		class="flex min-h-[58px] items-center justify-between gap-4 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-card)] px-5 py-3"
	>
		<div class="flex items-center gap-4">
			<Skeleton variant="pill" width="5.5rem" height="2rem" />
			<Skeleton width="5rem" height="0.75rem" />
			<Skeleton width="4rem" height="0.75rem" />
		</div>
		<Skeleton width="5rem" height="1.75rem" variant="rect" />
	</div>

	<div class="space-y-3">
		<div class="rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-card)] p-4">
			<div class="mb-3 flex items-center gap-2.5">
				<Skeleton variant="circle" width="26px" height="26px" />
				<Skeleton width="8rem" height="0.75rem" />
			</div>
			<Skeleton width="92%" height="0.8rem" class="mb-2" />
			<Skeleton width="64%" height="0.8rem" />
		</div>
	</div>
</div>
