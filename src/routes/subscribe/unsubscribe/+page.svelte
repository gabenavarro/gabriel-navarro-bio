<script lang="ts">
	import Button from '#lib/components/Button.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
</script>

<svelte:head>
	<title>Unsubscribe | Gabriel Navarro</title>
	<meta name="robots" content="noindex, nofollow" />
</svelte:head>

<section class="py-24">
	<div class="factory-label">NEWSLETTER / PREFERENCES</div>

	{#if data.state === 'unsubscribed'}
		<h1 class="factory-title">Unsubscribed</h1>
		<p class="factory-sub">
			{data.email} has been removed from email updates. You can still follow new posts via RSS.
		</p>
	{:else if data.state === 'invalid'}
		<h1 class="factory-title">Unsubscribe link invalid</h1>
		<p class="factory-sub">
			This unsubscribe link could not be verified. If you still receive updates, reply to the email
			to be removed.
		</p>
	{:else}
		<h1 class="factory-title">Unsubscribe temporarily unavailable</h1>
		<p class="factory-sub">
			Could not update your email preferences right now. Please try again shortly.
		</p>
	{/if}

	<div class="mt-10 flex flex-wrap gap-3">
		<Button variant="primary" href="/blogs">BACK TO WRITING</Button>
		<Button variant="outline" href="/feed.xml">RSS FEED</Button>
	</div>
</section>
