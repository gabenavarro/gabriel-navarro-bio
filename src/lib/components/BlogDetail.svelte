<script lang="ts">
	import katexCssUrl from 'katex/dist/katex.min.css?url';
	import BlogRecallDeck from '#lib/components/BlogRecallDeck.svelte';
	import Button from '#lib/components/Button.svelte';
	import CommentSection from '#lib/components/CommentSection.svelte';
	import PlateFrame from '#lib/components/editorial/PlateFrame.svelte';
	import PostEngagementBar from '#lib/components/PostEngagementBar.svelte';
	import SeoHead from '#lib/components/SeoHead.svelte';
	import SubscribeCard from '#lib/components/SubscribeCard.svelte';
	import TableOfContents from '#lib/components/TableOfContents.svelte';
	import SkeletonEngagement from '#lib/components/ui/skeleton/SkeletonEngagement.svelte';
	import { PERSON_SAME_AS, SITE_URL } from '#lib/data/site.js';
	import type { BlogCategory, BlogPost, TocEntry } from '#lib/server/blog-frontmatter.js';
	import type { BlogSummary } from '#lib/server/blogs.js';
	import { readingContext } from '#lib/stores/reading-context.svelte.js';
	import { toastStore } from '#lib/stores/toast.svelte.js';
	import { uiModalStore, type LightboxFigure } from '#lib/stores/ui-modals.svelte.js';
	import { attachScrollyObserver } from '#lib/components/editorial/scrolly.js';
	import type { PostComment, PostEngagement, SessionResponse } from '#lib/types/engagement.js';
	import { OptimisticQueue } from '#lib/utils/optimistic.svelte.js';
	import { observeSentinel } from '#lib/utils/sticky-sentinel.js';
	import { createRafThrottle } from '#lib/utils/timing.js';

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
	let headingEl: HTMLHeadingElement | undefined = $state();
	let progress = $state(0);

	let engagementLoading = $state(true);
	let likes = $state(0);
	let views = $state(0);
	let commentsCount = $state(0);
	let liked = $state(false);
	let comments = $state<PostComment[]>([]);
	let session = $state<SessionResponse | null>(null);
	const likeQueue = new OptimisticQueue();

	const hasOAuthProviders = $derived(
		Boolean(session?.providers.github || session?.providers.google)
	);
	const showCommentsSection = $derived(
		session !== null && (hasOAuthProviders || comments.length > 0)
	);

	// Register article title in Navbar contextual reading bar.
	$effect(() => {
		readingContext.setArticle(post.title);
		return () => readingContext.reset();
	});

	$effect(() => {
		if (!headingEl) return;
		return observeSentinel(headingEl, {
			onChange: (isIntersecting) => {
				readingContext.setShowHeaderContext(!isIntersecting);
			}
		});
	});

	$effect(() => {
		const updateProgress = () => {
			if (!articleEl) return;
			const rect = articleEl.getBoundingClientRect();
			const total = rect.height - window.innerHeight * 0.65;
			if (total <= 0) {
				progress = 100;
			} else {
				const pct = Math.round(((-rect.top + window.innerHeight * 0.15) / total) * 100);
				progress = Math.max(0, Math.min(100, pct));
			}
			readingContext.setProgress(progress);
		};
		const throttled = createRafThrottle(updateProgress);
		updateProgress();
		window.addEventListener('scroll', throttled, { passive: true });
		window.addEventListener('resize', throttled, { passive: true });
		return () => {
			throttled.cancel();
			window.removeEventListener('scroll', throttled);
			window.removeEventListener('resize', throttled);
		};
	});

	$effect(() => {
		const postId = post.id;
		let cancelled = false;

		engagementLoading = true;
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
			} finally {
				if (!cancelled) engagementLoading = false;
			}
		}

		void hydrateEngagement();
		return () => {
			cancelled = true;
		};
	});

	function toggleLike() {
		void likeQueue.run(`like:${post.id}`, {
			apply: () => {
				const snap = { liked, likes };
				liked = !liked;
				likes = Math.max(0, likes + (liked ? 1 : -1));
				return snap;
			},
			commit: async (signal) => {
				const resp = await fetch(`/api/posts/${post.id}/like`, {
					method: 'POST',
					headers: { 'Content-Type': 'application/json' },
					body: '{}',
					signal
				});
				if (!resp.ok) throw new Error('Could not save like right now.');
				return (await resp.json()) as { likes: number; liked: boolean };
			},
			reconcile: (data) => {
				likes = data.likes;
				liked = data.liked;
			},
			rollback: (snap) => {
				liked = snap.liked;
				likes = snap.likes;
			},
			onError: () => {
				toastStore.error('Could not save like — try again in a moment.');
			}
		});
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

	// Code copy + click-to-lightbox for article images & inline SVG diagrams.
	$effect(() => {
		if (!articleEl) return;
		const el = articleEl;

		const handleClick = (event: MouseEvent) => {
			const target = event.target;
			if (!(target instanceof Element)) return;

			const btn = target.closest<HTMLButtonElement>('.code-copy-btn');
			if (btn && el.contains(btn)) {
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
				return;
			}

			const figureEl = target.closest('img, svg');
			if (figureEl && el.contains(figureEl)) {
				if (figureEl.closest('button, a, .code-block, .katex')) return;
				const nodes = Array.from(el.querySelectorAll('img, svg')).filter(
					(n) => !n.closest('button, a, .code-block, .katex')
				);
				const idx = nodes.indexOf(figureEl);
				if (idx === -1) return;
				const figures: LightboxFigure[] = nodes.map((node) => {
					if (node instanceof HTMLImageElement) {
						return {
							kind: 'image',
							src: node.src,
							alt: node.alt || post.title
						};
					}
					const titleText = node.querySelector('title')?.textContent?.trim();
					return {
						kind: 'svg',
						svgHtml: node.outerHTML,
						alt: titleText || 'Article diagram'
					};
				});
				uiModalStore.openLightbox(figures, idx);
			}
		};

		el.addEventListener('click', handleClick);
		return () => {
			el.removeEventListener('click', handleClick);
		};
	});

	function buildArticleBibtex(): string {
		const year = new Date(post.date).getUTCFullYear();
		const key = post.slug.replace(/[^a-z0-9]+/gi, '').slice(0, 20) || post.id;
		return [
			`@misc{navarro${year}${key},`,
			`  author = {Navarro, Gabriel},`,
			`  title = {${post.title}},`,
			`  year = {${year}},`,
			`  howpublished = {\\url{${canonicalUrl}}}`,
			`}`
		].join('\n');
	}

	async function copyArticleBibtex() {
		try {
			await navigator.clipboard.writeText(buildArticleBibtex());
			toastStore.success('Copied BibTeX citation');
		} catch {
			toastStore.error('Clipboard unavailable');
		}
	}

	// Activate progressive :::scrolly blocks inside rendered markdown articles.
	$effect(() => {
		if (!articleEl) return;
		const cleanups: Array<() => void> = [];
		const sections = articleEl.querySelectorAll<HTMLElement>('[data-scrolly]');
		for (const section of sections) {
			const steps = Array.from(section.querySelectorAll<HTMLElement>('[data-scrolly-step]'));
			if (steps.length === 0) continue;
			cleanups.push(
				attachScrollyObserver(section, steps, {
					onStepChange: (activeIdx) => {
						steps.forEach((stepEl, i) => {
							stepEl.dataset.active = i === activeIdx ? 'true' : 'false';
						});
					}
				})
			);
		}
		return () => {
			cleanups.forEach((fn) => fn());
		};
	});
</script>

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

<article class="pt-6">
	<div class="factory-label">{categoryLabel}</div>
	<h1 bind:this={headingEl} class="factory-title">{post.title}</h1>
	<div class="blog-detail-meta">
		<div class="blog-detail-meta-row">
			<span>
				{formattedDate} · {post.readingTimeMinutes} MIN READ{#if views > 0}
					· {views.toLocaleString('en-US')} VIEWS{/if}
			</span>
			<div class="blog-detail-tags items-center">
				{#each post.tags as tag (tag)}
					<a href="/blogs?tag={encodeURIComponent(tag)}" class="blog-meta-tag">
						{tag.toUpperCase()}
					</a>
				{/each}
				<button
					type="button"
					class="cv-cite-btn print:hidden"
					onclick={() => void copyArticleBibtex()}
				>
					BibTeX
				</button>
			</div>
		</div>
	</div>

	{#if post.image}
		<div class="blog-detail-hero">
			<PlateFrame
				src={post.image}
				alt={post.coverCaption ? `${post.title}: ${post.coverCaption}` : post.title}
				caption={post.coverCaption}
				plateLabel="LEAD FIGURE"
				aspect="16 / 10"
				width={880}
				height={550}
				loading="eager"
				fetchpriority="high"
				zoomable={true}
			/>
		</div>
	{/if}

	<div class={[{ 'blog-detail-layout': hasToc }]}>
		{#if hasToc}
			<TableOfContents
				entries={post.toc}
				{progress}
				onActiveChange={(entry: TocEntry) => readingContext.setSection(entry.id, entry.text)}
			/>
		{/if}

		<div
			bind:this={articleEl}
			class={['factory-markdown-content blog-detail-body', { 'blog-detail-main': hasToc }]}
		>
			{@html post.bodyHtml}
		</div>
	</div>

	{#if engagementLoading}
		<SkeletonEngagement />
	{:else}
		<PostEngagementBar
			{likes}
			{views}
			{commentsCount}
			{liked}
			showCommentsLink={showCommentsSection}
			shareUrl={canonicalUrl}
			onToggleLike={toggleLike}
		/>
	{/if}

	<BlogRecallDeck slug={post.slug} />

	{#if !engagementLoading && showCommentsSection}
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

	<div class="mt-10 print:hidden">
		<Button variant="ghost" href="/blogs">← RETURN TO BLOGS</Button>
	</div>
</article>
