<script lang="ts">
	import Button from '#lib/components/Button.svelte';
	import { SITE_URL } from '#lib/data/site.js';
	import type { BlogPost } from '#lib/server/blog-frontmatter.js';

	interface Props {
		post: BlogPost;
	}

	let { post }: Props = $props();

	const canonicalUrl = $derived(
		post.slug ? `${SITE_URL}/blogs/slug/${post.slug}` : `${SITE_URL}/blogs/${post.id}`
	);
	const tagsLine = $derived(post.tags.join(' / ').toUpperCase());
	const formattedDate = $derived(
		new Date(post.date).toLocaleDateString('en-US', {
			year: 'numeric',
			month: 'short',
			day: 'numeric',
			timeZone: 'UTC'
		})
	);

	let articleEl: HTMLElement | undefined = $state();

	$effect(() => {
		if (!articleEl) return;
		const buttons = articleEl.querySelectorAll<HTMLButtonElement>('.code-copy-btn');
		const cleanups: Array<() => void> = [];

		for (const btn of buttons) {
			const handleClick = () => {
				const block = btn.closest('.code-block');
				const codeText = block?.querySelector('pre code')?.textContent ?? '';
				if (!codeText) return;
				void navigator.clipboard
					.writeText(codeText)
					.then(() => {
						btn.textContent = 'COPIED';
						setTimeout(() => {
							btn.textContent = 'COPY';
						}, 1500);
					})
					.catch(() => {
						btn.textContent = 'ERROR';
						setTimeout(() => {
							btn.textContent = 'COPY';
						}, 1500);
					});
			};
			btn.addEventListener('click', handleClick);
			cleanups.push(() => btn.removeEventListener('click', handleClick));
		}

		return () => {
			for (const cleanup of cleanups) cleanup();
		};
	});
</script>

<svelte:head>
	<title>{post.title}</title>
	<meta name="description" content={post.description} />
	<meta property="og:title" content={post.title} />
	<meta property="og:description" content={post.description} />
	<meta property="og:image" content={post.image} />
	<meta property="og:url" content={canonicalUrl} />
	<meta property="og:type" content="article" />
	<meta property="og:site_name" content="Gabriel Navarro" />
	<link rel="canonical" href={canonicalUrl} />
	<meta name="twitter:card" content="summary_large_image" />
	<meta name="twitter:title" content={post.title} />
	<meta name="twitter:description" content={post.description} />
	<meta name="twitter:image" content={post.image} />
</svelte:head>

<article class="pt-6">
	<div class="factory-label">TECHNICAL OVERVIEW</div>
	<h1 class="factory-title">{post.title.toUpperCase()}</h1>
	<p class="blog-detail-meta">
		SYSTEM / {tagsLine} · {formattedDate}
	</p>

	<div bind:this={articleEl} class="factory-markdown-content blog-detail-body">
		{@html post.bodyHtml}
	</div>

	<div class="mt-12">
		<Button variant="ghost" href="/blogs">← RETURN TO BLOGS</Button>
	</div>
</article>
