<script lang="ts">
	import { onMount } from 'svelte';
	import { SvelteMap } from 'svelte/reactivity';
	import { toastStore } from '#lib/stores/toast.svelte.js';
	import type { PostComment, SessionResponse } from '#lib/types/engagement.js';
	import { useDebounced } from '#lib/utils/debounce.svelte.js';

	type ClientComment = PostComment & {
		_optimistic?: 'pending' | 'failed';
		_error?: string;
	};

	interface Props {
		postId: string;
		comments: PostComment[];
		session: SessionResponse | null;
		returnTo: string;
		onCommentAdded: (comment: PostComment) => void;
		onCommentDeleted: (commentId: string) => void;
		onSignedOut: () => void;
	}

	let {
		postId,
		comments,
		session,
		returnTo,
		onCommentAdded,
		onCommentDeleted,
		onSignedOut
	}: Props = $props();

	let body = $state('');
	let errorMsg: string | null = $state(null);
	let liveAnnouncement = $state('');

	let replyTargetId: string | null = $state(null);
	let replyBody = $state('');
	let optimisticComments = $state<ClientComment[]>([]);
	let hiddenIds = $state<Record<string, boolean>>({});
	let pendingDeletes = new SvelteMap<string, ReturnType<typeof setTimeout>>();

	const user = $derived(session?.user ?? null);
	const providers = $derived(session?.providers ?? { github: false, google: false });
	const hasProviders = $derived(providers.github || providers.google);
	const draftKey = $derived(`gnbio_draft_${postId}`);
	const debouncedDraft = useDebounced(() => body, 400);

	onMount(() => {
		const authError = new URLSearchParams(window.location.search).get('auth_error');
		if (authError && !errorMsg) {
			errorMsg = 'Sign-in could not be completed. Please try again.';
		}
		try {
			const saved = sessionStorage.getItem(draftKey);
			if (saved && !body) body = saved;
		} catch {
			// Ignore storage failures
		}
	});

	$effect(() => {
		if (typeof sessionStorage === 'undefined') return;
		try {
			if (debouncedDraft.value.trim()) {
				sessionStorage.setItem(draftKey, debouncedDraft.value);
			} else {
				sessionStorage.removeItem(draftKey);
			}
		} catch {
			// Ignore storage failures
		}
	});

	const mergedComments = $derived.by((): ClientComment[] => {
		const base = comments.filter((c) => !hiddenIds[c.id]) as ClientComment[];
		return [...base, ...optimisticComments];
	});

	const topCommentsWithReplies = $derived.by(() => {
		const grouped: Record<string, ClientComment[]> = {};
		for (const item of mergedComments) {
			if (!item.parentId) continue;
			if (!grouped[item.parentId]) grouped[item.parentId] = [];
			grouped[item.parentId].push(item);
		}
		return mergedComments
			.filter((c) => !c.parentId)
			.map((comment) => ({
				comment,
				replies: grouped[comment.id] ?? []
			}));
	});

	const returnQuery = $derived(`returnTo=${encodeURIComponent(`${returnTo}#comments`)}`);

	function formatTimestamp(iso: string): string {
		const parsed = Date.parse(iso);
		if (Number.isNaN(parsed)) return '';
		return new Date(parsed).toLocaleDateString('en-US', {
			year: 'numeric',
			month: 'short',
			day: 'numeric'
		});
	}

	async function sendOptimisticComment(
		text: string,
		parentId: string | null,
		existingTempId?: string
	) {
		const trimmed = text.trim();
		if (!trimmed || !user) return;
		errorMsg = null;

		const tempId = existingTempId ?? `temp_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
		const tempComment: ClientComment = {
			id: tempId,
			postId,
			parentId,
			authorId: user.id,
			authorName: user.name,
			authorHandle: user.handle,
			authorAvatar: user.avatarUrl,
			authorProvider: user.provider,
			isOwner: user.isOwner,
			body: trimmed,
			createdAt: new Date().toISOString(),
			_optimistic: 'pending'
		};

		if (existingTempId) {
			optimisticComments = optimisticComments.map((c) =>
				c.id === existingTempId ? tempComment : c
			);
		} else {
			optimisticComments = [...optimisticComments, tempComment];
		}

		try {
			const resp = await fetch(`/api/posts/${postId}/comments`, {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ body: trimmed, parentId })
			});
			const data = (await resp.json()) as { comment?: PostComment; error?: string };
			if (!resp.ok || !data.comment) {
				const errText = data.error ?? 'Could not post comment.';
				optimisticComments = optimisticComments.map((c) =>
					c.id === tempId ? { ...c, _optimistic: 'failed', _error: errText } : c
				);
				liveAnnouncement = 'Failed to post comment. Use Retry or Edit Draft.';
				return;
			}
			optimisticComments = optimisticComments.filter((c) => c.id !== tempId);
			onCommentAdded(data.comment);
			liveAnnouncement = 'Comment posted.';
		} catch {
			optimisticComments = optimisticComments.map((c) =>
				c.id === tempId ? { ...c, _optimistic: 'failed', _error: 'Network error.' } : c
			);
			liveAnnouncement = 'Failed to post comment. Use Retry or Edit Draft.';
		}
	}

	function handleTopSubmit(event: SubmitEvent) {
		event.preventDefault();
		const text = body;
		if (!text.trim()) return;
		body = '';
		try {
			sessionStorage.removeItem(draftKey);
		} catch {
			// Ignore
		}
		void sendOptimisticComment(text, null);
	}

	function handleReplySubmit(event: SubmitEvent, parentId: string) {
		event.preventDefault();
		const text = replyBody;
		if (!text.trim()) return;
		replyBody = '';
		replyTargetId = null;
		void sendOptimisticComment(text, parentId);
	}

	function restoreDraft(temp: ClientComment) {
		optimisticComments = optimisticComments.filter((c) => c.id !== temp.id);
		if (temp.parentId) {
			replyTargetId = temp.parentId;
			replyBody = temp.body;
		} else {
			body = temp.body;
		}
	}

	function handleOptimisticDelete(commentId: string) {
		if (hiddenIds[commentId]) return;
		hiddenIds = { ...hiddenIds, [commentId]: true };

		const timer = setTimeout(() => {
			pendingDeletes.delete(commentId);
			void fetch(`/api/posts/${postId}/comments/${commentId}`, { method: 'DELETE' })
				.then(async (resp) => {
					if (!resp.ok) {
						const data = (await resp.json()) as { error?: string };
						const next = { ...hiddenIds };
						delete next[commentId];
						hiddenIds = next;
						toastStore.error(data.error ?? 'Could not delete comment — restored.');
						return;
					}
					onCommentDeleted(commentId);
				})
				.catch(() => {
					const next = { ...hiddenIds };
					delete next[commentId];
					hiddenIds = next;
					toastStore.error('Network error while deleting comment — restored.');
				});
		}, 4500);

		pendingDeletes.set(commentId, timer);
		toastStore.info('Comment deleted.', {
			actionLabel: 'UNDO',
			durationMs: 4500,
			onAction: () => {
				const existing = pendingDeletes.get(commentId);
				if (existing !== undefined) {
					clearTimeout(existing);
					pendingDeletes.delete(commentId);
				}
				const next = { ...hiddenIds };
				delete next[commentId];
				hiddenIds = next;
			}
		});
	}

	async function handleSignOut() {
		try {
			await fetch('/auth/logout', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: '{}'
			});
		} finally {
			onSignedOut();
		}
	}
</script>

<section id="comments" class="comments-section print:hidden" aria-label="Comments">
	<div class="comments-header">
		<div>
			<div class="factory-label">DISCUSSION</div>
			<h2 class="comments-title">Comments ({mergedComments.length})</h2>
		</div>
	</div>
	<span class="sr-only" aria-live="polite">{liveAnnouncement}</span>

	{#if user || hasProviders}
		<div class="comment-auth-bar">
			{#if user}
				<div class="comment-user-identity">
					{#if user.avatarUrl}
						<img
							src={user.avatarUrl}
							alt={user.name}
							class="comment-avatar"
							width="32"
							height="32"
						/>
					{/if}
					<div>
						<div class="comment-user-name">
							{user.name}
							{#if user.isOwner}
								<span class="owner-badge">Author</span>
							{/if}
						</div>
						<div class="comment-user-handle">
							{#if user.handle}{user.handle} ·
							{/if}{user.provider}
						</div>
					</div>
				</div>
				<button type="button" class="share-btn min-h-10" onclick={handleSignOut}>SIGN OUT</button>
			{:else}
				<div class="comment-signin-prompt">
					<span>Sign in with GitHub or Google to join the discussion.</span>
				</div>
				<div class="comment-oauth-group">
					{#if providers.github}
						<a
							href={`/auth/github?${returnQuery}`}
							class="oauth-btn inline-flex min-h-10 items-center"
						>
							Continue with GitHub
						</a>
					{/if}
					{#if providers.google}
						<a
							href={`/auth/google?${returnQuery}`}
							class="oauth-btn inline-flex min-h-10 items-center"
						>
							Continue with Google
						</a>
					{/if}
				</div>
			{/if}
		</div>
	{/if}

	{#if errorMsg}
		<p class="comment-error" role="alert">{errorMsg}</p>
	{/if}

	{#if user}
		<form class="comment-composer" onsubmit={handleTopSubmit}>
			<textarea
				bind:value={body}
				rows="3"
				maxlength="2000"
				placeholder="Share a note, question, or critique..."
				aria-label="Write a comment"
				class="comment-textarea"
				onkeydown={(e) => {
					if ((e.metaKey || e.ctrlKey) && e.key === 'Enter' && body.trim()) {
						e.preventDefault();
						const text = body;
						body = '';
						void sendOptimisticComment(text, null);
					}
				}}></textarea>
			<div class="comment-composer-footer">
				<span class="comment-char-count">{body.length} / 2000</span>
				<button
					type="submit"
					disabled={!body.trim()}
					class="factory-btn factory-btn-primary min-h-10"
				>
					POST COMMENT
				</button>
			</div>
		</form>
	{/if}

	{#if topCommentsWithReplies.length === 0}
		{#if user || hasProviders}
			<p class="comment-empty">No comments yet. Start the thread above.</p>
		{/if}
	{:else}
		<div class="comment-list">
			{#each topCommentsWithReplies as row (row.comment.id)}
				<article
					class={[
						'comment-card',
						{ 'opacity-75': row.comment._optimistic === 'pending' },
						{ 'border-[var(--status-danger)]': row.comment._optimistic === 'failed' }
					]}
				>
					<div class="comment-card-header">
						<div class="comment-author-row">
							{#if row.comment.authorAvatar}
								<img
									src={row.comment.authorAvatar}
									alt={row.comment.authorName}
									class="comment-avatar-sm"
									width="26"
									height="26"
									loading="lazy"
								/>
							{/if}
							<span class="comment-author-name">{row.comment.authorName}</span>
							{#if row.comment.isOwner}
								<span class="owner-badge">Author</span>
							{/if}
							{#if row.comment.authorHandle}
								<span class="comment-author-meta">{row.comment.authorHandle}</span>
							{/if}
						</div>
						<span class="comment-date">
							{#if row.comment._optimistic === 'pending'}
								SENDING…
							{:else if row.comment._optimistic === 'failed'}
								FAILED TO POST
							{:else}
								{formatTimestamp(row.comment.createdAt)}
							{/if}
						</span>
					</div>

					<p class="comment-body">{row.comment.body}</p>

					{#if row.comment._optimistic === 'failed'}
						<div class="comment-actions">
							<span class="font-mono text-xs text-[var(--status-danger)]">
								{row.comment._error ?? 'Could not save comment.'}
							</span>
							<button
								type="button"
								class="comment-action-btn"
								onclick={() =>
									void sendOptimisticComment(
										row.comment.body,
										row.comment.parentId,
										row.comment.id
									)}
							>
								Retry
							</button>
							<button
								type="button"
								class="comment-action-btn"
								onclick={() => restoreDraft(row.comment)}
							>
								Edit draft
							</button>
						</div>
					{:else if !row.comment._optimistic}
						<div class="comment-actions">
							{#if user}
								<button
									type="button"
									class="comment-action-btn"
									onclick={() => {
										replyTargetId = replyTargetId === row.comment.id ? null : row.comment.id;
										replyBody = '';
									}}
								>
									{replyTargetId === row.comment.id ? 'Cancel' : 'Reply'}
								</button>
							{/if}
							{#if user && (user.isOwner || user.id === row.comment.authorId)}
								<button
									type="button"
									class="comment-action-btn comment-delete-btn"
									onclick={() => handleOptimisticDelete(row.comment.id)}
								>
									Delete
								</button>
							{/if}
						</div>
					{/if}

					{#if user && replyTargetId === row.comment.id}
						<form
							class="comment-reply-composer"
							onsubmit={(e) => handleReplySubmit(e, row.comment.id)}
						>
							<textarea
								bind:value={replyBody}
								rows="2"
								maxlength="2000"
								placeholder={`Reply to ${row.comment.authorName}...`}
								aria-label={`Reply to ${row.comment.authorName}`}
								class="comment-textarea"
								onkeydown={(e) => {
									if ((e.metaKey || e.ctrlKey) && e.key === 'Enter' && replyBody.trim()) {
										e.preventDefault();
										const text = replyBody;
										replyBody = '';
										replyTargetId = null;
										void sendOptimisticComment(text, row.comment.id);
									}
								}}></textarea>
							<div class="comment-composer-footer">
								<span class="comment-char-count">{replyBody.length} / 2000</span>
								<button
									type="submit"
									disabled={!replyBody.trim()}
									class="factory-btn factory-btn-primary min-h-10"
								>
									POST REPLY
								</button>
							</div>
						</form>
					{/if}

					{#if row.replies.length > 0}
						<div class="comment-replies">
							{#each row.replies as reply (reply.id)}
								<div
									class={[
										'comment-reply-card',
										{ 'opacity-75': reply._optimistic === 'pending' },
										{ 'border-[var(--status-danger)]': reply._optimistic === 'failed' }
									]}
								>
									<div class="comment-card-header">
										<div class="comment-author-row">
											{#if reply.authorAvatar}
												<img
													src={reply.authorAvatar}
													alt={reply.authorName}
													class="comment-avatar-sm"
													width="22"
													height="22"
													loading="lazy"
												/>
											{/if}
											<span class="comment-author-name">{reply.authorName}</span>
											{#if reply.isOwner}
												<span class="owner-badge">Author</span>
											{/if}
										</div>
										<span class="comment-date">
											{#if reply._optimistic === 'pending'}
												SENDING…
											{:else if reply._optimistic === 'failed'}
												FAILED
											{:else}
												{formatTimestamp(reply.createdAt)}
											{/if}
										</span>
									</div>
									<p class="comment-body">{reply.body}</p>
									{#if reply._optimistic === 'failed'}
										<div class="comment-actions">
											<button
												type="button"
												class="comment-action-btn"
												onclick={() =>
													void sendOptimisticComment(reply.body, reply.parentId, reply.id)}
											>
												Retry
											</button>
											<button
												type="button"
												class="comment-action-btn"
												onclick={() => restoreDraft(reply)}
											>
												Edit draft
											</button>
										</div>
									{:else if !reply._optimistic && user && (user.isOwner || user.id === reply.authorId)}
										<div class="comment-actions">
											<button
												type="button"
												class="comment-action-btn comment-delete-btn"
												onclick={() => handleOptimisticDelete(reply.id)}
											>
												Delete
											</button>
										</div>
									{/if}
								</div>
							{/each}
						</div>
					{/if}
				</article>
			{/each}
		</div>
	{/if}
</section>
