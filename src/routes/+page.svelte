<script lang="ts">
	import { HERO_CONTENT, SITE_URL } from '#lib/data/site.js';
</script>

<svelte:head>
	<title>Gabriel Navarro, PhD</title>
	<meta
		name="description"
		content="Computational scientist bridging machine learning and biology—genome language models, protein design, and scalable cloud-native omics tools."
	/>
	<link rel="canonical" href={SITE_URL} />
</svelte:head>

<section class="hero-surface py-12 md:py-20">
	<div class="page-spacer-md"></div>
	<div class="grid grid-cols-1 items-center gap-12 md:grid-cols-2">
		<div>
			<h1 class="factory-title">{HERO_CONTENT.greeting.toUpperCase()}</h1>
			<div class="factory-sub">
				{#each HERO_CONTENT.paragraphs as paragraph, i (i)}
					<p>{paragraph}</p>
				{/each}
			</div>
		</div>

		<a
			href={HERO_CONTENT.linkedinUrl}
			target="_blank"
			rel="noopener noreferrer"
			class="hero-portrait-frame flex items-center justify-center"
		>
			<img
				src={HERO_CONTENT.portraitUrl}
				alt={HERO_CONTENT.portraitAlt}
				class="hero-portrait-img"
			/>
		</a>
	</div>
	<div class="page-spacer-md"></div>
</section>
