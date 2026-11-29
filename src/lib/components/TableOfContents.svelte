<script lang="ts">
	import type { TocEntry } from '#lib/server/blog-frontmatter.js';

	interface Props {
		entries: TocEntry[];
		progress: number;
	}

	let { entries, progress }: Props = $props();
	let activeId = $state('');
	let mobileDetails: HTMLDetailsElement | undefined = $state();

	$effect(() => {
		if (entries.length === 0) return;
		activeId = entries[0].id;

		const headings = entries
			.map((entry) => document.getElementById(entry.id))
			.filter((el): el is HTMLElement => el !== null);

		if (headings.length === 0) return;

		const observer = new IntersectionObserver(
			(intersections) => {
				const visible = intersections
					.filter((item) => item.isIntersecting)
					.sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
				if (visible.length > 0) {
					activeId = visible[0].target.id;
				}
			},
			{
				rootMargin: '-96px 0px -65% 0px',
				threshold: 0
			}
		);

		for (const heading of headings) {
			observer.observe(heading);
		}

		return () => observer.disconnect();
	});

	function handleMobileLinkClick() {
		if (mobileDetails) {
			mobileDetails.open = false;
		}
	}
</script>

<!-- Mobile collapsible TOC (shown below 1100px) -->
<details bind:this={mobileDetails} class="toc-mobile">
	<summary class="toc-mobile-summary">
		<span>ON THIS PAGE · {entries.length} SECTIONS</span>
		<span class="toc-progress-num">{progress}%</span>
	</summary>
	<ul class="toc-list mt-3">
		{#each entries as entry (entry.id)}
			<li class="toc-item" class:toc-item-sub={entry.depth === 3}>
				<a
					href="#{entry.id}"
					class="toc-link"
					class:active={activeId === entry.id}
					onclick={handleMobileLinkClick}
				>
					{entry.text}
				</a>
			</li>
		{/each}
	</ul>
</details>

<!-- Desktop sticky sidebar TOC (shown >= 1100px) -->
<aside class="toc-sidebar" aria-label="Table of contents">
	<div class="toc-header">
		<span class="toc-title">ON THIS PAGE</span>
		<span class="toc-progress-num">{progress}%</span>
	</div>
	<nav aria-label="Article sections">
		<ul class="toc-list">
			{#each entries as entry (entry.id)}
				<li class="toc-item" class:toc-item-sub={entry.depth === 3}>
					<a href="#{entry.id}" class="toc-link" class:active={activeId === entry.id}>
						{entry.text}
					</a>
				</li>
			{/each}
		</ul>
	</nav>
</aside>
