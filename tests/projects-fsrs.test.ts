import { describe, expect, it } from 'vitest';
import { MNEMOS_CORPUS_TELEMETRY } from '#lib/data/mnemos-corpus.js';
import {
	FLAGSHIP_PROJECT,
	MNEMOS_SAMPLE_CARDS,
	MNEMOS_SAMPLE_EDGES,
	MNEMOS_SAMPLE_NODES,
	OPEN_SOURCE_PROJECTS
} from '#lib/data/projects.js';
import { getAllPosts } from '#lib/server/blogs.js';
import {
	FSRS6_DEFAULT_PARAMETERS,
	computeNextInterval,
	computeRetrievability,
	createInitialFsrsState,
	formatInterval,
	generateForgettingCurve,
	scheduleFsrsCard,
	type FsrsCardState
} from '#lib/fsrs.js';

describe('fsrs-6 scheduler', () => {
	it('produces monotonic intervals (Again < Hard < Good < Easy) on new and review cards', () => {
		const initial = createInitialFsrsState();
		expect(initial.state).toBe(0);

		const grades = [1, 2, 3, 4] as const;
		const newIntervals = grades.map((g) => scheduleFsrsCard(initial, g).intervalDays);
		expect(newIntervals[0]).toBeLessThan(newIntervals[1]);
		expect(newIntervals[1]).toBeLessThan(newIntervals[2]);
		expect(newIntervals[2]).toBeLessThan(newIntervals[3]);

		// Graduate to Review state cleanly
		const step1 = scheduleFsrsCard(initial, 3);
		const reviewCard: FsrsCardState = scheduleFsrsCard(step1, 3);
		expect(reviewCard.state).toBe(2);

		const reviewIntervals = grades.map((g) => scheduleFsrsCard(reviewCard, g).intervalDays);
		expect(reviewIntervals[0]).toBeLessThan(reviewIntervals[1]);
		expect(reviewIntervals[1]).toBeLessThan(reviewIntervals[2]);
		expect(reviewIntervals[2]).toBeLessThan(reviewIntervals[3]);

		// Stability grows on Good and lapses increment on Again
		const goodNext = scheduleFsrsCard(reviewCard, 3);
		expect(goodNext.stability).toBeGreaterThan(reviewCard.stability);
		expect(goodNext.reps).toBe(reviewCard.reps + 1);

		const againNext = scheduleFsrsCard(reviewCard, 1);
		expect(againNext.lapses).toBe(reviewCard.lapses + 1);
		expect(againNext.state).toBe(3);
		expect(againNext.difficulty).toBeGreaterThanOrEqual(1);
		expect(againNext.difficulty).toBeLessThanOrEqual(10);
	});

	it('matches py-fsrs 6.x golden vectors across learning, review, lapse, and same-day steps', () => {
		expect(FSRS6_DEFAULT_PARAMETERS.length).toBe(21);
		expect(FSRS6_DEFAULT_PARAMETERS[20]).toBeCloseTo(0.1542, 6);

		const init = createInitialFsrsState();
		const newAgain = scheduleFsrsCard(init, 1);
		expect(newAgain.state).toBe(1);
		expect(newAgain.step).toBe(0);
		expect(newAgain.stability).toBeCloseTo(0.212, 4);
		expect(newAgain.difficulty).toBeCloseTo(6.4133, 4);

		const newHard = scheduleFsrsCard(init, 2);
		expect(newHard.state).toBe(1);
		expect(newHard.stability).toBeCloseTo(1.2931, 4);
		expect(newHard.difficulty).toBeCloseTo(5.112171, 4);

		const newGood = scheduleFsrsCard(init, 3);
		expect(newGood.state).toBe(1);
		expect(newGood.step).toBe(1);
		expect(newGood.stability).toBeCloseTo(2.3065, 4);
		expect(newGood.difficulty).toBeCloseTo(2.118104, 4);

		const newEasy = scheduleFsrsCard(init, 4);
		expect(newEasy.state).toBe(2);
		expect(newEasy.step).toBeNull();
		expect(newEasy.stability).toBeCloseTo(8.2956, 4);
		expect(newEasy.difficulty).toBeCloseTo(1.0, 4);
		expect(newEasy.intervalDays).toBe(8);

		// Multi-step sequence matching py-fsrs 6.x exactly
		const gradReview = scheduleFsrsCard(newGood, 3);
		expect(gradReview.state).toBe(2);
		expect(gradReview.stability).toBeCloseTo(2.3065, 4);
		expect(gradReview.difficulty).toBeCloseTo(2.111214, 4);
		expect(gradReview.intervalDays).toBe(2);

		const rev1 = scheduleFsrsCard(gradReview, 3);
		expect(rev1.state).toBe(2);
		expect(rev1.stability).toBeCloseTo(10.971048, 3);
		expect(rev1.difficulty).toBeCloseTo(2.104331, 4);
		expect(rev1.intervalDays).toBe(11);

		const rev2Hard = scheduleFsrsCard(rev1, 2);
		expect(rev2Hard.state).toBe(2);
		expect(rev2Hard.stability).toBeCloseTo(32.228019, 3);
		expect(rev2Hard.difficulty).toBeCloseTo(4.743716, 4);
		expect(rev2Hard.intervalDays).toBe(32);

		const lapsed = scheduleFsrsCard(rev2Hard, 1);
		expect(lapsed.state).toBe(3);
		expect(lapsed.lapses).toBe(1);
		expect(lapsed.stability).toBeCloseTo(2.40179, 4);
		expect(lapsed.difficulty).toBeCloseTo(8.257523, 4);

		const relearned = scheduleFsrsCard(lapsed, 3);
		expect(relearned.state).toBe(2);
		expect(relearned.stability).toBeCloseTo(2.40179, 4);
		expect(relearned.difficulty).toBeCloseTo(8.244494, 4);
		expect(relearned.intervalDays).toBe(2);

		// Same-day review (elapsed 0.25d = 6h) uses short-term stability
		const sameDay = scheduleFsrsCard(newEasy, 3, 0.25);
		expect(sameDay.stability).toBeCloseTo(8.2956, 4);
		expect(sameDay.difficulty).toBeCloseTo(1.0, 4);
		expect(sameDay.intervalDays).toBe(8);

		// Power-law retrievability invariant: R(t=S, S) == desired_retention (0.9)
		expect(computeRetrievability(10.971048, 10.971048)).toBeCloseTo(0.9, 6);
		expect(computeNextInterval(8.2956)).toBe(8);

		const curve = generateForgettingCurve(10, 20, 11);
		expect(curve.length).toBe(11);
		expect(curve[0].retrievability).toBeCloseTo(1.0, 6);
		for (let i = 1; i < curve.length; i++) {
			expect(curve[i].retrievability).toBeLessThan(curve[i - 1].retrievability);
		}
	});

	it('formats short and long due intervals cleanly', () => {
		expect(formatInterval(10 / 1440)).toBe('10 min');
		expect(formatInterval(0.5)).toBe('12 hr');
		expect(formatInterval(1)).toBe('1 day');
		expect(formatInterval(6)).toBe('6 days');
		expect(formatInterval(21)).toBe('3 wks');
		expect(formatInterval(90)).toBe('3 mos');
	});
});

