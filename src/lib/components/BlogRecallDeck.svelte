<script lang="ts">
	import { getCorpusCardsForSlug } from '#lib/data/mnemos-corpus.js';
	import {
		createInitialFsrsState,
		formatInterval,
		scheduleFsrsCard,
		type FsrsCardState,
		type FsrsGrade
	} from '#lib/fsrs.js';

	interface Props {
		slug: string;
	}

	let { slug }: Props = $props();

	const GRADE_OPTIONS: Array<{ grade: FsrsGrade; key: string; label: string }> = [
		{ grade: 1, key: '1', label: 'Again' },
		{ grade: 2, key: '2', label: 'Hard' },
		{ grade: 3, key: '3', label: 'Good' },
		{ grade: 4, key: '4', label: 'Easy' }
	];

	const STATE_LABELS: Record<0 | 1 | 2 | 3, string> = {
		0: 'New',
		1: 'Learning',
		2: 'Review',
		3: 'Relearning'
	};

	const cards = $derived(getCorpusCardsForSlug(slug));

	let activeIndex = $state(0);
	let revealed = $state(false);
	let fsrsStates: Record<string, FsrsCardState> = $state({});

	$effect(() => {
		const initial: Record<string, FsrsCardState> = {};
		for (const card of cards) {
			initial[card.id] = createInitialFsrsState();
		}
		fsrsStates = initial;
		activeIndex = 0;
		revealed = false;
	});

	const clampedIndex = $derived(cards.length === 0 ? 0 : Math.min(activeIndex, cards.length - 1));
	const currentCard = $derived(cards[clampedIndex] ?? null);
	const currentState = $derived(
		currentCard
			? (fsrsStates[currentCard.id] ?? createInitialFsrsState())
			: createInitialFsrsState()
	);

	const predictedIntervals = $derived({
		1: formatInterval(scheduleFsrsCard(currentState, 1).intervalDays),
		2: formatInterval(scheduleFsrsCard(currentState, 2).intervalDays),
		3: formatInterval(scheduleFsrsCard(currentState, 3).intervalDays),
		4: formatInterval(scheduleFsrsCard(currentState, 4).intervalDays)
	});

	function handleGrade(grade: FsrsGrade) {
		if (!currentCard) return;
		const prev = fsrsStates[currentCard.id] ?? createInitialFsrsState();
		fsrsStates = {
			...fsrsStates,
			[currentCard.id]: scheduleFsrsCard(prev, grade)
		};
		revealed = false;
		if (cards.length > 1) {
			activeIndex = (clampedIndex + 1) % cards.length;
		}
	}

	function stepCard(delta: number) {
		if (cards.length <= 1) return;
		activeIndex = (clampedIndex + delta + cards.length) % cards.length;
		revealed = false;
	}
</script>

{#if currentCard}
	<section class="blog-recall-deck" aria-label="Mnemos spaced repetition recall deck">
		<div class="blog-recall-header">
			<div>
				<div class="factory-label">TEST YOUR RECALL · MNEMOS FSRS-6</div>
				<h2 class="blog-recall-title">Active recall from this post</h2>
				<p class="blog-recall-subtitle">
					{cards.length} flashcard{cards.length === 1 ? '' : 's'} extracted from these sections by local
					Qwen3.6-35B-A3B-FP8.
				</p>
			</div>
			<a href="/projects#explorer" class="mnemos-source-link">Open full graph in Mnemos →</a>
		</div>

		<div class="blog-recall-card">
			<div class="mnemos-card-top">
				<span class="cv-status-badge" data-status="published">
					{currentCard.cardType.replace('_', ' ').toUpperCase()}
				</span>
				<span class="mnemos-card-counter">
					CARD {clampedIndex + 1} / {cards.length} · {STATE_LABELS[
						currentState.state
					].toUpperCase()}
				</span>
			</div>

			<h3 class="mnemos-card-front">{currentCard.front}</h3>

			{#if !revealed}
				<div class="mnemos-reveal-wrap">
					<button
						type="button"
						class="factory-btn factory-btn-primary"
						onclick={() => (revealed = true)}
					>
						REVEAL ANSWER
					</button>
				</div>
			{:else}
				<div class="mnemos-card-back">
					<p class="mnemos-card-back-summary">{currentCard.backSummary}</p>
					{#if currentCard.backDetails.length > 0}
						<ul class="cv-bullets mnemos-back-list">
							{#each currentCard.backDetails as detail, idx (idx)}
								<li class="cv-bullet">{detail}</li>
							{/each}
						</ul>
					{/if}
				</div>

				<div class="mnemos-fsrs-bar">
					<div class="mnemos-fsrs-label">GRADE WITH FSRS-6 (NEXT DUE INTERVAL):</div>
					<div class="mnemos-grade-grid">
						{#each GRADE_OPTIONS as opt (opt.grade)}
							<button
								type="button"
								class="mnemos-grade-btn"
								data-grade={opt.grade}
								onclick={() => handleGrade(opt.grade)}
							>
								<span class="mnemos-grade-name">{opt.key} · {opt.label}</span>
								<span class="mnemos-grade-interval">{predictedIntervals[opt.grade]}</span>
							</button>
						{/each}
					</div>
				</div>
			{/if}

			<div class="mnemos-card-footer">
				<div class="mnemos-fsrs-telemetry">
					<span>S: {currentState.stability.toFixed(1)}d</span>
					<span>D: {currentState.difficulty.toFixed(1)}</span>
					<span>Reps: {currentState.reps}</span>
				</div>
				{#if cards.length > 1}
					<div class="mnemos-nav-btns">
						<button type="button" class="share-btn" onclick={() => stepCard(-1)}> ← PREV </button>
						<button type="button" class="share-btn" onclick={() => stepCard(1)}> NEXT → </button>
					</div>
				{/if}
			</div>
		</div>
	</section>
{/if}
