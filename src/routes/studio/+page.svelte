<script lang="ts">
	import type { PageProps } from './$types';
	import Button from '#lib/components/Button.svelte';
	import SeoHead from '#lib/components/SeoHead.svelte';
	import PromoteConfirmModal from '#lib/components/modals/PromoteConfirmModal.svelte';
	import { toastStore } from '#lib/stores/toast.svelte.js';
	import { OptimisticQueue } from '#lib/utils/optimistic.svelte.js';

	type StudioFilter = 'all' | 'private' | 'public' | 'projects' | 'blogs';

	interface PreflightCheck {
		id: string;
		label: string;
		passed: boolean;
		detail?: string;
	}

	let { data }: PageProps = $props();

	let activeFilter = $state<StudioFilter>('all');
	let blogItems = $state<typeof data.blogs>([]);
	let projectItems = $state<typeof data.projects>([]);
	const queue = new OptimisticQueue();

	$effect(() => {
		blogItems = data.blogs;
		projectItems = data.projects;
	});

	let confirmOpen = $state(false);
	let confirmTarget = $state<{
		kind: 'blog' | 'project';
		slug: string;
		title: string;
		expectedVersion: number;
	} | null>(null);
	let preflightChecks = $state<PreflightCheck[]>([]);
	let loadingPreflight = $state(false);
	let submittingPromote = $state(false);

	const visibleProjects = $derived.by(() => {
		if (activeFilter === 'blogs') return [];
		if (activeFilter === 'private') {
			return projectItems.filter((p) => p.effectiveVisibility === 'private');
		}
		if (activeFilter === 'public') {
			return projectItems.filter((p) => p.effectiveVisibility === 'public');
		}
		return projectItems;
	});

	const visibleBlogs = $derived.by(() => {
		if (activeFilter === 'projects') return [];
		if (activeFilter === 'private') {
			return blogItems.filter((b) => b.effectiveVisibility === 'private');
		}
		if (activeFilter === 'public') {
			return blogItems.filter((b) => b.effectiveVisibility === 'public');
		}
		return blogItems;
	});

	const counts = $derived({
		all: projectItems.length + blogItems.length,
		private:
			projectItems.filter((p) => p.effectiveVisibility === 'private').length +
			blogItems.filter((b) => b.effectiveVisibility === 'private').length,
		public:
			projectItems.filter((p) => p.effectiveVisibility === 'public').length +
			blogItems.filter((b) => b.effectiveVisibility === 'public').length,
		projects: projectItems.length,
		blogs: blogItems.length,
		issues: blogItems.reduce((sum, b) => sum + b.validationIssues.length, 0)
	});

	async function openPromoteModal(
		kind: 'blog' | 'project',
		slug: string,
		title: string,
		expectedVersion: number
	) {
		confirmTarget = { kind, slug, title, expectedVersion };
		preflightChecks = [];
		loadingPreflight = true;
		confirmOpen = true;
		try {
			const res = await fetch(
				`/api/admin/visibility/preflight?kind=${encodeURIComponent(kind)}&slug=${encodeURIComponent(slug)}`
			);
			if (res.ok) {
				const body = (await res.json()) as { checks?: PreflightCheck[] };
				preflightChecks = body.checks ?? [];
			} else {
				toastStore.error('Could not run preflight checks.');
			}
		} catch {
			toastStore.error('Network error running preflight checks.');
		} finally {
			loadingPreflight = false;
		}
	}

	function applyLocalVisibility(
		kind: 'blog' | 'project',
		slug: string,
		nextVis: 'public' | 'private',
		nextVersion?: number
	) {
		if (kind === 'blog') {
			blogItems = blogItems.map((b) =>
				b.slug === slug
					? {
							...b,
							effectiveVisibility: nextVis,
							visibilityVersion: nextVersion ?? b.visibilityVersion
						}
					: b
			);
		} else {
			projectItems = projectItems.map((p) =>
				p.slug === slug
					? {
							...p,
							effectiveVisibility: nextVis,
							visibilityVersion: nextVersion ?? p.visibilityVersion
						}
					: p
			);
		}
	}

	async function commitVisibilityChange(
		kind: 'blog' | 'project',
		slug: string,
		title: string,
		mode: 'force_public' | 'force_private',
		expectedVersion: number
	) {
		const prevVis: 'public' | 'private' = mode === 'force_public' ? 'private' : 'public';
		const nextVis: 'public' | 'private' = mode === 'force_public' ? 'public' : 'private';

		await queue.run(`${kind}:${slug}`, {
			apply: () => {
				const snap = { vis: prevVis, ver: expectedVersion };
				applyLocalVisibility(kind, slug, nextVis);
				return snap;
			},
			commit: async (signal) => {
				const res = await fetch('/api/admin/visibility', {
					method: 'POST',
					headers: { 'Content-Type': 'application/json' },
					body: JSON.stringify({ kind, slug, mode, expectedVersion }),
					signal
				});
				const body = (await res.json()) as {
					error?: string;
					reauthUrl?: string;
					doc?: { version: number };
				};
				if (!res.ok) {
					if (body.reauthUrl) {
						window.location.href = body.reauthUrl;
						throw new Error('Redirecting to refresh Google sign-in...');
					}
					throw new Error(body.error ?? 'Failed to update visibility.');
				}
				return body;
			},
			reconcile: (body) => {
				applyLocalVisibility(kind, slug, nextVis, body.doc?.version);
				toastStore.success(
					mode === 'force_public'
						? `Published "${title}" to public.`
						: `Moved "${title}" back to private.`
				);
			},
			rollback: (snap) => {
				applyLocalVisibility(kind, slug, snap.vis, snap.ver);
			},
			onError: (msg) => {
				toastStore.error(`Couldn't update "${title}": ${msg}`);
			}
		});
	}

	async function handleConfirmPromote() {
		if (!confirmTarget) return;
		submittingPromote = true;
		const target = confirmTarget;
		confirmOpen = false;
		await commitVisibilityChange(
			target.kind,
			target.slug,
			target.title,
			'force_public',
			target.expectedVersion
		);
		submittingPromote = false;
		confirmTarget = null;
	}
