// src/core/scoring/ScoringEngine.ts

/**
 * Scoring Engine – pure math for calculating points earned for a word.
 *
 * Input:
 *   - remainingPool: points remaining in the level's pool (e.g., 10,000 - points already earned)
 *   - wordLength: length of the submitted word
 *   - mistakes: number of mistakes made for this word (0 for correct on first try)
 *   - mode: 'EASY' | 'HARD' – influences base multiplier
 *
 * Output:
 *   - ScoreResult containing pointsEarned and optional multiplier/reason.
 */

export type GameMode = 'EASY' | 'HARD';

export interface ScoreResult {
    pointsEarned: number;
    multiplier?: number;
    reason?: string;
}

/**
 * Simple scoring algorithm:
 *   base = wordLength * 10
 *   multiplier = mode === 'EASY' ? 1.5 : 1.0
 *   penalty = mistakes * 0.2 (reduces multiplier)
 *   final = Math.max(0, Math.floor(base * multiplier * (1 - penalty)))
 *   final is capped by the remainingPool.
 */
export function calculateScore(params: {
    remainingPool: number;
    wordLength: number;
    mistakes: number;
    mode: GameMode;
}): ScoreResult {
    const { remainingPool, wordLength, mistakes, mode } = params;

    // If all letters are wrong, give 0 points
    if (mistakes >= wordLength) {
        return {
            pointsEarned: 0,
            multiplier: 0,
            reason: 'All wrong',
        };
    }

    const base = wordLength * 10;
    const baseMultiplier = mode === 'EASY' ? 1.5 : 1.0;
    const penalty = mistakes * 0.2; // each mistake reduces effectiveness by 20%
    const effectiveMultiplier = Math.max(0, baseMultiplier - penalty);
    const rawPoints = Math.floor(base * effectiveMultiplier);
    const pointsEarned = Math.min(rawPoints, remainingPool);
    const reason = mistakes === 0 ? 'Perfect' : `${mistakes} mistake(s)`;
    return {
        pointsEarned,
        multiplier: effectiveMultiplier,
        reason,
    };
}
