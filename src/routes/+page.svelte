<script lang="ts">
	import { HERO_CONTENT, SITE_DESCRIPTION, SITE_URL } from '#lib/data/site.js';
</script>

<svelte:head>
	<title>Gabriel Navarro, PhD</title>
	<meta name="description" content={SITE_DESCRIPTION} />
	<link rel="canonical" href={SITE_URL} />
</svelte:head>

<section class="hero-surface py-12 md:py-20">
	<div class="page-spacer-md"></div>
	<div class="grid grid-cols-1 items-center gap-12 md:grid-cols-2">
		<div>
			<div class="factory-label">{HERO_CONTENT.eyebrow}</div>
			<h1 class="factory-title">{HERO_CONTENT.greeting}</h1>
			<div class="factory-sub">
				{#each HERO_CONTENT.paragraphs as paragraph, i (i)}
					<p>{paragraph}</p>
				{/each}
			</div>
			<div class="hero-cta-row">
				<a href={HERO_CONTENT.primaryCta.href} class="factory-btn factory-btn-primary">
					{HERO_CONTENT.primaryCta.label} →
				</a>
				<a href={HERO_CONTENT.secondaryCta.href} class="factory-btn factory-btn-outline">
					{HERO_CONTENT.secondaryCta.label}
				</a>
			</div>
		</div>

		<figure class="hero-visual-frame">
			<div class="hero-visual-media">
				<img
					src={HERO_CONTENT.imageUrl}
					alt={HERO_CONTENT.imageAlt}
					width="896"
					height="1200"
					fetchpriority="high"
					decoding="async"
					class="hero-visual-img"
				/>
			</div>
			<figcaption class="hero-visual-caption">{HERO_CONTENT.imageCaption}</figcaption>
		</figure>
	</div>
	<div class="page-spacer-md"></div>
</section>