describe('projects & mnemos corpus dataset', () => {
	it('includes all five Mnemos flashcard types anchored cleanly to valid graph items', async () => {
		expect(MNEMOS_CORPUS_TELEMETRY.postsScanned).toBe(19);
		expect(MNEMOS_CORPUS_TELEMETRY.extractorModel).toBe('Qwen/Qwen3.6-35B-A3B-FP8');

		const posts = await getAllPosts({ includeDisabled: false });
		const tocBySlug = new Map(posts.map((p) => [p.slug, new Set(p.toc.map((entry) => entry.id))]));

		const nodeIds = new Set(MNEMOS_SAMPLE_NODES.map((n) => n.id));
		const edgeIds = new Set(MNEMOS_SAMPLE_EDGES.map((e) => e.id));

		for (const node of MNEMOS_SAMPLE_NODES) {
			if (node.sourceSlug) {
				const toc = tocBySlug.get(node.sourceSlug);
				expect(toc, `Missing node sourceSlug ${node.sourceSlug}`).toBeDefined();
				if (node.sourceAnchor) {
					expect(
						toc?.has(node.sourceAnchor),
						`Missing node sourceAnchor #${node.sourceAnchor} in ${node.sourceSlug}`
					).toBe(true);
				}
			}
		}

		for (const edge of MNEMOS_SAMPLE_EDGES) {
			expect(nodeIds.has(edge.from)).toBe(true);
			expect(nodeIds.has(edge.to)).toBe(true);
			expect(edge.confidence).toBeGreaterThan(0);
			expect(edge.confidence).toBeLessThanOrEqual(1);
			const toc = tocBySlug.get(edge.sourceSlug);
			expect(toc, `Missing edge sourceSlug ${edge.sourceSlug}`).toBeDefined();
			expect(
				toc?.has(edge.sourceAnchor),
				`Missing edge sourceAnchor #${edge.sourceAnchor} in ${edge.sourceSlug}`
			).toBe(true);
		}

		const cardTypes = new Set<string>();
		const coveredNodeIds = new Set<string>();
		for (const card of MNEMOS_SAMPLE_CARDS) {
			cardTypes.add(card.cardType);
			expect(nodeIds.has(card.anchorNodeId)).toBe(true);
			coveredNodeIds.add(card.anchorNodeId);
			if (card.anchorEdgeId) {
				expect(edgeIds.has(card.anchorEdgeId)).toBe(true);
				const edge = MNEMOS_SAMPLE_EDGES.find((e) => e.id === card.anchorEdgeId);
				if (edge) {
					coveredNodeIds.add(edge.from);
					coveredNodeIds.add(edge.to);
				}
			}
			if (card.sourceSlug && card.sourceAnchor) {
				const toc = tocBySlug.get(card.sourceSlug);
				expect(toc, `Missing card sourceSlug ${card.sourceSlug}`).toBeDefined();
				expect(
					toc?.has(card.sourceAnchor),
					`Missing card sourceAnchor #${card.sourceAnchor} in ${card.sourceSlug}`
				).toBe(true);
			}
		}

		expect(coveredNodeIds).toEqual(nodeIds);
		expect(cardTypes).toEqual(
			new Set(['atomic', 'edge_forward', 'edge_reverse', 'provenance', 'neighborhood'])
		);
	});

	it('exports 8 verified public GitHub repositories leading with Comp Bio & GPU stacks', () => {
		expect(OPEN_SOURCE_PROJECTS.length).toBe(8);
		const ids = new Set(OPEN_SOURCE_PROJECTS.map((p) => p.id));
		expect(ids.size).toBe(8);

		for (const repo of OPEN_SOURCE_PROJECTS) {
			expect(repo.repoUrl).toMatch(/^https:\/\/github\.com\/gabenavarro\//);
			expect(repo.status).toBe('Public');
		}

		expect(OPEN_SOURCE_PROJECTS.slice(0, 4).every((p) => p.category === 'comp-bio')).toBe(true);
		expect(OPEN_SOURCE_PROJECTS.slice(4).every((p) => p.category === 'ai-systems')).toBe(true);
	});

	it('holds unreleased consulting names and em-dashes out of public projects data', () => {
		const serialized = JSON.stringify({
			FLAGSHIP_PROJECT,
			OPEN_SOURCE_PROJECTS,
			MNEMOS_CORPUS_TELEMETRY,
			MNEMOS_SAMPLE_NODES,
			MNEMOS_SAMPLE_EDGES,
			MNEMOS_SAMPLE_CARDS
		});
		expect(serialized).not.toContain('—');
		expect(serialized.toLowerCase()).not.toContain('engrambio');
	});
});
