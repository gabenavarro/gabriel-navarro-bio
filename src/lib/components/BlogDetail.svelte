<script lang="ts">
	import Button from '#lib/components/Button.svelte';
	import TableOfContents from '#lib/components/TableOfContents.svelte';
	import { SITE_URL } from '#lib/data/site.js';
	import type { BlogPost } from '#lib/server/blog-frontmatter.js';
	import type { BlogSummary } from '#lib/server/blogs.js';

	interface Props {
		post: BlogPost;
		prev?: BlogSummary | null;
		next?: BlogSummary | null;
	}

	let { post, prev = null, next = null }: Props = $props();

	const canonicalUrl = $derived(
		post.slug ? `${SITE_URL}/blogs/slug/${post.slug}` : `${SITE_URL}/blogs/${post.id}`
	);
	const formattedDate = $derived(
		new Date(post.date)
			.toLocaleDateString('en-US', {
				year: 'numeric',
				month: 'short',
				day: 'numeric',
				timeZone: 'UTC'
			})
			.toUpperCase()
	);
	const hasToc = $derived(post.toc.length >= 3);

	let articleEl: HTMLElement | undefined = $state();
	let progress = $state(0);

	function updateScrollProgress() {
		if (!articleEl) return;
		const rect = articleEl.getBoundingClientRect();
		const total = rect.height - window.innerHeight * 0.65;
		if (total <= 0) {
			progress = 100;
			return;
		}
		const pct = Math.round(((-rect.top + window.innerHeight * 0.15) / total) * 100);
		progress = Math.max(0, Math.min(100, pct));
	}

	$effect(() => {
		updateScrollProgress();
	});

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

<svelte:window onscroll={updateScrollProgress} />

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

<div class="reading-progress-track" aria-hidden="true">
	<div class="reading-progress-bar" style="width: {progress}%"></div>
</div>

<article class="pt-6">
	<div class="factory-label">TECHNICAL OVERVIEW</div>
	<h1 class="factory-title">{post.title.toUpperCase()}</h1>
	<div class="blog-detail-meta">
		<div class="blog-detail-meta-row">
			<span>SYSTEM · {formattedDate} · {post.readingTimeMinutes} MIN READ</span>
			<div class="blog-detail-tags">
				{#each post.tags as tag (tag)}
					<a href="/blogs?tag={encodeURIComponent(tag)}" class="blog-meta-tag">
						{tag.toUpperCase()}
					</a>
				{/each}
			</div>
		</div>
	</div>

	<div class:blog-detail-layout={hasToc}>
		{#if hasToc}
			<TableOfContents entries={post.toc} {progress} />
		{/if}

		<div
			bind:this={articleEl}
			class="factory-markdown-content blog-detail-body"
			class:blog-detail-main={hasToc}
		>
			{@html post.bodyHtml}
		</div>
	</div>

	{#if prev || next}
		<nav class="blog-adjacent-nav" aria-label="Adjacent posts">
			{#if prev}
				<a href="/blogs/slug/{prev.slug}" class="blog-adjacent-card">
					<span class="blog-adjacent-dir">← OLDER POST</span>
					<span class="blog-adjacent-title">{prev.title}</span>
				</a>
			{:else}
				<div></div>
			{/if}

			{#if next}
				<a href="/blogs/slug/{next.slug}" class="blog-adjacent-card blog-adjacent-next">
					<span class="blog-adjacent-dir">NEWER POST →</span>
					<span class="blog-adjacent-title">{next.title}</span>
				</a>
			{/if}
		</nav>
	{/if}

	<div class="mt-10">
		<Button variant="ghost" href="/blogs">← RETURN TO BLOGS</Button>
	</div>
</article>
