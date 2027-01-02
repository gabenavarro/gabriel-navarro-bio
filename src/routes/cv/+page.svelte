<script lang="ts">
	import Card from '#lib/components/Card.svelte';
	import EditorialSpread from '#lib/components/editorial/EditorialSpread.svelte';
	import SeoHead from '#lib/components/SeoHead.svelte';
	import { toastStore } from '#lib/stores/toast.svelte.js';
	import { GOOGLE_SCHOLAR_URL, PERSON_SAME_AS, SITE_URL } from '#lib/data/site.js';
	import {
		ADVISORY_ENGAGEMENT,
		CV_EXECUTIVE_PROFILE,
		EDUCATION,
		EXPERIENCES,
		PATENTS,
		PUBLICATIONS,
		SKILLS,
		resolveEntryUrl,
		type PublicationEntry
	} from '#lib/data/cv.js';
	import { attachScrollSpy } from '#lib/utils/scroll-spy.svelte.js';

	const peerReviewedArticles = PUBLICATIONS.filter((p) => (p.kind ?? 'article') === 'article').map(
		(pub) => ({ pub, href: resolveEntryUrl(pub) })
	);
	const conferenceAbstracts = PUBLICATIONS.filter((p) => p.kind === 'abstract').map((pub) => ({
		pub,
		href: resolveEntryUrl(pub)
	}));
	const patentRows = PATENTS.map((patent) => ({
		patent,
		href: resolveEntryUrl(patent)
	}));

	const CV_SECTIONS = [
		{ id: 'experience', label: `Experience (${EXPERIENCES.length})` },
		{ id: 'education', label: `Education (${EDUCATION.length})` },
		{ id: 'skills', label: `Skills (${SKILLS.length})` },
		{ id: 'patents', label: `Patents (${PATENTS.length} Granted)` },
		{
			id: 'publications',
			label: `Publications (${peerReviewedArticles.length} Articles · ${conferenceAbstracts.length} Abstracts)`
		}
	];

	let activeSection = $state('experience');

	$effect(() => {
		return attachScrollSpy(
			CV_SECTIONS.map((s) => ({ id: s.id, text: s.label })),
			(target) => {
				activeSection = target.id;
			},
			140
		);
	});

	const cvDescription =
		'Curriculum Vitae for Gabriel Navarro, PhD: Head of Bioinformatics & Machine Learning, 2B–8B genomic and protein foundation models, 3 granted US patents, and 600+ citations.';

	const cvJsonLd = {
		'@context': 'https://schema.org',
		'@type': 'ProfilePage',
		url: `${SITE_URL}/cv`,
		mainEntity: {
			'@type': 'Person',
			name: 'Gabriel Navarro, PhD',
			jobTitle: 'Head of Bioinformatics and Machine Learning',
			description: CV_EXECUTIVE_PROFILE.summary,
			url: `${SITE_URL}/cv`,
			sameAs: PERSON_SAME_AS,
			alumniOf: EDUCATION.map((e) => ({ '@type': 'CollegeOrUniversity', name: e.school })),
			knowsAbout: SKILLS.flatMap((g) => g.items.slice(0, 2))
		}
	};

	type PubFilter = 'all' | 'first' | 'abstracts';
	let pubFilter = $state<PubFilter>('all');

	const visibleArticles = $derived(
		pubFilter === 'abstracts'
			? []
			: pubFilter === 'first'
				? peerReviewedArticles.filter(
						(r) => r.pub.coFirst || r.pub.authors.startsWith('Navarro, G.')
					)
				: peerReviewedArticles
	);
	const visibleAbstracts = $derived(
		pubFilter === 'first'
			? conferenceAbstracts.filter((r) => r.pub.coFirst || r.pub.authors.startsWith('Navarro, G.'))
			: conferenceAbstracts
	);

	function extractYear(info: string): string {
		const match = info.match(/\b(20\d{2}|19\d{2})\b/);
		return match ? match[1] : '';
	}

	function buildPubBibtex(pub: PublicationEntry): string {
		const year = extractYear(pub.info) || '2026';
		const slug = pub.title
			.toLowerCase()
			.replace(/[^a-z0-9]+/g, '')
			.slice(0, 18);
		const entryType = pub.kind === 'abstract' ? 'inproceedings' : 'article';
		const lines = [
			`@${entryType}{navarro${year}${slug},`,
			`  title = {${pub.title}},`,
			`  author = {${pub.authors.replace(/‡/g, '')}},`,
			`  ${pub.kind === 'abstract' ? 'booktitle' : 'journal'} = {${pub.info}},`,
			`  year = {${year}}${pub.doi ? ',' : ''}`
		];
		if (pub.doi) lines.push(`  doi = {${pub.doi}}`);
		lines.push('}');
		return lines.join('\n');
	}

	async function copyBibtex(pub: PublicationEntry) {
		try {
			await navigator.clipboard.writeText(buildPubBibtex(pub));
			toastStore.success('Copied BibTeX citation');
		} catch {
			toastStore.error('Clipboard unavailable');
		}
	}

	function splitHighlightedAuthor(authors: string): Array<{ text: string; highlight: boolean }> {
		const parts = authors.split(/(Navarro, G\.‡?)/g);
		return parts
			.filter((part) => part.length > 0)
			.map((part) => ({
				text: part,
				highlight: part.startsWith('Navarro, G.')
			}));
	}
