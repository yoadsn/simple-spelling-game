// src/core/level/LevelDirector.ts

import { ROUNDS_PER_LEVEL, LEVEL_TOTAL_POINTS } from "../engine/gameConfig";
import type { Word, LevelState } from "../types";

type LevelGeneratorParams = { levelIndex: number; wordPack: Word[] };

/**
 * Level director – generates a LevelState based on level index.
 * Prioritizes words at exact difficulty, then lower, then higher difficulties.
 * Allows reuse of words if insufficient unique words available.
 */
export function generateLevel({ levelIndex, wordPack }: LevelGeneratorParams): LevelState {
    const wordsPerLevel = ROUNDS_PER_LEVEL;
    const candidates: Word[] = [];

    // First, add exact matches
    candidates.push(...wordPack.filter(w => (w.difficulty ?? 1) === levelIndex));

    // If not enough, add from lower difficulties (higher difficulties first among lower)
    if (candidates.length < wordsPerLevel) {
        const lower = wordPack
            .filter(w => (w.difficulty ?? 1) < levelIndex)
            .sort((a, b) => (b.difficulty ?? 1) - (a.difficulty ?? 1));
        candidates.push(...lower);
    }

    // If still not enough, add from higher difficulties (lower difficulties first among higher)
    if (candidates.length < wordsPerLevel) {
        const higher = wordPack
            .filter(w => (w.difficulty ?? 1) > levelIndex)
            .sort((a, b) => (a.difficulty ?? 1) - (b.difficulty ?? 1));
        candidates.push(...higher);
    }

    // Sample words, allowing reuse if candidates are insufficient
    const wordsToUse: Word[] = [];
    const available = candidates.length;
    if (available === 0) {
        console.warn(`No words available for level ${levelIndex}`);
    } else {
        for (let i = 0; i < wordsPerLevel; i++) {
            const index = Math.floor(Math.random() * available);
            wordsToUse.push(candidates[index]);
        }
    }

    return {
        targetWords: wordsToUse,
        currentWordIndex: 0,
        pointsPool: LEVEL_TOTAL_POINTS, // Use config value
        timeLimitSeconds: 30, // Default time limit
        roundHistory: [],
    };
}
