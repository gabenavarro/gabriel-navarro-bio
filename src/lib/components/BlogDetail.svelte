<script lang="ts">
	import katexCssUrl from 'katex/dist/katex.min.css?url';
	import BlogRecallDeck from '#lib/components/BlogRecallDeck.svelte';
	import Button from '#lib/components/Button.svelte';
	import CommentSection from '#lib/components/CommentSection.svelte';
	import PostEngagementBar from '#lib/components/PostEngagementBar.svelte';
	import SeoHead from '#lib/components/SeoHead.svelte';
	import SubscribeCard from '#lib/components/SubscribeCard.svelte';
	import TableOfContents from '#lib/components/TableOfContents.svelte';
	import { PERSON_SAME_AS, SITE_URL } from '#lib/data/site.js';
	import type { BlogCategory, BlogPost } from '#lib/server/blog-frontmatter.js';
	import type { BlogSummary } from '#lib/server/blogs.js';
	import type { PostComment, PostEngagement, SessionResponse } from '#lib/types/engagement.js';

	interface Props {
		post: Omit<BlogPost, 'body'>;
		prev?: BlogSummary | null;
		next?: BlogSummary | null;
		related?: BlogSummary[];
	}

	let { post, prev = null, next = null, related = [] }: Props = $props();

	const CATEGORY_LABEL: Record<BlogCategory, string> = {
		'paper-note': 'PAPER NOTE',
		essay: 'ESSAY',
		guide: 'TECHNICAL GUIDE'
	};

	const returnPath = $derived(post.slug ? `/blogs/slug/${post.slug}` : `/blogs/${post.id}`);
	const canonicalUrl = $derived(`${SITE_URL}${returnPath}`);
	const ogImagePath = $derived(`/og/blog-${post.slug}.png`);
	const blogPostingJsonLd = $derived({
		'@context': 'https://schema.org',
		'@type': 'BlogPosting',
		headline: post.title,
		description: post.description,
		datePublished: post.date,
		image: `${SITE_URL}${ogImagePath}`,
		keywords: post.tags.join(', '),
		mainEntityOfPage: {
			'@type': 'WebPage',
			'@id': canonicalUrl
		},
		author: {
			'@type': 'Person',
			name: 'Gabriel Navarro, PhD',
			url: `${SITE_URL}/`,
			sameAs: PERSON_SAME_AS
		}
	});
	const categoryLabel = $derived(CATEGORY_LABEL[post.category] ?? 'TECHNICAL OVERVIEW');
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

	let likes = $state(0);
	let views = $state(0);
	let commentsCount = $state(0);
	let liked = $state(false);
	let likePending = $state(false);
	let comments = $state<PostComment[]>([]);
	let session = $state<SessionResponse | null>(null);

	const hasOAuthProviders = $derived(
		Boolean(session?.providers.github || session?.providers.google)
	);
	const showCommentsSection = $derived(
		session !== null && (hasOAuthProviders || comments.length > 0)
	);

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
		const postId = post.id;
		let cancelled = false;

		likes = 0;
		views = 0;
		commentsCount = 0;
		liked = false;
		comments = [];

		async function hydrateEngagement() {
			try {
				const [engResp, sessResp] = await Promise.all([
					fetch(`/api/posts/${postId}/engagement`),
					fetch('/api/auth/session')
				]);
				if (cancelled) return;

				if (engResp.ok) {
					const eng = (await engResp.json()) as PostEngagement;
					likes = eng.likes;
					views = eng.views;
					commentsCount = eng.commentsCount;
					liked = eng.liked;
					comments = eng.comments;
				}
				if (sessResp.ok) {
					session = (await sessResp.json()) as SessionResponse;
				}

				const viewKey = `gnbio_viewed_${postId}`;
				if (!sessionStorage.getItem(viewKey)) {
					sessionStorage.setItem(viewKey, '1');
					const viewResp = await fetch(`/api/posts/${postId}/view`, {
						method: 'POST',
						headers: { 'Content-Type': 'application/json' },
						body: '{}'
					});
					if (!cancelled && viewResp.ok) {
						const v = (await viewResp.json()) as { views?: number };
						if (typeof v.views === 'number') {
							views = v.views;
						}
					}
				}
			} catch {
				// Graceful fallback: article content remains readable even offline
			}
		}

		void hydrateEngagement();
		return () => {
			cancelled = true;
		};
	});

	async function toggleLike() {
		if (likePending) return;
		likePending = true;
		const prevLiked = liked;
		const prevLikes = likes;

		liked = !prevLiked;
		likes = Math.max(0, prevLikes + (liked ? 1 : -1));

		try {
			const resp = await fetch(`/api/posts/${post.id}/like`, {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: '{}'
			});
			if (!resp.ok) {
				liked = prevLiked;
				likes = prevLikes;
				return;
			}
			const data = (await resp.json()) as { likes: number; liked: boolean };
			likes = data.likes;
			liked = data.liked;
		} catch {
			liked = prevLiked;
			likes = prevLikes;
		} finally {
			likePending = false;
		}
	}

	function handleCommentAdded(comment: PostComment) {
		comments = [...comments, comment];
		commentsCount = comments.length;
	}

	function handleCommentDeleted(commentId: string) {
		comments = comments.filter((c) => c.id !== commentId && c.parentId !== commentId);
		commentsCount = comments.length;
	}

	function handleSignedOut() {
		if (session) {
			session = { ...session, user: null };
		}
	}

	$effect(() => {
		if (!articleEl) return;
		const el = articleEl;

		const handleClick = (event: MouseEvent) => {
			const target = event.target;
			if (!(target instanceof Element)) return;
			const btn = target.closest<HTMLButtonElement>('.code-copy-btn');
			if (!btn || !el.contains(btn)) return;

			const block = btn.closest('.code-block');
			const codeText = block?.querySelector('pre code')?.textContent ?? '';
			if (!codeText) return;
			void navigator.clipboard
				.writeText(codeText)
				.then(() => {
					btn.textContent = 'COPIED';
					btn.setAttribute('aria-label', 'Copied code to clipboard');
					setTimeout(() => {
						btn.textContent = 'COPY';
						btn.setAttribute('aria-label', 'Copy code');
					}, 1500);
				})
				.catch(() => {
					btn.textContent = 'ERROR';
					btn.setAttribute('aria-label', 'Failed to copy code');
					setTimeout(() => {
						btn.textContent = 'COPY';
						btn.setAttribute('aria-label', 'Copy code');
					}, 1500);
				});
		};

		el.addEventListener('click', handleClick);
		return () => {
			el.removeEventListener('click', handleClick);
		};
	});