</script>

<SeoHead
	title="Studio | Gabriel Navarro"
	description="Private publishing control room"
	canonicalPath="/studio"
	noindex={true}
/>

<section class="py-12">
	<div
		class="mb-8 flex flex-wrap items-end justify-between gap-4 border-b border-[var(--border-subtle)] pb-6"
	>
		<div>
			<p class="factory-label">PRIVATE STUDIO · {data.appMode.toUpperCase()}</p>
			<h1 class="factory-title">Publishing Control Room</h1>
			<p class="mt-2 max-w-[60ch] text-sm text-[var(--ink-secondary)]">
				Preview unpublished drafts and private project manifests, run preflight checks, and promote
				or demote items explicitly.
			</p>
		</div>
		<span class="font-mono text-xs text-[var(--ink-muted)]">
			STORE: {data.visibilityBackend.toUpperCase()}
		</span>
	</div>

	<div class="projects-kpi-grid mb-10" aria-label="Studio inventory metrics">
		<div class="projects-kpi-card">
			<div class="projects-kpi-label">PUBLIC</div>
			<div class="projects-kpi-value">{counts.public}</div>
			<div class="projects-kpi-note">Live on gabriel.navarro.bio</div>
		</div>
		<div class="projects-kpi-card">
			<div class="projects-kpi-label">PRIVATE / DRAFTS</div>
			<div class="projects-kpi-value">{counts.private}</div>
			<div class="projects-kpi-note">Owner-only preview</div>
		</div>
		<div class="projects-kpi-card">
			<div class="projects-kpi-label">PROJECTS</div>
			<div class="projects-kpi-value">{counts.projects}</div>
			<div class="projects-kpi-note">GCS manifest hubs</div>
		</div>
		<div class="projects-kpi-card">
			<div class="projects-kpi-label">VALIDATION ISSUES</div>
			<div class="projects-kpi-value">{counts.issues}</div>
			<div class="projects-kpi-note">{counts.issues === 0 ? 'All clean' : 'Review posts'}</div>
		</div>
	</div>

	<div class="studio-layout">
		<aside class="studio-rail" aria-label="Filter studio items">
			<nav class="chip-scroll-row flex lg:flex-col lg:gap-1">
				{#each [{ id: 'all', label: `All (${counts.all})` }, { id: 'private', label: `Private / Draft (${counts.private})` }, { id: 'public', label: `Public (${counts.public})` }, { id: 'projects', label: `Projects (${counts.projects})` }, { id: 'blogs', label: `Blogs (${counts.blogs})` }] as item (item.id)}
					<button
						type="button"
						class={[
							'min-h-10 shrink-0 rounded px-3 py-2 text-left font-mono text-xs font-semibold transition-colors',
							activeFilter === item.id
								? 'bg-[var(--accent-soft)] text-[var(--accent-primary)]'
								: 'text-[var(--ink-secondary)] hover:bg-[var(--surface-elevated)]'
						]}
						aria-pressed={activeFilter === item.id}
						onclick={() => (activeFilter = item.id as StudioFilter)}
					>
						{item.label}
					</button>
				{/each}
			</nav>
		</aside>

		<div class="min-w-0">
			{#if activeFilter !== 'blogs'}
				<h2 class="mb-4 font-serif text-2xl font-medium">Projects ({visibleProjects.length})</h2>
				{#if visibleProjects.length === 0}
					<p class="mb-10 text-sm text-[var(--ink-muted)]">
						No matching project manifests found in configured GCS buckets.
					</p>
				{:else}
					<div
						class="mb-12 divide-y divide-[var(--border-subtle)] border-y border-[var(--border-subtle)]"
					>
						{#each visibleProjects as project (project.slug)}
							<div
								class="flex flex-wrap items-center justify-between gap-4 rounded px-2 py-4 transition-colors hover:bg-[var(--surface-elevated)]"
							>
								<div class="min-w-0 flex-1">
									<div class="flex flex-wrap items-center gap-2">
										<span
											class={[
												'status-dot',
												project.effectiveVisibility === 'public' ? '' : 'status-dot-muted'
											]}
											aria-hidden="true"
										></span>
										<a
											href={`/studio/projects/${project.slug}`}
											class="font-medium text-[var(--ink-primary)] hover:underline"
										>
											{project.title}
										</a>
										<span
											class="font-mono text-[11px] tracking-wider text-[var(--ink-muted)] uppercase"
										>
											{project.effectiveVisibility} · {project.source}
										</span>
										{#if queue.pendingKeys[`project:${project.slug}`]}
											<span
												class="h-1.5 w-1.5 rounded-full bg-[var(--accent-primary)]"
												title="Syncing"
											></span>
										{/if}
									</div>
									<p class="mt-1 text-sm text-[var(--ink-secondary)]">{project.subtitle}</p>
								</div>
								<div class="flex items-center gap-2">
									{#if project.effectiveVisibility === 'public'}
										<Button
											variant="outline"
											disabled={Boolean(queue.pendingKeys[`project:${project.slug}`])}
											onclick={() =>
												void commitVisibilityChange(
													'project',
													project.slug,
													project.title,
													'force_private',
													project.visibilityVersion
												)}
										>
											Demote
										</Button>
									{:else}
										<Button
											variant="primary"
											disabled={Boolean(queue.pendingKeys[`project:${project.slug}`])}
											onclick={() =>
												void openPromoteModal(
													'project',
													project.slug,
													project.title,
													project.visibilityVersion
												)}
										>
											Promote
										</Button>
									{/if}
								</div>
							</div>
						{/each}
					</div>
				{/if}
			{/if}

			{#if activeFilter !== 'projects'}
				<h2 class="mb-4 font-serif text-2xl font-medium">Blog Posts ({visibleBlogs.length})</h2>
				<div
					class="mb-12 divide-y divide-[var(--border-subtle)] border-y border-[var(--border-subtle)]"
				>
					{#each visibleBlogs as post (post.slug)}
						<div
							class="flex flex-wrap items-center justify-between gap-4 rounded px-2 py-3 transition-colors hover:bg-[var(--surface-elevated)]"
						>
							<div class="min-w-0 flex-1">
								<div class="flex flex-wrap items-center gap-2">
									<span
										class={[
											'status-dot',
											post.validationIssues.length > 0
												? 'status-dot-danger'
												: post.effectiveVisibility === 'public'
													? ''
													: 'status-dot-muted'
										]}
										aria-hidden="true"
									></span>
									<a
										href={`/studio/blogs/${post.slug}`}
										class="font-medium text-[var(--ink-primary)] hover:underline"
									>
										{post.title}
									</a>
									<span
										class="font-mono text-[11px] tracking-wider text-[var(--ink-muted)] uppercase"
									>
										{post.effectiveVisibility}
										{post.gitDefaultVisibility === 'private' ? ' · draft' : ''}
										{post.validationIssues.length > 0
											? ` · ${post.validationIssues.length} html issue(s)`
											: ''}
									</span>
									{#if queue.pendingKeys[`blog:${post.slug}`]}
										<span
											class="h-1.5 w-1.5 rounded-full bg-[var(--accent-primary)]"
											title="Syncing"
										></span>
									{/if}
								</div>
							</div>
							<div class="flex items-center gap-2">
								<a
									href={`/studio/blogs/${post.slug}`}
									class="font-mono text-xs text-[var(--ink-secondary)] hover:underline"
								>
									Preview
								</a>
								{#if post.effectiveVisibility === 'public'}
									<Button
										variant="outline"
										disabled={Boolean(queue.pendingKeys[`blog:${post.slug}`])}
										onclick={() =>
											void commitVisibilityChange(
												'blog',
												post.slug,
												post.title,
												'force_private',
												post.visibilityVersion
											)}
									>
										Demote
									</Button>
								{:else}
									<Button
										variant="primary"
										disabled={Boolean(queue.pendingKeys[`blog:${post.slug}`])}
										onclick={() =>
											void openPromoteModal('blog', post.slug, post.title, post.visibilityVersion)}
									>
										Promote
									</Button>
								{/if}
							</div>
						</div>
					{/each}
				</div>
			{/if}

			<h2 class="mb-4 font-serif text-2xl font-medium">Recent Visibility Audit</h2>
			{#if data.auditLog.length === 0}
				<p class="text-sm text-[var(--ink-muted)]">No visibility changes recorded yet.</p>
			{:else}
				<div class="metric-table-wrap">
					<table class="metric-table font-mono text-xs">
						<thead>
							<tr>
								<th>Timestamp</th>
								<th>Resource</th>
								<th>Transition</th>
								<th>Actor</th>
							</tr>
						</thead>
						<tbody>
							{#each data.auditLog as event (event.id)}
								<tr>
									<td class="text-[var(--ink-muted)]">{event.timestamp}</td>
									<td>{event.kind}:{event.slug}</td>
									<td>{event.fromMode} → {event.toMode}</td>
									<td class="text-[var(--ink-muted)]">{event.actorEmail}</td>
								</tr>
							{/each}
						</tbody>
					</table>
				</div>
			{/if}
		</div>
	</div>
</section>

{#if confirmTarget}
	<PromoteConfirmModal
		bind:open={confirmOpen}
		kind={confirmTarget.kind}
		slug={confirmTarget.slug}
		title={confirmTarget.title}
		checks={preflightChecks}
		loadingChecks={loadingPreflight}
		submitting={submittingPromote}
		onConfirm={handleConfirmPromote}
	/>
{/if}
