/**
 * True 21-parameter FSRS-6 scheduler (aligned with py-fsrs 6.x in Mnemos).
 *
 * Implements the power-law forgetting curve R(t, S) = (1 + FACTOR * t / S)^(-w[20]),
 * short-term same-day stability updates (w[17..19]), linear-damping difficulty updates
 * with mean reversion (w[4..7]), recall stability growth (w[8..10,15,16]), and
 * forget/lapse stability scaling (w[11..14,17,18]).
 */

export type FsrsGrade = 1 | 2 | 3 | 4; // 1=Again, 2=Hard, 3=Good, 4=Easy

export type FsrsCardLifecycle = 0 | 1 | 2 | 3; // 0=New, 1=Learning, 2=Review, 3=Relearning

export interface FsrsCardState {
	stability: number;
	difficulty: number;
	reps: number;
	lapses: number;
	state: FsrsCardLifecycle;
	step: number | null;
	intervalDays: number;
}

export interface ForgettingCurvePoint {
	day: number;
	retrievability: number;
}

export const FSRS6_DEFAULT_PARAMETERS: readonly number[] = [
	0.212, 1.2931, 2.3065, 8.2956, 6.4133, 0.8334, 3.0194, 0.001, 1.8722, 0.1666, 0.796, 1.4835,
	0.0614, 0.2629, 1.6483, 0.6014, 1.8729, 0.5425, 0.0912, 0.0658, 0.1542
];

export const FSRS6_DESIRED_RETENTION = 0.9;
export const LEARNING_STEPS_DAYS: readonly number[] = [1 / 1440, 10 / 1440];
export const RELEARNING_STEPS_DAYS: readonly number[] = [10 / 1440];

const STABILITY_MIN = 0.001;
const MIN_DIFFICULTY = 1.0;
const MAX_DIFFICULTY = 10.0;
const MAX_INTERVAL_DAYS = 36500;

function clampDifficulty(difficulty: number): number {
	return Math.min(MAX_DIFFICULTY, Math.max(MIN_DIFFICULTY, difficulty));
}

function clampStability(stability: number): number {
	return Math.max(STABILITY_MIN, stability);
}

function decayFactor(params: readonly number[]): { decay: number; factor: number } {
	const decay = -params[20];
	const factor = Math.pow(0.9, 1 / decay) - 1;
	return { decay, factor };
}

export function createInitialFsrsState(): FsrsCardState {
	return {
		stability: 0,
		difficulty: 0,
		reps: 0,
		lapses: 0,
		state: 0,
		step: 0,
		intervalDays: 0
	};
}

/** Instantaneous recall probability R(t, S) using FSRS-6 power-law decay. */
export function computeRetrievability(
	elapsedDays: number,
	stability: number,
	params: readonly number[] = FSRS6_DEFAULT_PARAMETERS
): number {
	if (stability <= 0) return 0;
	const { decay, factor } = decayFactor(params);
	return Math.pow(1 + factor * (Math.max(0, elapsedDays) / stability), decay);
}

/** Next optimal review interval in whole days targeting desiredRetention (default 90%). */
export function computeNextInterval(
	stability: number,
	desiredRetention: number = FSRS6_DESIRED_RETENTION,
	params: readonly number[] = FSRS6_DEFAULT_PARAMETERS
): number {
	const { decay, factor } = decayFactor(params);
	const raw = (stability / factor) * (Math.pow(desiredRetention, 1 / decay) - 1);
	return Math.min(MAX_INTERVAL_DAYS, Math.max(1, Math.round(raw)));
}

function initialStability(rating: FsrsGrade, w: readonly number[]): number {
	return clampStability(w[rating - 1]);
}

function initialDifficulty(rating: FsrsGrade, clamp: boolean, w: readonly number[]): number {
	const raw = w[4] - Math.exp(w[5] * (rating - 1)) + 1;
	return clamp ? clampDifficulty(raw) : raw;
}

function shortTermStability(stability: number, rating: FsrsGrade, w: readonly number[]): number {
	let increase = Math.exp(w[17] * (rating - 3 + w[18])) * Math.pow(stability, -w[19]);
	if (rating === 3 || rating === 4) {
		increase = Math.max(increase, 1.0);
	}
	return clampStability(stability * increase);
}

function nextDifficulty(difficulty: number, rating: FsrsGrade, w: readonly number[]): number {
	const arg1 = initialDifficulty(4, false, w);
	const delta = -(w[6] * (rating - 3));
	const arg2 = difficulty + ((10.0 - difficulty) * delta) / 9.0;
	return clampDifficulty(w[7] * arg1 + (1 - w[7]) * arg2);
}

