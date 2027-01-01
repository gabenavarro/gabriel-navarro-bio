<script lang="ts">
	import Dialog from '#lib/components/ui/Dialog.svelte';
	import { uiModalStore } from '#lib/stores/ui-modals.svelte.js';
	import type { SessionResponse } from '#lib/types/engagement.js';

	let {
		session = null,
		onSignedOut
	}: {
		session?: SessionResponse | null;
		onSignedOut?: () => void;
	} = $props();

	const encodedReturn = $derived(encodeURIComponent(uiModalStore.authReturnTo || '/blogs'));

	async function handleSignOut() {
		await fetch('/auth/logout', { method: 'POST' });
		uiModalStore.authModalOpen = false;
		onSignedOut?.();
		window.location.reload();
	}
</script>

<Dialog
	bind:open={uiModalStore.authModalOpen}
	eyebrow="ACCOUNT"
	title={session?.user ? 'Signed In' : 'Sign In'}
	description={session?.user
		? 'Manage your active session.'
		: 'Sign in to join technical discussions or access Studio.'}
	size="sm"
>
	{#if session?.user}
		<div class="space-y-4">
			<div
				class="flex items-center gap-3 rounded-md border border-[var(--border-subtle)] bg-[var(--surface-elevated)] p-3"
			>
				{#if session.user.avatarUrl}
					<img
						src={session.user.avatarUrl}
						alt={session.user.name}
						class="h-10 w-10 rounded-full object-cover"
					/>
				{/if}
				<div class="min-w-0">
					<p class="truncate font-medium text-[var(--ink-primary)]">{session.user.name}</p>
					<p class="truncate font-mono text-xs text-[var(--ink-muted)]">
						{session.user.provider.toUpperCase()}
						{session.user.isVaultOwner ? ' · OWNER' : ''}
					</p>
				</div>
			</div>

			<div class="flex flex-wrap gap-2">
				{#if session.user.isVaultOwner}
					<a
						href="/studio"
						class="factory-btn factory-btn-primary"
						onclick={() => (uiModalStore.authModalOpen = false)}
					>
						Open Studio
					</a>
				{/if}
				<button type="button" class="factory-btn factory-btn-outline" onclick={handleSignOut}>
					Sign Out
				</button>
			</div>
		</div>
	{:else}
		<div class="space-y-3">
			{#if session?.providers.google}
				<a
					href={`/auth/google?returnTo=${encodedReturn}`}
					class="factory-btn factory-btn-primary block w-full text-center"
				>
					Continue with Google
				</a>
			{/if}
			{#if session?.providers.github}
				<a
					href={`/auth/github?returnTo=${encodedReturn}`}
					class="factory-btn factory-btn-outline block w-full text-center"
				>
					Continue with GitHub
				</a>
			{/if}
			{#if !session?.providers.google && !session?.providers.github}
				<p class="text-sm text-[var(--ink-muted)]">
					OAuth sign-in providers are not configured in this environment.
				</p>
			{/if}
		</div>
	{/if}
</Dialog>
