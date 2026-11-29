<script lang="ts">
	import { page } from '$app/state';
	import Button from '#lib/components/Button.svelte';
</script>

<svelte:head>
	<title>{page.status} — Gabriel Navarro</title>
</svelte:head>

<section class="py-24">
	<div class="factory-label">SYSTEM / {page.status}</div>
	<h1 class="factory-title">
		{page.status === 404 ? 'PAGE NOT FOUND' : 'SOMETHING WENT WRONG'}
	</h1>
	<p class="factory-sub">
		{page.error?.message ?? 'The requested resource could not be found.'}
	</p>
	<div class="mt-10">
		<Button variant="primary" href="/">BACK TO HOME</Button>
	</div>
</section>
