<script lang="ts">
	import type { TocEntry } from '#lib/server/blog-frontmatter.js';
	import { attachScrollSpy } from '#lib/utils/scroll-spy.svelte.js';

	interface Props {
		entries: TocEntry[];
		progress: number;
		onActiveChange?: (entry: TocEntry) => void;
	}

	let { entries, progress, onActiveChange = undefined }: Props = $props();
	let activeId = $state('');
	let mobileDetails: HTMLDetailsElement | undefined = $state();
	let sidebarEl: HTMLElement | undefined = $state();

	const activeEntry = $derived(entries.find((e) => e.id === activeId) ?? entries[0]);

	$effect(() => {
		if (entries.length === 0) return;
		activeId = entries[0].id;
		onActiveChange?.(entries[0]);

		return attachScrollSpy(
			entries.map((e) => ({ id: e.id, text: e.text })),
			(target) => {
				activeId = target.id;
				const match = entries.find((e) => e.id === target.id);
				if (match) onActiveChange?.(match);
				// Gently keep active item visible inside the sticky TOC rail only.
				if (sidebarEl) {
					const link = sidebarEl.querySelector<HTMLElement>(`a[href="#${target.id}"]`);
					link?.scrollIntoView({ block: 'nearest' });
				}
			},
			128
		);
	});

	function handleMobileLinkClick() {
		if (mobileDetails) {
			mobileDetails.open = false;
		}
	}

	function handleMobileKeydown(event: KeyboardEvent) {
		if (event.key === 'Escape' && mobileDetails?.open) {
			mobileDetails.open = false;
		}
	}
</script>

<!-- Mobile collapsible TOC (shown below 1024px) -->
<!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
<details bind:this={mobileDetails} class="toc-mobile print:hidden" onkeydown={handleMobileKeydown}>
	<summary class="toc-mobile-summary">
		<span class="truncate">
			ON THIS PAGE{activeEntry ? ` · ${activeEntry.text}` : ''}
		</span>
		<span class="toc-progress-num shrink-0">{progress}%</span>
	</summary>
	<ul class="toc-list mt-3">
		{#each entries as entry (entry.id)}
			<li class={['toc-item', { 'toc-item-sub': entry.depth === 3 }]}>
				<a
					href="#{entry.id}"
					class={['toc-link', { active: activeId === entry.id }]}
					aria-current={activeId === entry.id ? 'location' : undefined}
					onclick={handleMobileLinkClick}
				>
					{entry.text}
				</a>
			</li>
		{/each}
	</ul>
</details>

<!-- Desktop sticky sidebar TOC (shown >= 1024px) -->
<aside bind:this={sidebarEl} class="toc-sidebar print:hidden" aria-label="Table of contents">
	<div class="toc-header">
		<span class="toc-title">ON THIS PAGE</span>
		<span class="toc-progress-num">{progress}%</span>
	</div>
	<nav aria-label="Article sections">
		<ul class="toc-list">
			{#each entries as entry (entry.id)}
				<li class={['toc-item', { 'toc-item-sub': entry.depth === 3 }]}>
					<a
						href="#{entry.id}"
						class={['toc-link', { active: activeId === entry.id }]}
						aria-current={activeId === entry.id ? 'location' : undefined}
					>
						{entry.text}
					</a>
				</li>
			{/each}
		</ul>
	</nav>
</aside>