</script>

<SeoHead
	title="Curriculum Vitae | Gabriel Navarro, PhD"
	description={cvDescription}
	canonicalPath="/cv"
	ogImagePath="/og/cv.png"
	ogType="profile"
	jsonLd={cvJsonLd}
/>

<div>
	<div class="page-spacer-md"></div>
	<div class="cv-header-row">
		<div>
			<div class="factory-label">CURRICULUM VITAE</div>
			<h1 class="factory-title factory-title-tight-bottom">Gabriel Navarro, PhD</h1>
		</div>

		<div class="cv-header-actions">
			<span class="cv-location-badge">{CV_EXECUTIVE_PROFILE.location}</span>
			<button
				type="button"
				class="factory-btn factory-btn-primary cv-print-btn"
				onclick={() => window.print()}
			>
				PRINT / SAVE PDF
			</button>
		</div>
	</div>

	<div class="cv-print-contact" aria-hidden="true">
		<span>{CV_EXECUTIVE_PROFILE.headline}</span>
		<span>·</span>
		<span>{CV_EXECUTIVE_PROFILE.location}</span>
		<span>·</span>
		<span>gabriel.navarro.bio</span>
		<span>·</span>
		<span>linkedin.com/in/gcnavarro</span>
		<span>·</span>
		<span>github.com/gabenavarro</span>
		<span>·</span>
		<span>scholar.google.com/citations?user=ftHQZfwAAAAJ</span>
		<span>·</span>
		<span>gchinonavarro@gmail.com</span>
	</div>

	<p class="factory-sub cv-intro">
		{CV_EXECUTIVE_PROFILE.summary}
	</p>

	<div class="cv-kpi-grid" aria-label="Executive career highlights">
		{#each CV_EXECUTIVE_PROFILE.metrics as item (item.label)}
			{#if item.href}
				<a
					href={item.href}
					target="_blank"
					rel="noopener noreferrer"
					class="cv-kpi-card cv-kpi-card-link"
				>
					<div class="cv-kpi-value">{item.value}</div>
					<div class="cv-kpi-label">{item.label} <span aria-hidden="true">↗</span></div>
					<div class="cv-kpi-detail">{item.detail}</div>
				</a>
			{:else}
				<div class="cv-kpi-card">
					<div class="cv-kpi-value">{item.value}</div>
					<div class="cv-kpi-label">{item.label}</div>
					<div class="cv-kpi-detail">{item.detail}</div>
				</div>
			{/if}
		{/each}
	</div>

	<nav class="cv-jump-nav cv-sticky-rail chip-scroll-row print:hidden" aria-label="CV sections">
		{#each CV_SECTIONS as sec (sec.id)}
			<a
				href={`#${sec.id}`}
				class={[
					'cv-jump-link shrink-0',
					{
						'border-[var(--accent-primary)] text-[var(--accent-primary)]': activeSection === sec.id
					}
				]}
				aria-current={activeSection === sec.id ? 'location' : undefined}
			>
				{sec.label}
			</a>
		{/each}
	</nav>

	<!-- Work Experience -->
	<section id="experience" class="cv-section">
		<div class="cv-section-header">
			<h2 class="factory-label">WORK EXPERIENCE</h2>
		</div>

		{#each EXPERIENCES as exp, expIdx (exp.company)}
			<div class="cv-experience-card">
				<EditorialSpread variant="asymmetric-35-65" hairline={true} stickyPrimary={true}>
					{#snippet primary()}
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
					{/snippet}

					{#snippet secondary()}
						<div class="cv-exp-details">
							<div class="cv-role-meta">
								<span class="cv-company">{exp.company.toUpperCase()}</span>
								<span class="cv-period-tag">{exp.period}</span>
							</div>
							<h3 class="cv-role-title">{exp.title}</h3>
							{#if exp.scope}
								<p class="cv-role-scope">{exp.scope}</p>
							{/if}
							<ul class="cv-bullets">
								{#each exp.bullets as bullet, idx (idx)}
									<li class="cv-bullet">{bullet}</li>
								{/each}
							</ul>
						</div>
					{/snippet}
				</EditorialSpread>
			</div>
		{/each}
	</section>

	<div class="page-spacer-md"></div>

	<!-- Education -->
	<section id="education" class="cv-section">
		<div class="cv-section-header">
			<h2 class="factory-label">EDUCATION</h2>
		</div>

		<div class="cv-edu-list">
			{#each EDUCATION as edu (edu.school)}
				<div class="cv-edu-row">
					<div class="grid grid-cols-12 gap-4">
						<div class="col-span-12 md:col-span-3">
							<p class="cv-period">{edu.period}</p>
						</div>
						<div class="col-span-12 md:col-span-9">
							<h3 class="cv-role-title">{edu.degree}</h3>
							<p class="cv-company-tight">{edu.school.toUpperCase()}</p>
							{#if edu.advisor}
								<p class="cv-edu-advisor">{edu.advisor}</p>
							{/if}
							{#if edu.focus}
								<p class="cv-edu-focus">{edu.focus}</p>
							{/if}
						</div>
					</div>
				</div>
			{/each}
		</div>
	</section>

	<div class="page-spacer-md"></div>

	<!-- Skills -->
	<section id="skills" class="cv-section">
		<div class="cv-section-header">
			<h2 class="factory-label">SKILLS</h2>
		</div>

		<div class="cv-skills-grid">
			{#each SKILLS as group (group.category)}
				<div class="cv-skill-group">
					<h3 class="cv-skill-category-title">{group.category}</h3>
					<ul class="cv-skill-list">
						{#each group.items as item, idx (idx)}
							<li class="cv-skill-item">{item}</li>
						{/each}
					</ul>
				</div>
			{/each}
		</div>
	</section>

	<div class="page-spacer-md"></div>

	<!-- Patents -->
	<section id="patents" class="cv-section">
		<div class="cv-section-header">
			<h2 class="factory-label">PATENTS</h2>
		</div>

		<div class="cv-ledger">
			{#each patentRows as row (row.patent.patentNumber ?? row.patent.title)}
				<div class="cv-ledger-row">
					<div class="cv-ledger-index">{row.patent.year}</div>
					<div class="min-w-0">
						<h3 class="cv-patent-title">
							{#if row.href}
								<a
									href={row.href}
									target="_blank"
									rel="noopener noreferrer"
									class="cv-publication-link"
								>
									{row.patent.title} <span aria-hidden="true">↗</span>
								</a>
							{:else}
								{row.patent.title}
							{/if}
						</h3>
						<p class="cv-patent-authors mb-1">{row.patent.authors}</p>
						<div class="cv-publication-meta">
							{#if row.patent.patentNumber}
								<span class="cv-publication-info">{row.patent.patentNumber}</span>
							{/if}
							{#if row.patent.assignee}
								<span class="cv-doi-link no-underline">{row.patent.assignee}</span>
							{/if}
						</div>
						{#if row.patent.relatedFilings && row.patent.relatedFilings.length > 0}
							<ul class="cv-patent-related mt-2 mb-0">
								{#each row.patent.relatedFilings as filing (filing.number)}
									<li>
										<span class="cv-patent-related-label">{filing.label}:</span>
										{#if filing.url}
											<a
												href={filing.url}
												target="_blank"
												rel="noopener noreferrer"
												class="cv-doi-link"
											>
												{filing.number} ↗
											</a>
										{:else}
											<span>{filing.number}</span>
										{/if}
										<span class="cv-status-badge" data-status={filing.status.toLowerCase()}>
											{filing.status}
										</span>
									</li>
								{/each}
							</ul>
						{/if}
					</div>
					<div class="cv-ledger-actions">
						{#if row.patent.status}
							<span class="cv-status-badge" data-status={row.patent.status.toLowerCase()}>
								{row.patent.status}
							</span>
						{/if}
						{#if row.href}
							<a
								href={row.href}
								target="_blank"
								rel="noopener noreferrer"
								class="cv-cite-btn no-underline"
							>
								View ↗
							</a>
						{/if}
					</div>
				</div>
			{/each}
		</div>
	</section>

	<div class="page-spacer-md"></div>

	{#snippet publicationRow(pub: PublicationEntry, href: string | undefined, idxLabel: string)}
		<div class="cv-ledger-row">
			<div class="cv-ledger-index">{extractYear(pub.info) || idxLabel}</div>
			<div class="min-w-0">
				<h4 class="cv-publication-title">
					{#if href}
						<a {href} target="_blank" rel="noopener noreferrer" class="cv-publication-link">
							{pub.title} <span aria-hidden="true">↗</span>
						</a>
					{:else}
						{pub.title}
					{/if}
				</h4>
				<p class="cv-publication-authors">
					{#each splitHighlightedAuthor(pub.authors) as seg, sIdx (sIdx)}
						{#if seg.highlight}
							<strong class="cv-author-self">{seg.text}</strong>
						{:else}
							{seg.text}
						{/if}
					{/each}
				</p>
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
					{#if pub.coFirst}
						<span class="cv-status-badge">Co-first author</span>
					{/if}
				</div>
			</div>
			<div class="cv-ledger-actions">
				{#if pub.status}
					<span class="cv-status-badge" data-status={pub.status.toLowerCase()}>
						{pub.status}
					</span>
				{/if}
				<button type="button" class="cv-cite-btn" onclick={() => void copyBibtex(pub)}>
					BibTeX
				</button>
			</div>
		</div>
	{/snippet}

	<!-- Publications -->
	<section id="publications" class="cv-section">
		<div class="cv-section-header">
			<h2 class="factory-label">PUBLICATIONS</h2>
			<div class="cv-section-header-meta">
				<div class="blog-sort-group print:hidden" role="group" aria-label="Filter publications">
					<button
						type="button"
						class={['tag-chip', { active: pubFilter === 'all' }]}
						aria-pressed={pubFilter === 'all'}
						onclick={() => (pubFilter = 'all')}
					>
						All ({peerReviewedArticles.length + conferenceAbstracts.length})
					</button>
					<button
						type="button"
						class={['tag-chip', { active: pubFilter === 'first' }]}
						aria-pressed={pubFilter === 'first'}
						onclick={() => (pubFilter = 'first')}
					>
						First / Co-first
					</button>
					<button
						type="button"
						class={['tag-chip', { active: pubFilter === 'abstracts' }]}
						aria-pressed={pubFilter === 'abstracts'}
						onclick={() => (pubFilter = 'abstracts')}
					>
						Abstracts ({conferenceAbstracts.length})
					</button>
				</div>
				<a href={GOOGLE_SCHOLAR_URL} target="_blank" rel="noopener noreferrer" class="cv-doi-link">
					Google Scholar ↗
				</a>
				<p class="cv-co-first-note">‡ Equal contribution (co-first author)</p>
			</div>
		</div>

		{#if visibleArticles.length > 0}
			<h3 class="cv-subsection-label">Peer-Reviewed Articles ({visibleArticles.length})</h3>
			<div class="cv-ledger">
				{#each visibleArticles as row, idx (row.pub.doi ?? row.pub.title)}
					{@render publicationRow(row.pub, row.href, String(idx + 1).padStart(2, '0'))}
				{/each}
			</div>
		{/if}

		{#if visibleAbstracts.length > 0}
			<h3 class="cv-subsection-label">Conference Abstracts ({visibleAbstracts.length})</h3>
			<div class="cv-ledger">
				{#each visibleAbstracts as row, idx (row.pub.doi ?? row.pub.title)}
					{@render publicationRow(row.pub, row.href, `A${idx + 1}`)}
				{/each}
			</div>
		{/if}
	</section>

	<Card padding="lg" class="cv-advisory-card">
		<div class="factory-label">{ADVISORY_ENGAGEMENT.eyebrow}</div>
		<h2 class="cv-role-title">{ADVISORY_ENGAGEMENT.title}</h2>
		<p class="home-advisory-desc">{ADVISORY_ENGAGEMENT.description}</p>
		<div class="cv-advisory-chips">
			{#each ADVISORY_ENGAGEMENT.areas as area (area)}
				<span class="cv-status-badge">{area}</span>
			{/each}
		</div>
		<div class="home-advisory-actions">
			<a href={ADVISORY_ENGAGEMENT.emailHref} class="factory-btn factory-btn-primary">
				Discuss advisory or leadership →
			</a>
			<a href="/projects" class="factory-btn factory-btn-outline">View projects &amp; code</a>
		</div>
	</Card>
</div>
