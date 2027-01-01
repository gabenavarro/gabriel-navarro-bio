<script lang="ts">
	import { toastStore } from '#lib/stores/toast.svelte.js';
</script>

{#if toastStore.items.length > 0}
	<div class="toast-region print:hidden" aria-label="Notifications">
		{#each toastStore.items as item (item.id)}
			<div
				class={['toast-item', `toast-${item.tone}`]}
				role={item.tone === 'error' ? 'alert' : 'status'}
				aria-live={item.tone === 'error' ? 'assertive' : 'polite'}
				onmouseenter={() => toastStore.pause(item.id)}
				onmouseleave={() => toastStore.resume(item.id)}
				onfocusin={() => toastStore.pause(item.id)}
				onfocusout={() => toastStore.resume(item.id)}
			>
				<span class="toast-message">{item.message}</span>
				<div class="toast-actions">
					{#if item.actionLabel && item.onAction}
						<button
							type="button"
							class="toast-action-btn"
							onclick={() => {
								item.onAction?.();
								toastStore.dismiss(item.id);
							}}
						>
							{item.actionLabel}
						</button>
					{/if}
					<button
						type="button"
						class="toast-dismiss-btn"
						aria-label="Dismiss notification"
						onclick={() => toastStore.dismiss(item.id)}
					>
						×
					</button>
				</div>
			</div>
		{/each}
	</div>
{/if}
