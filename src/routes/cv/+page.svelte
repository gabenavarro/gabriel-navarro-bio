<script lang="ts">
	import Card from '#lib/components/Card.svelte';
	import { diagramFor } from '#lib/components/cv/diagrams.js';
	import { EDUCATION, EXPERIENCES, PATENTS, PUBLICATIONS, SKILLS } from '#lib/data/cv.js';
</script>

<svelte:head>
	<title>Gabriel - CV</title>
	<meta
		name="description"
		content="Curriculum Vitae for Gabriel Navarro, PhD — Computational Biology, Foundation Models, Patents, and Peer-Reviewed Publications."
	/>
</svelte:head>

<div>
	<div class="page-spacer-md"></div>
	<h1 class="factory-title factory-title-tight-bottom">CURRICULUM</h1>
	<h1 class="factory-title factory-title-tight-bottom">VITAE</h1>

	<!-- Work Experience -->
	<section>
		<div class="cv-section-header">
			<div class="factory-label">WORK EXPERIENCE</div>
		</div>

		{#each EXPERIENCES as exp (exp.company)}
			{@const svg = diagramFor(exp.company)}
			<Card padding="lg" class="cv-experience-card">
				<div class="grid grid-cols-12 gap-6">
					<div class="cv-date-col col-span-12 md:col-span-3">
						{#if svg}
							<div class="cv-date-bg">{@html svg}</div>
						{/if}
						<div class="cv-date-pill-wrap">
							<p class="cv-date-pill">{exp.period}</p>
						</div>
					</div>

					<div class="col-span-12 md:col-span-9">
						<h3 class="cv-role-title">{exp.title.toUpperCase()}</h3>
						<p class="cv-company">{exp.company.toUpperCase()}</p>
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
	<section>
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
						<h3 class="cv-role-title">{edu.degree.toUpperCase()}</h3>
						<p class="cv-company-tight">{edu.school.toUpperCase()}</p>
					</div>
				</div>
			</Card>
		{/each}
	</section>

	<div class="page-spacer-md"></div>

	<!-- Skills -->
	<section>
		<div class="cv-section-header">
			<div class="factory-label">SKILLS</div>
		</div>

		<div class="grid grid-cols-1 gap-8 md:grid-cols-3">
			{#each SKILLS as group (group.category)}
				<Card padding="md">
					<h3 class="cv-skill-category-title">{group.category.toUpperCase()}</h3>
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
	<section>
		<div class="cv-section-header">
			<div class="factory-label">PATENTS</div>
		</div>

		<div class="grid grid-cols-1 gap-8 md:grid-cols-2">
			{#each PATENTS as patent (patent.link)}
				<Card padding="md" class="cv-patent-card">
					<p class="cv-period-tight">{patent.year}</p>
					<h3 class="cv-patent-title">{patent.title.toUpperCase()}</h3>
					<p class="cv-patent-authors">{patent.authors}</p>
					<a href={patent.link} target="_blank" rel="noopener noreferrer" class="cv-patent-link">
						VIEW PATENT →
					</a>
				</Card>
			{/each}
		</div>
	</section>

	<div class="page-spacer-md"></div>

	<!-- Publications -->
	<section>
		<div class="cv-section-header">
			<div class="factory-label">PUBLICATIONS</div>
		</div>

		<div class="grid grid-cols-1 gap-4">
			{#each PUBLICATIONS as pub, idx (idx)}
				<div class="cv-publication-entry">
					<h3 class="cv-publication-title">{pub.title.toUpperCase()}</h3>
					<p class="cv-publication-authors">{pub.authors}</p>
					<p class="cv-publication-info">{pub.info}</p>
				</div>
			{/each}
		</div>
	</section>
</div>
