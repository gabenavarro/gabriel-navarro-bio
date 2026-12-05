import { describe, expect, it } from 'vitest';
import {
	FLAGSHIP_PROJECT,
	MNEMOS_SAMPLE_CARDS,
	MNEMOS_SAMPLE_EDGES,
	MNEMOS_SAMPLE_NODES,
	OPEN_SOURCE_PROJECTS
} from '#lib/data/projects.js';
import {
	createInitialFsrsState,
	formatInterval,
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

		// Review state progression
		const reviewCard: FsrsCardState = scheduleFsrsCard(initial, 3);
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

	it('formats short and long due intervals cleanly', () => {
		expect(formatInterval(10 / 1440)).toBe('10 min');
		expect(formatInterval(0.5)).toBe('12 hr');
		expect(formatInterval(1)).toBe('1 day');
		expect(formatInterval(6)).toBe('6 days');
		expect(formatInterval(21)).toBe('3 wks');
		expect(formatInterval(90)).toBe('3 mos');
	});
});

describe('projects & mnemos sample dataset', () => {
	it('includes all five Mnemos flashcard types anchored cleanly to valid graph items', () => {
		const nodeIds = new Set(MNEMOS_SAMPLE_NODES.map((n) => n.id));
		const edgeIds = new Set(MNEMOS_SAMPLE_EDGES.map((e) => e.id));

		for (const edge of MNEMOS_SAMPLE_EDGES) {
			expect(nodeIds.has(edge.from)).toBe(true);
			expect(nodeIds.has(edge.to)).toBe(true);
			expect(edge.confidence).toBeGreaterThan(0);
			expect(edge.confidence).toBeLessThanOrEqual(1);
		}

		const cardTypes = new Set<string>();
		for (const card of MNEMOS_SAMPLE_CARDS) {
			cardTypes.add(card.cardType);
			expect(nodeIds.has(card.anchorNodeId)).toBe(true);
			if (card.anchorEdgeId) {
				expect(edgeIds.has(card.anchorEdgeId)).toBe(true);
			}
		}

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
			MNEMOS_SAMPLE_NODES,
			MNEMOS_SAMPLE_EDGES,
			MNEMOS_SAMPLE_CARDS
		});
		expect(serialized).not.toContain('—');
		expect(serialized.toLowerCase()).not.toContain('engram');
	});
});
