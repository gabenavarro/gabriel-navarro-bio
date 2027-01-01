<script lang="ts">
	import type { Snippet } from 'svelte';
	import { acquireModalLock } from '#lib/stores/modal-lock.svelte.js';
	import { handleFocusTrapKeydown } from '#lib/utils/focus-trap.js';

	interface Props {
		open: boolean;
		title: string;
		eyebrow?: string;
		description?: string;
		size?: 'sm' | 'md' | 'lg' | 'lightbox';
		role?: 'dialog' | 'alertdialog';
		dismissible?: boolean;
		hideHeader?: boolean;
		initialFocus?: string;
		onClose?: () => void;
		children: Snippet;
		footer?: Snippet;
	}

	let {
		open = $bindable(false),
		title,
		eyebrow = undefined,
		description = undefined,
		size = 'md',
		role = 'dialog',
		dismissible = true,
		hideHeader = false,
		initialFocus = undefined,
		onClose = undefined,
		children,
		footer = undefined
	}: Props = $props();

	let dialogEl: HTMLDialogElement | undefined = $state();
	let pointerDownOnBackdrop = false;
	const uid = $props.id();
	const titleId = `dialog-title-${uid}`;
	const descId = `dialog-desc-${uid}`;

	function requestClose() {
		if (!dismissible) return;
		open = false;
		onClose?.();
	}

	$effect(() => {
		const el = dialogEl;
		if (!el) return;

		if (open) {
			const previousActive =
				document.activeElement instanceof HTMLElement ? document.activeElement : null;
			const releaseLock = acquireModalLock();
			if (!el.open) {
				el.showModal();
			}

			queueMicrotask(() => {
				if (initialFocus) {
					const target = el.querySelector<HTMLElement>(initialFocus);
					if (target) {
						target.focus();
						return;
					}
				}
				const firstFocusable = el.querySelector<HTMLElement>(
					'button:not([disabled]), a[href], input:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
				);
				if (firstFocusable) firstFocusable.focus();
				else el.focus();
			});

			return () => {
				if (el.open) el.close();
				releaseLock();
				if (previousActive && previousActive.isConnected) {
					previousActive.focus({ preventScroll: true });
				}
			};
		} else if (el.open) {
			el.close();
		}
	});

	function handleCancel(event: Event) {
		event.preventDefault();
		requestClose();
	}

	function handleKeydown(event: KeyboardEvent) {
		if (dialogEl) {
			handleFocusTrapKeydown(event, dialogEl);
		}
	}

	function handlePointerDown(event: PointerEvent) {
		pointerDownOnBackdrop = event.target === dialogEl;
	}

	function handleClick(event: MouseEvent) {
		if (dismissible && pointerDownOnBackdrop && event.target === dialogEl) {
			requestClose();
		}
		pointerDownOnBackdrop = false;
	}

	const sizeClass = $derived(
		size === 'sm'
			? 'ui-dialog-sm'
			: size === 'lg'
				? 'ui-dialog-lg'
				: size === 'lightbox'
					? 'ui-dialog-lightbox'
					: 'ui-dialog-md'
	);
</script>

<dialog
	bind:this={dialogEl}
	{role}
	aria-modal="true"
	aria-labelledby={titleId}
	aria-describedby={description ? descId : undefined}
	tabindex="-1"
	class={['ui-dialog print:hidden', sizeClass]}
	oncancel={handleCancel}
	onkeydown={handleKeydown}
	onpointerdown={handlePointerDown}
	onclick={handleClick}
>
	<div class="ui-dialog-surface">
		{#if hideHeader}
			<h2 id={titleId} class="sr-only">{title}</h2>
			{#if description}
				<p id={descId} class="sr-only">{description}</p>
			{/if}
		{:else}
			<header class="ui-dialog-header">
				<div class="min-w-0">
					{#if eyebrow}
						<p class="factory-label mb-1">{eyebrow}</p>
					{/if}
					<h2 id={titleId} class="ui-dialog-title">{title}</h2>
					{#if description}
						<p id={descId} class="ui-dialog-description">{description}</p>
					{/if}
				</div>
				{#if dismissible}
					<button
						type="button"
						class="ui-dialog-close"
						aria-label="Close dialog"
						onclick={requestClose}
					>
						<svg
							width="18"
							height="18"
							viewBox="0 0 24 24"
							fill="none"
							stroke="currentColor"
							stroke-width="2"
							aria-hidden="true"
						>
							<path stroke-linecap="round" stroke-linejoin="round" d="M6 18L18 6M6 6l12 12" />
						</svg>
					</button>
				{/if}
			</header>
		{/if}

		<div class="ui-dialog-body">
			{@render children()}
		</div>

		{#if footer}
			<footer class="ui-dialog-footer">
				{@render footer()}
			</footer>
		{/if}
	</div>
</dialog>