function nextRecallStability(
	difficulty: number,
	stability: number,
	retrievability: number,
	rating: FsrsGrade,
	w: readonly number[]
): number {
	const hardPenalty = rating === 2 ? w[15] : 1;
	const easyBonus = rating === 4 ? w[16] : 1;
	return (
		stability *
		(1 +
			Math.exp(w[8]) *
				(11 - difficulty) *
				Math.pow(stability, -w[9]) *
				(Math.exp((1 - retrievability) * w[10]) - 1) *
				hardPenalty *
				easyBonus)
	);
}

function nextForgetStability(
	difficulty: number,
	stability: number,
	retrievability: number,
	w: readonly number[]
): number {
	const longTerm =
		w[11] *
		Math.pow(difficulty, -w[12]) *
		(Math.pow(stability + 1, w[13]) - 1) *
		Math.exp((1 - retrievability) * w[14]);
	const shortTerm = stability / Math.exp(w[17] * w[18]);
	return Math.min(longTerm, shortTerm);
}

function nextLongTermStability(
	difficulty: number,
	stability: number,
	retrievability: number,
	rating: FsrsGrade,
	w: readonly number[]
): number {
	const raw =
		rating === 1
			? nextForgetStability(difficulty, stability, retrievability, w)
			: nextRecallStability(difficulty, stability, retrievability, rating, w);
	return clampStability(raw);
}

function initialLearningHardIntervalDays(): number {
	if (LEARNING_STEPS_DAYS.length === 1) {
		return LEARNING_STEPS_DAYS[0] * 1.5;
	}
	return (LEARNING_STEPS_DAYS[0] + LEARNING_STEPS_DAYS[1]) / 2;
}

/**
 * Advance a card state after grading with py-fsrs 6.x exact transition rules
 * (with enable_fuzzing=False so UI previews match deterministic intervals).
 */
