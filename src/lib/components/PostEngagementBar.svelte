<script lang="ts">
	interface Props {
		likes: number;
		views: number;
		commentsCount: number;
		liked: boolean;
		likePending?: boolean;
		showCommentsLink?: boolean;
		shareUrl: string;
		onToggleLike: () => void;
	}

	let {
		likes,
		views,
		commentsCount,
		liked,
		likePending = false,
		showCommentsLink = true,
		shareUrl,
		onToggleLike
	}: Props = $props();

	let copied = $state(false);

	function copyShareUrl() {
		void navigator.clipboard
			.writeText(shareUrl)
			.then(() => {
				copied = true;
				setTimeout(() => {
					copied = false;
				}, 1800);
			})
			.catch(() => {
				copied = false;
			});
	}
</script>

<div class="engagement-bar" role="region" aria-label="Post engagement">
	<div class="engagement-left">
		<button
			type="button"
			class="like-btn"
			class:liked
			aria-pressed={liked}
			disabled={likePending}
			onclick={onToggleLike}
		>
			<svg
				class="like-icon"
				viewBox="0 0 24 24"
				fill={liked ? 'currentColor' : 'none'}
				stroke="currentColor"
				stroke-width="1.8"
				aria-hidden="true"
			>
				<path
					stroke-linecap="round"
					stroke-linejoin="round"
					d="M21 8.25c0-2.485-2.099-4.5-4.688-4.5-1.935 0-3.597 1.126-4.312 2.733-.715-1.607-2.377-2.733-4.313-2.733C5.1 3.75 3 5.765 3 8.25c0 7.22 9 12 9 12s9-4.78 9-12Z"
				/>
			</svg>
			<span>{liked ? 'Liked' : 'Like'}</span>
			<span class="engagement-count">{likes}</span>
		</button>

		{#if showCommentsLink}
			<a href="#comments" class="engagement-stat-link">
				<span>{commentsCount} {commentsCount === 1 ? 'comment' : 'comments'}</span>
			</a>
		{/if}

		{#if views > 0}
			<span class="engagement-stat">{views.toLocaleString('en-US')} views</span>
		{/if}
	</div>

	<button type="button" class="share-btn" onclick={copyShareUrl}>
		{copied ? 'COPIED LINK ✓' : 'SHARE LINK'}
	</button>
	<span class="sr-only" aria-live="polite">{copied ? 'Article link copied to clipboard' : ''}</span>
</div>
