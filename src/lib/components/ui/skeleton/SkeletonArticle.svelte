<script lang="ts">
	import Skeleton from '#lib/components/ui/skeleton/Skeleton.svelte';
</script>

<div role="status" aria-busy="true" aria-label="Loading article">
	<Skeleton width="10rem" height="0.7rem" class="mb-4" />
	<Skeleton width="85%" height="2.4rem" class="mb-3" />
	<Skeleton width="58%" height="2.4rem" class="mb-6" />
	<div class="grid gap-10 lg:grid-cols-[minmax(0,1fr)_260px]">
		<div class="space-y-4">
			<Skeleton width="100%" height="0.95rem" />
			<Skeleton width="96%" height="0.95rem" />
			<Skeleton width="88%" height="0.95rem" />
			<Skeleton variant="rect" aspect="16/10" class="my-6" />
			<Skeleton width="100%" height="0.95rem" />
			<Skeleton width="76%" height="0.95rem" />
		</div>
		<div class="hidden space-y-3 lg:block">
			<Skeleton width="6rem" height="0.7rem" />
			<Skeleton width="90%" height="0.75rem" />
			<Skeleton width="78%" height="0.75rem" />
			<Skeleton width="82%" height="0.75rem" />
		</div>
	</div>
</div>