export function scheduleFsrsCard(
	prev: FsrsCardState,
	grade: FsrsGrade,
	elapsedDays?: number,
	params: readonly number[] = FSRS6_DEFAULT_PARAMETERS
): FsrsCardState {
	const effectiveElapsed = Math.max(
		0,
		elapsedDays ?? (prev.state === 0 || prev.reps === 0 ? 0 : prev.intervalDays)
	);
	const wholeElapsedDays = Math.floor(effectiveElapsed);
	const isSameDay = wholeElapsedDays < 1;

	// State 0: New card (no prior reps or no initialized stability/difficulty)
	if (prev.state === 0 || prev.reps === 0) {
		const stability = initialStability(grade, params);
		const difficulty = initialDifficulty(grade, true, params);

		if (grade === 1) {
			return {
				stability,
				difficulty,
				reps: prev.reps + 1,
				lapses: prev.lapses,
				state: 1,
				step: 0,
				intervalDays: LEARNING_STEPS_DAYS[0]
			};
		}
		if (grade === 2) {
			return {
				stability,
				difficulty,
				reps: prev.reps + 1,
				lapses: prev.lapses,
				state: 1,
				step: 0,
				intervalDays: initialLearningHardIntervalDays()
			};
		}
		if (grade === 3) {
			if (LEARNING_STEPS_DAYS.length > 1) {
				return {
					stability,
					difficulty,
					reps: prev.reps + 1,
					lapses: prev.lapses,
					state: 1,
					step: 1,
					intervalDays: LEARNING_STEPS_DAYS[1]
				};
			}
			return {
				stability,
				difficulty,
				reps: prev.reps + 1,
				lapses: prev.lapses,
				state: 2,
				step: null,
				intervalDays: computeNextInterval(stability, FSRS6_DESIRED_RETENTION, params)
			};
		}
		return {
			stability,
			difficulty,
			reps: prev.reps + 1,
			lapses: prev.lapses,
			state: 2,
			step: null,
			intervalDays: computeNextInterval(stability, FSRS6_DESIRED_RETENTION, params)
		};
	}

	const retrievability = computeRetrievability(wholeElapsedDays, prev.stability, params);
	const updatedStability = isSameDay
		? shortTermStability(prev.stability, grade, params)
		: nextLongTermStability(prev.difficulty, prev.stability, retrievability, grade, params);
	const updatedDifficulty = nextDifficulty(prev.difficulty, grade, params);

	// State 1: Learning
	if (prev.state === 1) {
		const currentStep = prev.step ?? 0;
		if (grade === 1) {
			return {
				stability: updatedStability,
				difficulty: updatedDifficulty,
				reps: prev.reps + 1,
				lapses: prev.lapses,
				state: 1,
				step: 0,
				intervalDays: LEARNING_STEPS_DAYS[0]
			};
		}
		if (grade === 2) {
			const stepIdx = Math.min(currentStep, LEARNING_STEPS_DAYS.length - 1);
			return {
				stability: updatedStability,
				difficulty: updatedDifficulty,
				reps: prev.reps + 1,
				lapses: prev.lapses,
				state: 1,
				step: currentStep,
				intervalDays: LEARNING_STEPS_DAYS[stepIdx]
			};
		}
		if (grade === 3) {
			if (currentStep + 1 >= LEARNING_STEPS_DAYS.length) {
				return {
					stability: updatedStability,
					difficulty: updatedDifficulty,
					reps: prev.reps + 1,
					lapses: prev.lapses,
					state: 2,
					step: null,
					intervalDays: computeNextInterval(updatedStability, FSRS6_DESIRED_RETENTION, params)
				};
			}
			const nextStep = currentStep + 1;
			return {
				stability: updatedStability,
				difficulty: updatedDifficulty,
				reps: prev.reps + 1,
				lapses: prev.lapses,
				state: 1,
				step: nextStep,
				intervalDays: LEARNING_STEPS_DAYS[nextStep]
			};
		}
		return {
			stability: updatedStability,
			difficulty: updatedDifficulty,
			reps: prev.reps + 1,
			lapses: prev.lapses,
			state: 2,
			step: null,
			intervalDays: computeNextInterval(updatedStability, FSRS6_DESIRED_RETENTION, params)
		};
	}

	// State 2: Review
	if (prev.state === 2) {
		if (grade === 1) {
			return {
				stability: updatedStability,
				difficulty: updatedDifficulty,
				reps: prev.reps + 1,
				lapses: prev.lapses + 1,
				state: 3,
				step: 0,
				intervalDays: RELEARNING_STEPS_DAYS[0]
			};
		}
		return {
			stability: updatedStability,
			difficulty: updatedDifficulty,
			reps: prev.reps + 1,
			lapses: prev.lapses,
			state: 2,
			step: null,
			intervalDays: computeNextInterval(updatedStability, FSRS6_DESIRED_RETENTION, params)
		};
	}

	// State 3: Relearning
	const currentRelearnStep = prev.step ?? 0;
	if (grade === 1) {
		return {
			stability: updatedStability,
			difficulty: updatedDifficulty,
			reps: prev.reps + 1,
			lapses: prev.lapses,
			state: 3,
			step: 0,
			intervalDays: RELEARNING_STEPS_DAYS[0]
		};
	}
	if (grade === 2) {
		const stepIdx = Math.min(currentRelearnStep, RELEARNING_STEPS_DAYS.length - 1);
		return {
			stability: updatedStability,
			difficulty: updatedDifficulty,
			reps: prev.reps + 1,
			lapses: prev.lapses,
			state: 3,
			step: currentRelearnStep,
			intervalDays: RELEARNING_STEPS_DAYS[stepIdx]
		};
	}
	if (grade === 3 && currentRelearnStep + 1 < RELEARNING_STEPS_DAYS.length) {
		const nextStep = currentRelearnStep + 1;
		return {
			stability: updatedStability,
			difficulty: updatedDifficulty,
			reps: prev.reps + 1,
			lapses: prev.lapses,
			state: 3,
			step: nextStep,
			intervalDays: RELEARNING_STEPS_DAYS[nextStep]
		};
	}
	return {
		stability: updatedStability,
		difficulty: updatedDifficulty,
		reps: prev.reps + 1,
		lapses: prev.lapses,
		state: 2,
		step: null,
		intervalDays: computeNextInterval(updatedStability, FSRS6_DESIRED_RETENTION, params)
	};
}

/** Generate retrievability R(t, S) curve points from t=0..maxDays for SVG visualization. */
export function generateForgettingCurve(
	stability: number,
	maxDays?: number,
	points = 32,
	params: readonly number[] = FSRS6_DEFAULT_PARAMETERS
): ForgettingCurvePoint[] {
	const safeStability = clampStability(stability);
	const horizon = maxDays ?? Math.max(14, Math.ceil(safeStability * 2.2));
	const count = Math.max(2, points);
	const out: ForgettingCurvePoint[] = [];

	for (let i = 0; i < count; i++) {
		const day = (horizon * i) / (count - 1);
		out.push({
			day,
			retrievability: computeRetrievability(day, safeStability, params)
		});
	}
	return out;
}

export function formatInterval(days: number): string {
	if (days < 1 / 24) {
		const mins = Math.max(1, Math.round(days * 1440));
		return `${mins} min`;
	}
	if (days < 1) {
		const hours = Math.max(1, Math.round(days * 24));
		return `${hours} hr`;
	}
	if (days < 1.5) return '1 day';
	if (days < 14) return `${Math.round(days)} days`;
	if (days < 45) return `${Math.round(days / 7)} wks`;
	if (days < 365) return `${Math.round(days / 30)} mos`;
	return `${(days / 365).toFixed(1)} yrs`;
}
