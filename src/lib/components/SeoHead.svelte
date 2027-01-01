<script lang="ts">
	import { SITE_TITLE, SITE_URL } from '#lib/data/site.js';

	interface Props {
		title: string;
		description: string;
		canonicalPath: string;
		ogImagePath?: string;
		ogImageAlt?: string;
		ogType?: 'website' | 'article' | 'profile';
		publishedTime?: string;
		tags?: string[];
		jsonLd?: Record<string, unknown> | Array<Record<string, unknown>>;
		noindex?: boolean;
	}

	let {
		title,
		description,
		canonicalPath,
		ogImagePath = '/og/home.png',
		ogImageAlt = title,
		ogType = 'website',
		publishedTime = undefined,
		tags = [],
		jsonLd = undefined,
		noindex = false
	}: Props = $props();

	const canonicalUrl = $derived(
		canonicalPath === '/' ? `${SITE_URL}/` : `${SITE_URL}${canonicalPath}`
	);
	const ogImageUrl = $derived(
		ogImagePath.startsWith('http') ? ogImagePath : `${SITE_URL}${ogImagePath}`
	);
	const jsonLdScriptTag = $derived.by(() => {
		if (!jsonLd || noindex) return '';
		const safeJson = JSON.stringify(jsonLd).replace(/</g, '\\u003c');
		return `<scr` + `ipt type="application/ld+json">${safeJson}</scr` + `ipt>`;
	});
</script>

<svelte:head>
	<title>{title}</title>
	<meta name="description" content={description} />
	{#if noindex}
		<meta name="robots" content="noindex, nofollow, noarchive" />
	{:else}
		<link rel="canonical" href={canonicalUrl} />

		<meta property="og:title" content={title} />
		<meta property="og:description" content={description} />
		<meta property="og:type" content={ogType} />
		<meta property="og:url" content={canonicalUrl} />
		<meta property="og:site_name" content={SITE_TITLE} />
		<meta property="og:image" content={ogImageUrl} />
		<meta property="og:image:width" content="1200" />
		<meta property="og:image:height" content="630" />
		<meta property="og:image:alt" content={ogImageAlt} />

		<meta name="twitter:card" content="summary_large_image" />
		<meta name="twitter:title" content={title} />
		<meta name="twitter:description" content={description} />
		<meta name="twitter:image" content={ogImageUrl} />
		<meta name="twitter:image:alt" content={ogImageAlt} />

		{#if ogType === 'article' && publishedTime}
			<meta property="article:published_time" content={publishedTime} />
		{/if}
		{#if ogType === 'article' && tags.length > 0}
			{#each tags as tag (tag)}
				<meta property="article:tag" content={tag} />
			{/each}
		{/if}

		{#if jsonLdScriptTag}
			{@html jsonLdScriptTag}
		{/if}
	{/if}
</svelte:head>
