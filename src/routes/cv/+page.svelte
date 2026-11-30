<script lang="ts">
	import Card from '#lib/components/Card.svelte';
	import {
		EDUCATION,
		EXPERIENCES,
		PATENTS,
		PUBLICATIONS,
		SKILLS,
		resolveEntryUrl
	} from '#lib/data/cv.js';
</script>

<svelte:head>
	<title>Gabriel — CV</title>
	<meta
		name="description"
		content="Curriculum Vitae for Gabriel Navarro, PhD — Computational Biology, Foundation Models, AI Systems, Patents, and Peer-Reviewed Publications."
	/>
</svelte:head>

<div>
	<div class="page-spacer-md"></div>
	<div class="factory-label">CURRICULUM VITAE</div>
	<h1 class="factory-title factory-title-tight-bottom">Curriculum Vitae</h1>
	<p class="factory-sub cv-intro">
		Computational biologist and ML leader bridging genome &amp; protein foundation models, AI
		systems, and mass spectrometry-driven discovery.
	</p>

	<nav class="cv-jump-nav" aria-label="CV sections">
		<a href="#experience" class="cv-jump-link">Experience ({EXPERIENCES.length})</a>
		<a href="#education" class="cv-jump-link">Education ({EDUCATION.length})</a>
		<a href="#skills" class="cv-jump-link">Skills ({SKILLS.length})</a>
		<a href="#patents" class="cv-jump-link">Patents ({PATENTS.length})</a>
		<a href="#publications" class="cv-jump-link">Publications ({PUBLICATIONS.length})</a>
	</nav>

	<!-- Work Experience -->
	<section id="experience" class="cv-section">
		<div class="cv-section-header">
			<div class="factory-label">WORK EXPERIENCE</div>
		</div>

		{#each EXPERIENCES as exp, expIdx (exp.company)}
			<Card padding="lg" class="cv-experience-card">
				<div class="grid grid-cols-12 items-start gap-6 md:gap-8">
					<div class="col-span-12 md:col-span-4">
						<div class="cv-exp-media">
							<img
								src={exp.image}
								alt={exp.imageAlt}
								width="768"
								height="768"
								loading={expIdx === 0 ? 'eager' : 'lazy'}
								decoding="async"
								class="cv-exp-img"
							/>
						</div>
					</div>

					<div class="col-span-12 md:col-span-8">
						<div class="cv-role-meta">
							<span class="cv-company">{exp.company.toUpperCase()}</span>
							<span class="cv-period-tag">{exp.period}</span>
						</div>
						<h3 class="cv-role-title">{exp.title}</h3>
						<ul class="cv-bullets">
							{#each exp.bullets as bullet, idx (idx)}
								<li class="cv-bullet">{bullet}</li>
							{/each}
						</ul>
					</div>
				</div>
			</Card>
		{/each}
	</section>

	<div class="page-spacer-md"></div>

	<!-- Education -->
	<section id="education" class="cv-section">
		<div class="cv-section-header">
			<div class="factory-label">EDUCATION</div>
		</div>

		{#each EDUCATION as edu (edu.school)}
			<Card padding="lg" class="cv-education-card">
				<div class="grid grid-cols-12 gap-4">
					<div class="col-span-12 md:col-span-3">
						<p class="cv-period">{edu.period}</p>
					</div>
					<div class="col-span-12 md:col-span-9">
						<h3 class="cv-role-title">{edu.degree}</h3>
						<p class="cv-company-tight">{edu.school.toUpperCase()}</p>
					</div>
				</div>
			</Card>
		{/each}
	</section>

	<div class="page-spacer-md"></div>

	<!-- Skills -->
	<section id="skills" class="cv-section">
		<div class="cv-section-header">
			<div class="factory-label">SKILLS</div>
		</div>

		<div class="grid grid-cols-1 gap-8 md:grid-cols-3">
			{#each SKILLS as group (group.category)}
				<Card padding="md">
					<h3 class="cv-skill-category-title">{group.category}</h3>
					<ul class="cv-skill-list">
						{#each group.items as item, idx (idx)}
							<li class="cv-skill-item">{item}</li>
						{/each}
					</ul>
				</Card>
			{/each}
		</div>
	</section>

	<div class="page-spacer-md"></div>

	<!-- Patents -->
	<section id="patents" class="cv-section">
		<div class="cv-section-header">
			<div class="factory-label">PATENTS</div>
		</div>

		<div class="grid grid-cols-1 gap-8 md:grid-cols-2">
			{#each PATENTS as patent (patent.patentNumber ?? patent.title)}
				{@const href = resolveEntryUrl(patent)}
				<Card padding="md" class="cv-patent-card">
					<div class="cv-record-meta">
						<span class="cv-period-tight">
							{patent.year}{#if patent.patentNumber}
								· <span class="cv-patent-number">{patent.patentNumber}</span>
							{/if}
						</span>
						{#if patent.status}
							<span class="cv-status-badge" data-status={patent.status.toLowerCase()}>
								{patent.status}
							</span>
						{/if}
					</div>
					<h3 class="cv-patent-title">{patent.title}</h3>
					<p class="cv-patent-authors">{patent.authors}</p>
					{#if href}
						<a {href} target="_blank" rel="noopener noreferrer" class="cv-patent-link">
							VIEW PATENT ↗
						</a>
					{:else}
						<span class="cv-patent-pending">APPLICATION PENDING</span>
					{/if}
				</Card>
			{/each}
		</div>
	</section>

	<div class="page-spacer-md"></div>

	<!-- Publications -->
	<section id="publications" class="cv-section">
		<div class="cv-section-header">
			<div class="factory-label">PUBLICATIONS</div>
		</div>

		<div class="grid grid-cols-1 gap-4">
			{#each PUBLICATIONS as pub, idx (idx)}
				{@const href = resolveEntryUrl(pub)}
				<div class="cv-publication-entry">
					<h3 class="cv-publication-title">
						{#if href}
							<a {href} target="_blank" rel="noopener noreferrer" class="cv-publication-link">
								{pub.title} <span aria-hidden="true">↗</span>
							</a>
						{:else}
							{pub.title}
						{/if}
					</h3>
					<p class="cv-publication-authors">{pub.authors}</p>
					<div class="cv-publication-meta">
						<span class="cv-publication-info">{pub.info}</span>
						{#if pub.doi}
							<a
								href={`https://doi.org/${pub.doi}`}
								target="_blank"
								rel="noopener noreferrer"
								class="cv-doi-link"
							>
								DOI: {pub.doi}
							</a>
						{/if}
						{#if pub.status}
							<span class="cv-status-badge" data-status={pub.status.toLowerCase()}>
								{pub.status}
							</span>
						{/if}
					</div>
				</div>
			{/each}
		</div>
	</section>
</div>
