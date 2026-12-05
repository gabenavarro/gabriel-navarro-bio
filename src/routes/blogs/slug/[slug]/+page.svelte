<script lang="ts">
	import type { PageProps } from './$types';
	import BlogDetail from '#lib/components/BlogDetail.svelte';

	let { data }: PageProps = $props();
</script>

<BlogDetail post={data.post} prev={data.prev} next={data.next} related={data.related} />
