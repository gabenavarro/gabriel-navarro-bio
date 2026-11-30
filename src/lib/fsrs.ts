/**
 * Lightweight client-safe FSRS-6 (Free Spaced Repetition Scheduler) engine
 * mirroring Mnemos's 4-grade (`Again`, `Hard`, `Good`, `Easy`) scheduling loop.
 */

export type FsrsGrade = 1 | 2 | 3 | 4;

/** 0 = New, 1 = Learning, 2 = Review, 3 = Relearning */
export type FsrsStateCode = 0 | 1 | 2 | 3;

export interface FsrsCardState {
	stability: number;
	difficulty: number;
	reps: number;
	lapses: number;
	state: FsrsStateCode;
	intervalDays: number;
}

const INITIAL_STABILITY: Record<FsrsGrade, number> = {
	1: 0.212,
	2: 1.2931,
	3: 2.3065,
	4: 8.2956
};

const INITIAL_INTERVAL: Record<FsrsGrade, number> = {
	1: 10 / 1440, // 10 min
	2: 0.5, // 12 hr
	3: 2, // 2 days
	4: 8 // 8 days
};

const FSRS_DECAY = 0.5;
const FSRS_FACTOR = 19 / 81;

function clamp(val: number, min: number, max: number): number {
	return Math.max(min, Math.min(max, val));
}

function initialDifficulty(grade: FsrsGrade): number {
	return clamp(7.1949 - Math.exp(0.5345 * (grade - 1)) + 1, 1, 10);
}

/** Return the fresh baseline state of an unreviewed card. */
export function createInitialFsrsState(): FsrsCardState {
	return {
		stability: 0,
		difficulty: 5.0,
		reps: 0,
		lapses: 0,
		state: 0,
		intervalDays: 0
	};
}

/**
 * Compute updated FSRS state and next due interval for a given grade (1–4).
 * Guarantees strict monotonic intervals: Again < Hard < Good < Easy.
 */
export function scheduleFsrsCard(
	prev: FsrsCardState,
	grade: FsrsGrade,
	elapsedDays?: number
): FsrsCardState {
	if (prev.state === 0) {
		return {
			stability: INITIAL_STABILITY[grade],
			difficulty: Number(initialDifficulty(grade).toFixed(2)),
			reps: 1,
			lapses: grade === 1 ? 1 : 0,
			state: grade <= 2 ? 1 : 2,
			intervalDays: INITIAL_INTERVAL[grade]
		};
	}

	const elapsed = Math.max(0, elapsedDays ?? Math.max(1, prev.intervalDays));
	const baseStability = Math.max(0.2, prev.stability);
	const retrievability = Math.pow(1 + FSRS_FACTOR * (elapsed / baseStability), -FSRS_DECAY);

	const dTarget = prev.difficulty - 0.65 * (grade - 3);
	const nextDifficulty = Number(
		clamp(0.9 * dTarget + 0.1 * initialDifficulty(4), 1, 10).toFixed(2)
	);

	if (grade === 1) {
		const lapseStability = Number(clamp(baseStability * 0.35, 0.2, baseStability).toFixed(2));
		return {
			stability: lapseStability,
			difficulty: nextDifficulty,
			reps: prev.reps + 1,
			lapses: prev.lapses + 1,
			state: 3,
			intervalDays: 10 / 1440
		};
	}

	const recallGain =
		Math.exp(1.15) *
		(11 - prev.difficulty) *
		Math.pow(baseStability, -0.25) *
		(Math.exp((1 - retrievability) * 1.45) - 1);

	const hardInterval = Math.max(1, Math.round(baseStability * (1 + recallGain * 0.42)));
	const goodInterval = Math.max(hardInterval + 1, Math.round(baseStability * (1 + recallGain)));
	const easyInterval = Math.max(
		goodInterval + 2,
		Math.round(baseStability * (1 + recallGain) * 1.45)
	);

	const intervalByGrade: Record<2 | 3 | 4, number> = {
		2: hardInterval,
		3: goodInterval,
		4: easyInterval
	};

	const nextInterval = intervalByGrade[grade];
	return {
		stability: Number(Math.max(baseStability, nextInterval).toFixed(2)),
		difficulty: nextDifficulty,
		reps: prev.reps + 1,
		lapses: prev.lapses,
		state: 2,
		intervalDays: nextInterval
	};
}

/** Human-readable interval label matching SRS grade button readouts. */
export function formatInterval(days: number): string {
	if (days < 1 / 24) {
		const mins = Math.max(1, Math.round(days * 1440));
		return `${mins} min`;
	}
	if (days < 1) {
		const hours = Math.max(1, Math.round(days * 24));
		return `${hours} hr`;
	}
	const roundedDays = Math.round(days);
	if (roundedDays === 1) return '1 day';
	if (roundedDays < 14) return `${roundedDays} days`;
	if (roundedDays < 60) {
		const weeks = Number((roundedDays / 7).toFixed(1));
		return `${weeks} wks`;
	}
	const months = Number((roundedDays / 30).toFixed(1));
	return `${months} mos`;
}
