<script lang="ts">
	import { onMount } from 'svelte';
	import type { PostComment, SessionResponse } from '#lib/types/engagement.js';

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
	let submitting = $state(false);
	let errorMsg: string | null = $state(null);

	let replyTargetId: string | null = $state(null);
	let replyBody = $state('');
	let replySubmitting = $state(false);
	let deletingId: string | null = $state(null);

	const user = $derived(session?.user ?? null);
	const providers = $derived(session?.providers ?? { github: false, google: false });
	const hasProviders = $derived(providers.github || providers.google);

	onMount(() => {
		const authError = new URLSearchParams(window.location.search).get('auth_error');
		if (authError && !errorMsg) {
			errorMsg = 'Sign-in could not be completed. Please try again.';
		}
	});
	const topComments = $derived(comments.filter((c) => !c.parentId));
	const repliesByParent = $derived.by(() => {
		const grouped: Record<string, PostComment[]> = {};
		for (const item of comments) {
			if (!item.parentId) continue;
			if (!grouped[item.parentId]) grouped[item.parentId] = [];
			grouped[item.parentId].push(item);
		}
		return grouped;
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

	async function postComment(text: string, parentId: string | null): Promise<boolean> {
		const trimmed = text.trim();
		if (!trimmed) return false;
		errorMsg = null;

		try {
			const resp = await fetch(`/api/posts/${postId}/comments`, {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ body: trimmed, parentId })
			});
			const data = (await resp.json()) as { comment?: PostComment; error?: string };
			if (!resp.ok || !data.comment) {
				errorMsg = data.error ?? 'Could not post comment.';
				return false;
			}
			onCommentAdded(data.comment);
			return true;
		} catch {
			errorMsg = 'Network error while posting comment.';
			return false;
		}
	}

	async function handleTopSubmit(event: SubmitEvent) {
		event.preventDefault();
		if (submitting || !body.trim()) return;
		submitting = true;
		const ok = await postComment(body, null);
		if (ok) body = '';
		submitting = false;
	}

	async function handleReplySubmit(event: SubmitEvent, parentId: string) {
		event.preventDefault();
		if (replySubmitting || !replyBody.trim()) return;
		replySubmitting = true;
		const ok = await postComment(replyBody, parentId);
		if (ok) {
			replyBody = '';
			replyTargetId = null;
		}
		replySubmitting = false;
	}

	async function handleDelete(commentId: string) {
		if (deletingId) return;
		deletingId = commentId;
		errorMsg = null;
		try {
			const resp = await fetch(`/api/posts/${postId}/comments/${commentId}`, {
				method: 'DELETE'
			});
			if (!resp.ok) {
				const data = (await resp.json()) as { error?: string };
				errorMsg = data.error ?? 'Could not delete comment.';
				return;
			}
			onCommentDeleted(commentId);
		} catch {
			errorMsg = 'Network error while deleting comment.';
		} finally {
			deletingId = null;
		}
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

<section id="comments" class="comments-section" aria-label="Comments">
	<div class="comments-header">
		<div>
			<div class="factory-label">DISCUSSION</div>
			<h2 class="comments-title">Comments ({comments.length})</h2>
		</div>
	</div>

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
				<button type="button" class="share-btn" onclick={handleSignOut}>SIGN OUT</button>
			{:else}
				<div class="comment-signin-prompt">
					<span>Sign in with GitHub or Google to join the discussion.</span>
				</div>
				<div class="comment-oauth-group">
					{#if providers.github}
						<a href={`/auth/github?${returnQuery}`} class="oauth-btn">Continue with GitHub</a>
					{/if}
					{#if providers.google}
						<a href={`/auth/google?${returnQuery}`} class="oauth-btn">Continue with Google</a>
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
					if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
						e.preventDefault();
						if (!submitting && body.trim()) {
							submitting = true;
							void postComment(body, null).then((ok) => {
								if (ok) body = '';
								submitting = false;
							});
						}
					}
				}}></textarea>
			<div class="comment-composer-footer">
				<span class="comment-char-count">{body.length} / 2000</span>
				<button
					type="submit"
					disabled={submitting || !body.trim()}
					class="factory-btn factory-btn-primary"
				>
					{submitting ? 'POSTING...' : 'POST COMMENT'}
				</button>
			</div>
		</form>
	{/if}

	{#if topComments.length === 0}
		{#if user || hasProviders}
			<p class="comment-empty">No comments yet. Start the thread above.</p>
		{/if}
	{:else}
		<div class="comment-list">
			{#each topComments as comment (comment.id)}
				{@const replies = repliesByParent[comment.id] ?? []}
				<article class="comment-card">
					<div class="comment-card-header">
						<div class="comment-author-row">
							{#if comment.authorAvatar}
								<img
									src={comment.authorAvatar}
									alt={comment.authorName}
									class="comment-avatar-sm"
									width="26"
									height="26"
									loading="lazy"
								/>
							{/if}
							<span class="comment-author-name">{comment.authorName}</span>
							{#if comment.isOwner}
								<span class="owner-badge">Author</span>
							{/if}
							{#if comment.authorHandle}
								<span class="comment-author-meta">{comment.authorHandle}</span>
							{/if}
						</div>
						<span class="comment-date">{formatTimestamp(comment.createdAt)}</span>
					</div>

					<p class="comment-body">{comment.body}</p>

					<div class="comment-actions">
						{#if user}
							<button
								type="button"
								class="comment-action-btn"
								onclick={() => {
									replyTargetId = replyTargetId === comment.id ? null : comment.id;
									replyBody = '';
								}}
							>
								{replyTargetId === comment.id ? 'Cancel' : 'Reply'}
							</button>
						{/if}
						{#if user && (user.isOwner || user.id === comment.authorId)}
							<button
								type="button"
								class="comment-action-btn comment-delete-btn"
								disabled={deletingId === comment.id}
								onclick={() => void handleDelete(comment.id)}
							>
								{deletingId === comment.id ? 'Deleting...' : 'Delete'}
							</button>
						{/if}
					</div>

					{#if user && replyTargetId === comment.id}
						<form
							class="comment-reply-composer"
							onsubmit={(e) => void handleReplySubmit(e, comment.id)}
						>
							<textarea
								bind:value={replyBody}
								rows="2"
								maxlength="2000"
								placeholder={`Reply to ${comment.authorName}...`}
								aria-label={`Reply to ${comment.authorName}`}
								class="comment-textarea"></textarea>
							<div class="comment-composer-footer">
								<span class="comment-char-count">{replyBody.length} / 2000</span>
								<button
									type="submit"
									disabled={replySubmitting || !replyBody.trim()}
									class="factory-btn factory-btn-primary"
								>
									{replySubmitting ? 'POSTING...' : 'POST REPLY'}
								</button>
							</div>
						</form>
					{/if}

					{#if replies.length > 0}
						<div class="comment-replies">
							{#each replies as reply (reply.id)}
								<div class="comment-reply-card">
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
										<span class="comment-date">{formatTimestamp(reply.createdAt)}</span>
									</div>
									<p class="comment-body">{reply.body}</p>
									{#if user && (user.isOwner || user.id === reply.authorId)}
										<div class="comment-actions">
											<button
												type="button"
												class="comment-action-btn comment-delete-btn"
												disabled={deletingId === reply.id}
												onclick={() => void handleDelete(reply.id)}
											>
												{deletingId === reply.id ? 'Deleting...' : 'Delete'}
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
