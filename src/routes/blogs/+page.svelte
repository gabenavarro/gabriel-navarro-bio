<script lang="ts">
	import { onMount } from 'svelte';
	import { replaceState } from '$app/navigation';
	import { page } from '$app/state';
	import type { PageProps } from './$types';
	import BlogCard from '#lib/components/BlogCard.svelte';
	import Button from '#lib/components/Button.svelte';
	import EditorialSpread from '#lib/components/editorial/EditorialSpread.svelte';
	import SeoHead from '#lib/components/SeoHead.svelte';
	import SubscribeCard from '#lib/components/SubscribeCard.svelte';
	import InfiniteSentinel from '#lib/components/ui/InfiniteSentinel.svelte';
	import { SITE_URL } from '#lib/data/site.js';
	import type { PostStats } from '#lib/types/engagement.js';
	import { useDebounced } from '#lib/utils/debounce.svelte.js';
	import { parseShowParam } from '#lib/utils/pagination.js';
	import { createProgressiveList } from '#lib/utils/pagination.svelte.js';

	type CategoryFilter = 'all' | 'paper-note' | 'guides-essays';
	type SortMode = 'newest' | 'most-liked' | 'most-viewed';
	type ReadingTrack = 'all' | 'protein-structural' | 'genomics-gpu' | 'llm-systems';

	const PAGE_SIZE = 12;

	const READING_TRACK_SLUGS: Record<Exclude<ReadingTrack, 'all'>, ReadonlySet<string>> = {
		'protein-structural': new Set([
			'training-a-2b-fungal-genome-lm-and-closing-the-wet-lab-antibody-loop',
			'boltz-1x-a-comprehensive-guide-to-next-generation-protein-structure-prediction-using-boltzmann-inspired-deep-learning',
			'foundation-models-improve-perturbation-response-prediction'
		]),
		'genomics-gpu': new Set([
			'from-72-hours-to-2-production-gpu-genomics-with-nvidia-parabricks-and-vertex-ai',
			'portello-making-global-assembly-more-effective-for-rare-disease-whole-genome-sequencing',
			'dragen-gatk-high-performance-variant-calling',
			'fastqc-rs-quality-control-for-omics-data',
			'speeding-up-fastq-preprocessing-with-fastp',
			'scaling-your-ml-training-with-vertex-ai-custom-jobs-on-gcp',
			'reproducibility-in-ml-with-docker'
		]),
		'llm-systems': new Set([
			'building-mnemos-air-gapped-literature-intelligence-on-local-qwen3-6-memgraph-and-fsrs-6',
			'understanding-engram-a-new-memory-primitive-for-large-language-models',
			'breaking-free-from-context-limits-recursive-language-models-explained',
			'training-free-grpo-doing-rl-on-the-prompt-not-the-weights',
			'the-spike-the-sparse-and-the-sink-anatomy-of-massive-activations-and-attention-sinks',
			'small-batch-training-for-language-models-why-simple-sgd-works',
			'flashattention-accelerating-deep-learning-with-docker',
			'forecasting-bitcoin-with-mamba-state-space-models',
			'dino-vits-a-self-supervised-sidecar-for-noise-robust-zero-shot-voice-cloning'
		])
	};

	let { data }: PageProps = $props();

	let searchQuery = $state('');
	let selectedCategory: CategoryFilter = $state('all');
	let selectedTrack: ReadingTrack = $state('all');
	let selectedTag: string | null = $state(null);
	let sortMode: SortMode = $state('newest');
	let viewMode: 'ledger' | 'cards' = $state('ledger');
	let showAllTags = $state(false);
	let searchInputEl: HTMLInputElement | undefined = $state();
	let statsById: Record<string, PostStats> = $state({});
	let mounted = $state(false);

	const debouncedSearch = useDebounced(() => searchQuery, 220);

	onMount(() => {
		const initialQ = page.url.searchParams.get('q');
		if (initialQ) {
			searchQuery = initialQ;
			debouncedSearch.flush();
		}

		const initialTag = page.url.searchParams.get('tag');
		if (initialTag) selectedTag = initialTag;

		const initialCat = page.url.searchParams.get('category');
		if (initialCat === 'paper-note' || initialCat === 'guides-essays') {
			selectedCategory = initialCat;
		}

		const initialTrack = page.url.searchParams.get('track');
		if (
			initialTrack === 'protein-structural' ||
			initialTrack === 'genomics-gpu' ||
			initialTrack === 'llm-systems'
		) {
			selectedTrack = initialTrack;
		}

		const initialSort = page.url.searchParams.get('sort');
		if (initialSort === 'most-liked' || initialSort === 'most-viewed') {
			sortMode = initialSort;
		}

		const initialShow = parseShowParam(page.url.searchParams.get('show'), PAGE_SIZE);
		if (initialShow > PAGE_SIZE) {
			pager.setInitialVisible(initialShow);
		}

		mounted = true;

		async function fetchSummary() {
			try {
				const resp = await fetch('/api/engagement/summary');
				if (resp.ok) {
					statsById = (await resp.json()) as Record<string, PostStats>;
				}
			} catch {
				// Graceful fallback when stats endpoint is unreachable
			}
		}
		void fetchSummary();
	});

	interface TagStat {
		tag: string;
		count: number;
	}

	const tagStats = $derived.by<TagStat[]>(() => {
		const counts: Record<string, { display: string; count: number }> = {};
		for (const post of data.posts) {
			for (const rawTag of post.tags) {
				const key = rawTag.toLowerCase().trim();
				const existing = counts[key];
				if (existing) {
					existing.count += 1;
				} else {
					counts[key] = { display: rawTag, count: 1 };
				}
			}
		}
		return Object.values(counts)
			.map((v) => ({ tag: v.display, count: v.count }))
			.sort((a, b) => b.count - a.count || a.tag.localeCompare(b.tag));
	});

	const visibleTagRows = $derived(
		(showAllTags ? tagStats : tagStats.slice(0, 8)).map((item) => ({
			...item,
			active: selectedTag?.toLowerCase() === item.tag.toLowerCase()
		}))
	);
	const hiddenTagCount = $derived(Math.max(0, tagStats.length - 8));

	const featuredPost = $derived(data.posts.find((p) => p.featured) ?? data.posts[0] ?? null);
	const featuredStats = $derived(featuredPost ? statsById[featuredPost.id] : undefined);
	const hasActiveFilters = $derived(
		selectedCategory !== 'all' ||
			selectedTrack !== 'all' ||
			selectedTag !== null ||
			debouncedSearch.value.trim().length > 0
	);

	const filteredPosts = $derived.by(() => {
		const q = debouncedSearch.value.trim().toLowerCase();
		const list = data.posts.filter((post) => {
			if (selectedCategory === 'paper-note' && post.category !== 'paper-note') return false;
			if (selectedCategory === 'guides-essays' && post.category === 'paper-note') return false;
			if (selectedTrack !== 'all' && !READING_TRACK_SLUGS[selectedTrack].has(post.slug)) {
				return false;
			}

			if (selectedTag) {
				const tagMatch = post.tags.some((t) => t.toLowerCase() === selectedTag?.toLowerCase());
				if (!tagMatch) return false;
			}
			if (q) {
				const haystack = `${post.title} ${post.description} ${post.tags.join(' ')}`.toLowerCase();
				if (!haystack.includes(q)) return false;
			}
			return true;
		});

		if (sortMode === 'most-liked') {
			return [...list].sort(
				(a, b) =>
					(statsById[b.id]?.likes ?? 0) - (statsById[a.id]?.likes ?? 0) ||
					Date.parse(b.date) - Date.parse(a.date)
			);
		}
		if (sortMode === 'most-viewed') {
			return [...list].sort(
				(a, b) =>
					(statsById[b.id]?.views ?? 0) - (statsById[a.id]?.views ?? 0) ||
					Date.parse(b.date) - Date.parse(a.date)
			);
		}
		return list;
	});

	const showFeaturedSpotlight = $derived(
		Boolean(featuredPost && !hasActiveFilters && sortMode === 'newest')
	);

	const gridPosts = $derived(
		showFeaturedSpotlight && featuredPost
			? filteredPosts.filter((p) => p.id !== featuredPost.id)
			: filteredPosts
	);

	const pager = createProgressiveList({
		getItems: () => gridPosts,
		pageSize: PAGE_SIZE
	});

	function syncUrlParams() {
		if (!mounted) return;
		const url = new URL(window.location.href);
		const q = debouncedSearch.value.trim();
		if (q) url.searchParams.set('q', q);
		else url.searchParams.delete('q');

		if (selectedTag) url.searchParams.set('tag', selectedTag);
		else url.searchParams.delete('tag');

		if (selectedCategory !== 'all') url.searchParams.set('category', selectedCategory);
		else url.searchParams.delete('category');

		if (selectedTrack !== 'all') url.searchParams.set('track', selectedTrack);
		else url.searchParams.delete('track');

		if (sortMode !== 'newest') url.searchParams.set('sort', sortMode);
		else url.searchParams.delete('sort');

		if (pager.visibleCount > PAGE_SIZE) url.searchParams.set('show', String(pager.visibleCount));
		else url.searchParams.delete('show');

		void replaceState(url, {});
	}

	// Keep ?q= synced calmly after debounce settles.
	$effect(() => {
		void debouncedSearch.value;
		if (!mounted) return;
		syncUrlParams();
	});

	function selectCategory(cat: CategoryFilter) {
		selectedCategory = cat;
		pager.reset();
		syncUrlParams();
	}

	function selectTrack(track: ReadingTrack) {
		selectedTrack = selectedTrack === track ? 'all' : track;
		pager.reset();
		syncUrlParams();
	}

	function selectSort(mode: SortMode) {
		sortMode = mode;
		pager.reset();
		syncUrlParams();
	}

	function selectTag(tag: string | null) {
		pager.reset();
		if (tag !== null && selectedTag?.toLowerCase() === tag.toLowerCase()) {
			selectedTag = null;
			syncUrlParams();
			return;
		}
		selectedTag = tag;
		syncUrlParams();
	}

	function handleLoadMore(source: 'auto' | 'manual') {
		pager.loadNext(source);
		syncUrlParams();
	}

	function resetFilters() {
		searchQuery = '';
		debouncedSearch.flush();
		selectedCategory = 'all';
		selectedTrack = 'all';
		selectedTag = null;
		sortMode = 'newest';
		pager.reset();
		syncUrlParams();
	}

	function handleGlobalKeydown(event: KeyboardEvent) {
		const target = event.target as HTMLElement | null;
		const isInput =
			target?.tagName === 'INPUT' || target?.tagName === 'TEXTAREA' || target?.isContentEditable;

		if (event.key === '/' && !isInput && !event.metaKey && !event.ctrlKey) {
			event.preventDefault();
			searchInputEl?.focus();
		} else if (event.key === 'Escape' && document.activeElement === searchInputEl) {
			searchQuery = '';
			debouncedSearch.flush();
			searchInputEl?.blur();
		}
	}

	const blogsDescription =
		'Paper audits, technical essays, and engineering notes on genomic foundation models, local-first AI systems, and GPU bioinformatics.';

	const blogsJsonLd = $derived({
		'@context': 'https://schema.org',
		'@type': 'Blog',
		name: 'Writing | Gabriel Navarro, PhD',
		url: `${SITE_URL}/blogs`,
		description: blogsDescription,
		author: { '@type': 'Person', name: 'Gabriel Navarro, PhD' },
		blogPost: data.posts.slice(0, 10).map((post) => ({
			'@type': 'BlogPosting',
			headline: post.title,
			datePublished: post.date,
			url: `${SITE_URL}/blogs/slug/${post.slug}`
		}))
	});
