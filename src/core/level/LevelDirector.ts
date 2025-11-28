// src/core/level/LevelDirector.ts

import { WORDS_PER_LEVEL } from "../engine/gameConfig";
import type { Word, LevelState } from "../types";

type LevelGeneratorParams = { levelIndex: number; wordPack: Word[] };

/**
 * Simple level director – generates a LevelState based on level index.
 * In a real app this would consider user history, difficulty scaling, etc.
 */
export function generateLevel({ levelIndex, wordPack }: LevelGeneratorParams): LevelState {
    // Simple filter: words with difficulty <= current level
    // In a real game, this would be smarter (spaced repetition, etc.)
    const targetWords = wordPack.filter(w => (w.difficulty || 1) === levelIndex);
    const wordsPerLevel = WORDS_PER_LEVEL;
    // Choose random words from the filtered list
    const wordsToUse = targetWords.sort(() => 0.5 - Math.random()).slice(0, wordsPerLevel);

    // Fallback if no words found
    if (wordsToUse.length === 0) {
        console.warn(`No words found for level ${levelIndex}`);
    }

    return {
        targetWords: wordsToUse,
        currentWordIndex: 0,
        pointsPool: 10000, // Default pool size
        timeLimitSeconds: 30, // Default time limit
        roundHistory: [],
    };
}