</script>

<svelte:window onscroll={updateScrollProgress} />

<SeoHead
	title={`${post.title} | Gabriel Navarro, PhD`}
	description={post.description}
	canonicalPath={returnPath}
	{ogImagePath}
	ogImageAlt={post.title}
	ogType="article"
	publishedTime={post.date}
	tags={post.tags}
	jsonLd={blogPostingJsonLd}
/>

<svelte:head>
	{#if post.hasMath}
		<link rel="stylesheet" href={katexCssUrl} />
	{/if}
</svelte:head>

<div class="reading-progress-track" aria-hidden="true">
	<div class="reading-progress-bar" style="width: {progress}%"></div>
</div>

<article class="pt-6">
	<div class="factory-label">{categoryLabel}</div>
	<h1 class="factory-title">{post.title}</h1>
	<div class="blog-detail-meta">
		<div class="blog-detail-meta-row">
			<span>
				{formattedDate} · {post.readingTimeMinutes} MIN READ{#if views > 0}
					· {views.toLocaleString('en-US')} VIEWS{/if}
			</span>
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

	<PostEngagementBar
		{likes}
		{views}
		{commentsCount}
		{liked}
		{likePending}
		showCommentsLink={showCommentsSection}
		shareUrl={canonicalUrl}
		onToggleLike={() => void toggleLike()}
	/>

	<BlogRecallDeck slug={post.slug} />

	{#if showCommentsSection}
		<CommentSection
			postId={post.id}
			{comments}
			{session}
			returnTo={returnPath}
			onCommentAdded={handleCommentAdded}
			onCommentDeleted={handleCommentDeleted}
			onSignedOut={handleSignedOut}
		/>
	{/if}

	<SubscribeCard />

	{#if related.length > 0}
		<section class="blog-related-section" aria-label="Related writing">
			<div class="factory-label">RELATED WRITING</div>
			<div class="blog-related-grid">
				{#each related as rel (rel.id)}
					<a href="/blogs/slug/{rel.slug}" class="blog-related-card">
						<span class="blog-adjacent-dir">
							{rel.category.replace('-', ' ').toUpperCase()} · {rel.readingTimeMinutes} MIN
						</span>
						<span class="blog-adjacent-title">{rel.title}</span>
					</a>
				{/each}
			</div>
		</section>
	{/if}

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