</script>

<svelte:window onkeydown={handleGlobalKeydown} />

<SeoHead
	title="Writing | Gabriel Navarro, PhD"
	description={blogsDescription}
	canonicalPath="/blogs"
	ogImagePath="/og/blogs.png"
	jsonLd={blogsJsonLd}
/>

<section>
	<div class="page-spacer-md"></div>
	<div class="factory-label">WRITING &amp; RESEARCH NOTES</div>
	<h1 class="factory-title factory-title-tight-bottom">Blogs &amp; Notes</h1>

	<div class="blog-controls">
		<div class="blog-sticky-toolbar blog-search-row">
			<div class="blog-search-wrap">
				<span class="blog-search-prompt" aria-hidden="true">/</span>
				<input
					bind:this={searchInputEl}
					bind:value={searchQuery}
					type="search"
					class="blog-search-input min-h-10"
					placeholder="Search posts… (press /)"
					aria-label="Search blog posts"
				/>
				{#if searchQuery}
					<button
						type="button"
						class="blog-search-clear min-h-9 min-w-9"
						aria-label="Clear search"
						onclick={() => {
							searchQuery = '';
							debouncedSearch.flush();
							pager.reset();
							syncUrlParams();
						}}
					>
						×
					</button>
				{/if}
			</div>

			<div class="flex flex-wrap items-center gap-3">
				<div
					class={['blog-count-readout', { 'opacity-60': debouncedSearch.isPending }]}
					aria-live="polite"
				>
					{filteredPosts.length} of {data.posts.length} posts
				</div>
				<div class="blog-sort-group" role="group" aria-label="View layout">
					<button
						type="button"
						class={['tag-chip shrink-0', { active: viewMode === 'ledger' }]}
						aria-pressed={viewMode === 'ledger'}
						onclick={() => (viewMode = 'ledger')}
					>
						Ledger
					</button>
					<button
						type="button"
						class={['tag-chip shrink-0', { active: viewMode === 'cards' }]}
						aria-pressed={viewMode === 'cards'}
						onclick={() => (viewMode = 'cards')}
					>
						Cards
					</button>
				</div>
			</div>
		</div>

		<div class="blog-filter-bar">
			<div class="blog-category-tabs chip-scroll-row" role="group" aria-label="Filter by format">
				<button
					type="button"
					class={['tag-chip shrink-0', { active: selectedCategory === 'all' }]}
					aria-pressed={selectedCategory === 'all'}
					onclick={() => selectCategory('all')}
				>
					All posts
				</button>
				<button
					type="button"
					class={['tag-chip shrink-0', { active: selectedCategory === 'paper-note' }]}
					aria-pressed={selectedCategory === 'paper-note'}
					onclick={() => selectCategory('paper-note')}
				>
					Paper notes
				</button>
				<button
					type="button"
					class={['tag-chip shrink-0', { active: selectedCategory === 'guides-essays' }]}
					aria-pressed={selectedCategory === 'guides-essays'}
					onclick={() => selectCategory('guides-essays')}
				>
					Guides &amp; essays
				</button>
			</div>

			<div class="blog-sort-group chip-scroll-row" role="group" aria-label="Sort posts">
				<span class="blog-sort-label shrink-0">Sort</span>
				<button
					type="button"
					class={['tag-chip shrink-0', { active: sortMode === 'newest' }]}
					aria-pressed={sortMode === 'newest'}
					onclick={() => selectSort('newest')}
				>
					Newest
				</button>
				<button
					type="button"
					class={['tag-chip shrink-0', { active: sortMode === 'most-liked' }]}
					aria-pressed={sortMode === 'most-liked'}
					onclick={() => selectSort('most-liked')}
				>
					Most liked
				</button>
				<button
					type="button"
					class={['tag-chip shrink-0', { active: sortMode === 'most-viewed' }]}
					aria-pressed={sortMode === 'most-viewed'}
					onclick={() => selectSort('most-viewed')}
				>
					Most viewed
				</button>
			</div>
		</div>

		<div class="tag-chip-row chip-scroll-row" role="group" aria-label="Filter posts by tag">
			<button
				type="button"
				class={['tag-chip shrink-0', { active: selectedTag === null }]}
				aria-pressed={selectedTag === null}
				onclick={() => selectTag(null)}
			>
				All tags ({data.posts.length})
			</button>

			{#each visibleTagRows as item (item.tag)}
				<button
					type="button"
					class={['tag-chip shrink-0', { active: item.active }]}
					aria-pressed={item.active}
					onclick={() => selectTag(item.tag)}
				>
					{item.tag} ({item.count})
				</button>
			{/each}

			{#if hiddenTagCount > 0}
				<button
					type="button"
					class="tag-chip tag-chip-more shrink-0"
					aria-expanded={showAllTags}
					onclick={() => (showAllTags = !showAllTags)}
				>
					{showAllTags ? 'Less' : `+${hiddenTagCount} more`}
				</button>
			{/if}
		</div>

		<div class="blog-tracks-row chip-scroll-row" role="group" aria-label="Curated reading tracks">
			<span class="blog-sort-label shrink-0">Tracks</span>
			<button
				type="button"
				class={['tag-chip shrink-0', { active: selectedTrack === 'protein-structural' }]}
				aria-pressed={selectedTrack === 'protein-structural'}
				onclick={() => selectTrack('protein-structural')}
			>
				Protein &amp; structural bio
			</button>
			<button
				type="button"
				class={['tag-chip shrink-0', { active: selectedTrack === 'genomics-gpu' }]}
				aria-pressed={selectedTrack === 'genomics-gpu'}
				onclick={() => selectTrack('genomics-gpu')}
			>
				Genomics &amp; GPU pipelines
			</button>
			<button
				type="button"
				class={['tag-chip shrink-0', { active: selectedTrack === 'llm-systems' }]}
				aria-pressed={selectedTrack === 'llm-systems'}
				onclick={() => selectTrack('llm-systems')}
			>
				LLM architectures &amp; memory
			</button>
		</div>
	</div>

	<div class="projects-grid-spacer"></div>

	{#if showFeaturedSpotlight && featuredPost}
		<a
			href={`/blogs/slug/${featuredPost.slug}`}
			class="mb-10 block no-underline transition-opacity hover:opacity-95"
		>
			<EditorialSpread variant="magazine-50-50" hairline={true}>
				{#snippet primary()}
					{#if featuredPost.image}
						<div class="plate-media">
							<img
								src={featuredPost.image}
								alt={featuredPost.title}
								width="800"
								height="500"
								fetchpriority="high"
								decoding="async"
								class="plate-img aspect-[16/10]"
							/>
						</div>
					{/if}
				{/snippet}
				{#snippet secondary()}
					<div class="py-2">
						<div class="factory-label">LEAD ESSAY · {featuredPost.category.toUpperCase()}</div>
						<h2 class="blog-featured-title">{featuredPost.title}</h2>
						<p class="blog-featured-desc">{featuredPost.description}</p>
						<div class="factory-card-meta">
							<span>
								{new Date(featuredPost.date)
									.toLocaleDateString('en-US', {
										year: 'numeric',
										month: 'short',
										day: 'numeric',
										timeZone: 'UTC'
									})
									.toUpperCase()} · {featuredPost.readingTimeMinutes} MIN READ
							</span>
							<span class="factory-card-meta-right">
								{#if featuredStats && (featuredStats.likes > 0 || featuredStats.commentsCount > 0)}
									<span class="blog-card-stats">
										♥ {featuredStats.likes} · {featuredStats.commentsCount} comments
									</span>
								{/if}
								<span class="factory-card-read" aria-hidden="true">↗</span>
							</span>
						</div>
					</div>
				{/snippet}
			</EditorialSpread>
		</a>
	{/if}

	{#if filteredPosts.length === 0}
		<div class="factory-card factory-card-padding-lg text-center">
			<div class="factory-label justify-center">NO MATCHES</div>
			<p class="factory-card-description mb-6">
				No posts matched your current search or filter selection.
			</p>
			{#if hasActiveFilters || sortMode !== 'newest'}
				<Button variant="outline" onclick={resetFilters}>RESET FILTERS</Button>
			{/if}
		</div>
	{:else}
		{#if !showFeaturedSpotlight}
			<h2 class="sr-only">Articles</h2>
		{/if}
		{#if viewMode === 'ledger'}
			<div class="research-ledger">
				{#each pager.visibleItems as post, i (post.id)}
					<a href={`/blogs/slug/${post.slug}`} class="research-row">
						<span class="research-row-index">
							{String(gridPosts.length - i).padStart(2, '0')}
						</span>
						<div class="research-row-body">
							<h3 class="research-row-title">{post.title}</h3>
							<p class="research-row-desc">{post.description}</p>
						</div>
						<div class="research-row-meta">
							<span>
								{new Date(post.date)
									.toLocaleDateString('en-US', {
										year: 'numeric',
										month: 'short',
										day: 'numeric',
										timeZone: 'UTC'
									})
									.toUpperCase()}
							</span>
							<span>· {post.readingTimeMinutes} min</span>
							{#if statsById[post.id]?.likes}
								<span>· ♥ {statsById[post.id].likes}</span>
							{/if}
							<span aria-hidden="true">↗</span>
						</div>
					</a>
				{/each}
			</div>
		{:else}
			<div class="blog-grid">
				{#each pager.visibleItems as post, i (post.id)}
					<BlogCard index={gridPosts.length - i - 1} {post} stats={statsById[post.id]} />
				{/each}
			</div>
		{/if}

		<InfiniteSentinel
			hasMore={pager.hasMore}
			remainingCount={pager.remainingCount}
			itemLabel="posts"
			maxAutoLoads={1}
			autoLoadsUsed={pager.autoLoadsUsed}
			onLoadMore={handleLoadMore}
		/>
	{/if}

	<div class="page-spacer-sm"></div>
	<SubscribeCard />
</section>
