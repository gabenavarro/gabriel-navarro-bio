<script lang="ts">
	import type { PageProps } from './$types';
	import Button from '#lib/components/Button.svelte';
	import SeoHead from '#lib/components/SeoHead.svelte';

	let { data }: PageProps = $props();

	let busyKey = $state<string | null>(null);
	let statusMessage = $state<string | null>(null);
	let errorMessage = $state<string | null>(null);

	async function updateVisibility(
		kind: 'blog' | 'project',
		slug: string,
		mode: 'force_public' | 'force_private',
		expectedVersion: number
	) {
		busyKey = `${kind}:${slug}`;
		statusMessage = null;
		errorMessage = null;
		try {
			const res = await fetch('/api/admin/visibility', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ kind, slug, mode, expectedVersion })
			});
			const body = (await res.json()) as { error?: string; reauthUrl?: string };
			if (!res.ok) {
				if (body.reauthUrl) {
					window.location.href = body.reauthUrl;
					return;
				}
				errorMessage = body.error ?? 'Failed to update visibility.';
				return;
			}
			statusMessage = `Updated ${kind} "${slug}" to ${mode === 'force_public' ? 'public' : 'private'}. Reloading...`;
			window.location.reload();
		} catch {
			errorMessage = 'Network error updating visibility.';
		} finally {
			busyKey = null;
		}
	}
</script>

<SeoHead
	title="Studio | Gabriel Navarro"
	description="Private publishing control room"
	canonicalPath="/studio"
	noindex={true}
/>

<section class="factory-container py-12">
	<div
		class="mb-8 flex flex-wrap items-end justify-between gap-4 border-b border-[var(--border-subtle)] pb-6"
	>
		<div>
			<p class="factory-label">PRIVATE STUDIO · {data.appMode.toUpperCase()}</p>
			<h1 class="factory-title mt-2">Publishing Control Room</h1>
			<p class="mt-2 max-w-[60ch] text-sm text-[var(--ink-secondary)]">
				Preview unpublished drafts and private project manifests, check readiness, and promote or
				demote items explicitly.
			</p>
		</div>
		<span class="font-mono text-xs text-[var(--ink-muted)]">
			STORE: {data.visibilityBackend.toUpperCase()}
		</span>
	</div>

	{#if statusMessage}
		<p
			class="mb-4 rounded border border-[var(--border-subtle)] bg-[var(--surface-elevated)] px-4 py-2 font-mono text-xs text-[var(--ink-primary)]"
			role="status"
		>
			{statusMessage}
		</p>
	{/if}
	{#if errorMessage}
		<p
			class="mb-4 rounded border border-[var(--status-danger)] px-4 py-2 font-mono text-xs text-[var(--status-danger)]"
			role="alert"
		>
			{errorMessage}
		</p>
	{/if}

	<h2 class="mb-4 font-serif text-2xl font-medium">Projects ({data.projects.length})</h2>
	{#if data.projects.length === 0}
		<p class="mb-10 text-sm text-[var(--ink-muted)]">
			No project manifests found in configured GCS buckets yet.
		</p>
	{:else}
		<div
			class="mb-12 divide-y divide-[var(--border-subtle)] border-y border-[var(--border-subtle)]"
		>
			{#each data.projects as project (project.slug)}
				<div class="flex flex-wrap items-center justify-between gap-4 py-4">
					<div class="min-w-0 flex-1">
						<div class="flex flex-wrap items-center gap-2">
							<a
								href={`/studio/projects/${project.slug}`}
								class="font-medium text-[var(--ink-primary)] hover:underline"
							>
								{project.title}
							</a>
							<span class="font-mono text-[11px] tracking-wider text-[var(--ink-muted)] uppercase">
								{project.effectiveVisibility} · {project.source}
							</span>
						</div>
						<p class="mt-1 text-sm text-[var(--ink-secondary)]">{project.subtitle}</p>
					</div>
					<div class="flex items-center gap-2">
						{#if project.effectiveVisibility === 'public'}
							<Button
								variant="outline"
								onclick={() =>
									updateVisibility(
										'project',
										project.slug,
										'force_private',
										project.visibilityVersion
									)}
								disabled={busyKey === `project:${project.slug}`}
							>
								Demote
							</Button>
						{:else}
							<Button
								variant="primary"
								onclick={() =>
									updateVisibility(
										'project',
										project.slug,
										'force_public',
										project.visibilityVersion
									)}
								disabled={busyKey === `project:${project.slug}`}
							>
								Promote
							</Button>
						{/if}
					</div>
				</div>
			{/each}
		</div>
	{/if}

	<h2 class="mb-4 font-serif text-2xl font-medium">Blog Posts ({data.blogs.length})</h2>
	<div class="mb-12 divide-y divide-[var(--border-subtle)] border-y border-[var(--border-subtle)]">
		{#each data.blogs as post (post.slug)}
			<div class="flex flex-wrap items-center justify-between gap-4 py-3">
				<div class="min-w-0 flex-1">
					<div class="flex flex-wrap items-center gap-2">
						<a
							href={`/studio/blogs/${post.slug}`}
							class="font-medium text-[var(--ink-primary)] hover:underline"
						>
							{post.title}
						</a>
						<span class="font-mono text-[11px] tracking-wider text-[var(--ink-muted)] uppercase">
							{post.effectiveVisibility}
							{post.gitDefaultVisibility === 'private' ? ' · draft' : ''}
							{post.validationIssues.length > 0
								? ` · ${post.validationIssues.length} html issue(s)`
								: ''}
						</span>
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
							onclick={() =>
								updateVisibility('blog', post.slug, 'force_private', post.visibilityVersion)}
							disabled={busyKey === `blog:${post.slug}`}
						>
							Demote
						</Button>
					{:else}
						<Button
							variant="primary"
							onclick={() =>
								updateVisibility('blog', post.slug, 'force_public', post.visibilityVersion)}
							disabled={busyKey === `blog:${post.slug}`}
						>
							Promote
						</Button>
					{/if}
				</div>
			</div>
		{/each}
	</div>

	<h2 class="mb-4 font-serif text-2xl font-medium">Recent Visibility Audit</h2>
	{#if data.auditLog.length === 0}
		<p class="text-sm text-[var(--ink-muted)]">No visibility changes recorded yet.</p>
	{:else}
		<ul class="space-y-2 font-mono text-xs text-[var(--ink-secondary)]">
			{#each data.auditLog as event (event.id)}
				<li>
					{event.timestamp} · {event.kind}:{event.slug} · {event.fromMode} → {event.toMode} · {event.actorEmail}
				</li>
			{/each}
		</ul>
	{/if}
</section>
