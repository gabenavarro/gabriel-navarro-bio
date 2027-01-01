<script lang="ts">
	import Button from '#lib/components/Button.svelte';
	import Dialog from '#lib/components/ui/Dialog.svelte';

	interface PreflightCheck {
		id: string;
		label: string;
		passed: boolean;
		detail?: string;
	}

	interface Props {
		open: boolean;
		kind: 'blog' | 'project';
		slug: string;
		title: string;
		checks: PreflightCheck[];
		loadingChecks?: boolean;
		submitting?: boolean;
		onConfirm: () => void | Promise<void>;
	}

	let {
		open = $bindable(false),
		kind,
		slug,
		title,
		checks,
		loadingChecks = false,
		submitting = false,
		onConfirm
	}: Props = $props();

	const publicPath = $derived(kind === 'blog' ? `/blogs/slug/${slug}` : `/projects/${slug}`);
</script>

<Dialog
	bind:open
	role="alertdialog"
	eyebrow="PUBLISH TO PUBLIC"
	title={`Promote "${title}"?`}
	description="Confirm that this item is ready to appear publicly across routes, RSS, and sitemap."
	size="md"
	dismissible={!submitting}
>
	<div class="space-y-4">
		<div
			class="rounded-md border border-[var(--border-subtle)] bg-[var(--surface-elevated)] p-3 font-mono text-xs text-[var(--ink-secondary)]"
		>
			<p>URL: <span class="text-[var(--ink-primary)]">{publicPath}</span></p>
			<p class="mt-1">Indexed in /sitemap.xml, /feed.xml, and /og/ previews.</p>
		</div>

		<div>
			<p
				class="mb-2 font-mono text-[11px] font-semibold tracking-wider text-[var(--ink-muted)] uppercase"
			>
				Preflight Checks
			</p>
			{#if loadingChecks}
				<p class="font-mono text-xs text-[var(--ink-muted)]">Running preflight checks...</p>
			{:else if checks.length === 0}
				<p class="font-mono text-xs text-[var(--ink-muted)]">No automated checks returned.</p>
			{:else}
				<ul class="space-y-2 text-sm">
					{#each checks as check (check.id)}
						<li class="flex items-start justify-between gap-3">
							<span
								class={check.passed ? 'text-[var(--ink-primary)]' : 'text-[var(--status-danger)]'}
							>
								{check.passed ? '✓' : '✕'}
								{check.label}
							</span>
							{#if check.detail}
								<span class="shrink-0 font-mono text-[11px] text-[var(--ink-muted)]">
									{check.detail}
								</span>
							{/if}
						</li>
					{/each}
				</ul>
			{/if}
		</div>
	</div>

	{#snippet footer()}
		<Button variant="outline" disabled={submitting} onclick={() => (open = false)}>Cancel</Button>
		<Button variant="primary" disabled={submitting || loadingChecks} onclick={onConfirm}>
			{submitting ? 'Publishing...' : 'Publish to Public'}
		</Button>
	{/snippet}
</Dialog>
