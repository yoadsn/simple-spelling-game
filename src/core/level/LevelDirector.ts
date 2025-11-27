// src/core/level/LevelDirector.ts

import type { Word, LevelState } from "../types";

/**
 * Simple level director – generates a LevelState based on level index.
 * In a real app this would consider user history, difficulty scaling, etc.
 */
export function generateLevel(params: { levelIndex: number; wordPack: Word[] }): LevelState {
    const { levelIndex, wordPack } = params;
    // For demo purposes, select a slice of words proportional to level index.
    const wordsPerLevel = 5;
    const start = (levelIndex - 1) * wordsPerLevel;
    const targetWords = wordPack.slice(start, start + wordsPerLevel);
    const pointsPool = targetWords.reduce((sum, w) => sum + w.text.length * 10, 0); // base pool
    const timeLimitSeconds = levelIndex > 5 ? 30 : undefined; // harder levels get a time limit
    return {
        targetWords,
        currentWordIndex: 0,
        pointsPool,
        timeLimitSeconds,
    };
}
