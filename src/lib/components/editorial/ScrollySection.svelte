<script lang="ts">
	import type { Snippet } from 'svelte';
	import {
		attachScrollyObserver,
		type ScrollyStepMeta
	} from '#lib/components/editorial/scrolly.js';

	interface Props {
		steps: ScrollyStepMeta[];
		eyebrow?: string;
		title?: string;
		ratio?: '40-60' | '50-50' | '60-40';
		activeIndex?: number;
		trackProgress?: boolean;
		onStepChange?: (index: number) => void;
		visual: Snippet<[number]>;
	}

	let {
		steps,
		eyebrow = undefined,
		title = undefined,
		ratio = '40-60',
		activeIndex = $bindable(0),
		trackProgress = false,
		onStepChange = undefined,
		visual
	}: Props = $props();

	const headingId = $props.id();
	let sectionEl: HTMLElement | undefined = $state();
	let stepRefs: Array<HTMLButtonElement | undefined> = $state([]);

	function selectStep(index: number, shouldScroll = false) {
		const bounded = Math.max(0, Math.min(steps.length - 1, index));
		activeIndex = bounded;
		onStepChange?.(bounded);
		if (shouldScroll) {
			stepRefs[bounded]?.scrollIntoView({ behavior: 'smooth', block: 'center' });
		}
	}

	$effect(() => {
		if (!sectionEl) return;
		const validEls = stepRefs.filter((el): el is HTMLButtonElement => Boolean(el));
		if (validEls.length === 0) return;

		return attachScrollyObserver(sectionEl, validEls, {
			onStepChange: (idx) => {
				activeIndex = idx;
				onStepChange?.(idx);
			},
			onProgress: trackProgress ? () => {} : undefined
		});
	});
</script>

<section
	bind:this={sectionEl}
	class="scrolly-section"
	aria-labelledby={title ? headingId : undefined}
>
	{#if eyebrow || title || steps.length > 1}
		<div class="scrolly-header">
			<div>
				{#if eyebrow}
					<div class="factory-label">{eyebrow}</div>
				{/if}
				{#if title}
					<h2 id={headingId} class="home-band-title">{title}</h2>
				{/if}
			</div>

			{#if steps.length > 1}
				<nav class="scrolly-dot-rail" aria-label="Story steps">
					{#each steps as step, idx (step.id)}
						<button
							type="button"
							class="scrolly-dot-btn"
							aria-current={activeIndex === idx ? 'step' : undefined}
							aria-label={`Step ${idx + 1}: ${step.title}`}
							onclick={() => selectStep(idx, true)}
						>
							{String(idx + 1).padStart(2, '0')}
						</button>
					{/each}
				</nav>
			{/if}
		</div>
	{/if}

	<div class={['scrolly-grid', `scrolly-grid-${ratio}`]}>
		<div class="scrolly-step-list">
			{#each steps as step, idx (step.id)}
				<button
					type="button"
					bind:this={stepRefs[idx]}
					class="scrolly-step"
					data-active={activeIndex === idx ? 'true' : 'false'}
					aria-current={activeIndex === idx ? 'step' : undefined}
					onclick={() => selectStep(idx, false)}
				>
					<div class="scrolly-step-meta">
						<span>{String(idx + 1).padStart(2, '0')}</span>
						{#if step.eyebrow}
							<span>· {step.eyebrow}</span>
						{/if}
					</div>
					<h3 class="scrolly-step-title">{step.title}</h3>
					<p class="scrolly-step-body mb-0">{step.body}</p>
				</button>
			{/each}
		</div>

		<div class="scrolly-visual-sticky">
			<div class="scrolly-visual-frame">
				{@render visual(activeIndex)}
			</div>
		</div>
	</div>
</section>
