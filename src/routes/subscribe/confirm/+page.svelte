<script lang="ts">
	import Button from '#lib/components/Button.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
</script>

<svelte:head>
	<title>Confirm Subscription | Gabriel Navarro</title>
	<meta name="robots" content="noindex, nofollow" />
</svelte:head>

<section class="py-24">
	<div class="factory-label">NEWSLETTER / CONFIRMATION</div>

	{#if data.state === 'confirmed'}
		<h1 class="factory-title">Subscription confirmed</h1>
		<p class="factory-sub">
			{data.email} is confirmed. New essays and research tooling notes will arrive by email.
		</p>
	{:else if data.state === 'unsubscribed'}
		<h1 class="factory-title">Already unsubscribed</h1>
		<p class="factory-sub">
			{data.email} has unsubscribed from email updates. You can re-subscribe from the blog page at any
			time.
		</p>
	{:else if data.state === 'invalid'}
		<h1 class="factory-title">Confirmation link invalid or expired</h1>
		<p class="factory-sub">
			This confirmation link has expired or could not be verified. Enter your email on the blog page
			to request a fresh link.
		</p>
	{:else}
		<h1 class="factory-title">Confirmation temporarily unavailable</h1>
		<p class="factory-sub">
			Could not verify your subscription right now. Please try clicking the link again shortly.
		</p>
	{/if}

	<div class="mt-10 flex flex-wrap gap-3">
		<Button variant="primary" href="/blogs">READ WRITING</Button>
		<Button variant="outline" href="/feed.xml">RSS FEED</Button>
	</div>
</section>
