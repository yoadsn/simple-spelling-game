// src/core/scoring/ScoringEngine.ts

import { ROUNDS_PER_LEVEL } from '../engine/gameConfig';

/**
 * Scoring Engine – pure math for calculating points earned for a word.
 * 
 * Based on the Diminishing Returns economy model from the game design:
 * - Each level has a lifetime pool of 10,000 points
 * - MaxWordScore = (RemainingPool / TotalWordsInLevel) / 2
 * - Easy Mode: FinalScore = MaxWordScore - (MistakeCount × PenaltyPerMistake)
 *   where PenaltyPerMistake = MaxWordScore / WordLength
 * - Hard Mode: FinalScore = MaxWordScore × (LettersTypedCorrectly / WordLength)
 *
 * Input:
 *   - remainingPool: points remaining in the level's pool (LevelTotalPoints - PointsEarnedSoFar)
 *   - wordLength: length of the submitted word
 *   - mistakes: number of mistakes made (Easy mode only)
 *   - lettersTypedCorrectly: number of correct letters before failure (Hard mode only)
 *   - mode: 'EASY' | 'HARD'
 *   - totalWordsInLevel: total number of words in this level (default: ROUNDS_PER_LEVEL)
 *
 * Output:
 *   - ScoreResult containing pointsEarned and optional multiplier/reason.
 */

export type GameMode = 'EASY' | 'HARD';

export interface ScoreResult {
    pointsEarned: number;
    maxWordScore?: number;
    reason?: string;
}

/**
 * Calculate score based on the game design specification.
 * 
 * The scoring uses a diminishing returns model where the potential score
 * decreases as more points are earned from a level's pool.
 */
export function calculateScore(params: {
    remainingPool: number;
    wordLength: number;
    mistakes?: number;
    lettersTypedCorrectly?: number;
    mode: GameMode;
    totalWordsInLevel?: number;
}): ScoreResult {
    const {
        remainingPool,
        wordLength,
        mistakes = 0,
        lettersTypedCorrectly = 0,
        mode,
        totalWordsInLevel = ROUNDS_PER_LEVEL, // Use config value
    } = params;

    // Step 1: Calculate MaxWordScore from remaining pool
    // Formula: MaxWordScore = (RemainingPool / TotalWordsInLevel) / 2
    // Dividing by 2 ensures the pool is never fully drained in a single run
    const maxWordScore = (remainingPool / totalWordsInLevel) / 2;

    let finalScore: number;
    let reason: string;

    if (mode === 'EASY') {
        // Easy Mode Formula:
        // PenaltyPerMistake = MaxWordScore / WordLength
        // FinalScore = MaxWordScore - (MistakeCount × PenaltyPerMistake)
        // Minimum score = 0

        const penaltyPerMistake = maxWordScore / wordLength;
        finalScore = maxWordScore - (mistakes * penaltyPerMistake);
        finalScore = Math.max(0, finalScore); // Ensure non-negative

        reason = mistakes === 0 ? 'Perfect' : `${mistakes} mistake(s)`;
    } else {
        // Hard Mode Formula:
        // FinalScore = MaxWordScore × (LettersTypedCorrectly / WordLength)

        finalScore = maxWordScore * (lettersTypedCorrectly / wordLength);

        if (lettersTypedCorrectly === wordLength) {
            reason = 'Perfect (Hard Mode)';
        } else if (lettersTypedCorrectly === 0) {
            reason = 'Failed immediately';
        } else {
            reason = `${lettersTypedCorrectly}/${wordLength} letters correct`;
        }
    }

    // Round down to whole points
    const pointsEarned = Math.floor(finalScore);

    return {
        pointsEarned,
        maxWordScore: Math.floor(maxWordScore),
        reason,
    };
}

export type WordFrequencyMap = Record<string, number>;

/**
 * Calculates a "Spelling Difficulty Score" for a Hebrew word.
 * Higher score = Harder to spell.
 *
 * Factors:
 * 1. Word Length.
 * 2. Phonetic Ambiguity (Sound-alikes: Kuf/Kaf, Tet/Tav, etc).
 * 3. Silent/Guttural letters (Aleph/Ayin/He).
 * 4. Mid-word Vav/Yod (Ktiv Male ambiguity).
 * 5. Cluster penalty (consecutive difficult letters).
 * 6. Frequency (Optional: Rarity penalty).
 *
 * @param word - The Hebrew word to evaluate.
 * @param wordFrequencyMap - Optional. A map of { word: frequencyCount }.
 * If provided, rarer words get a penalty.
 */
export function scoreWordSpellingDifficulty(
    word: string,
    wordFrequencyMap?: WordFrequencyMap
): number {
    // 1. Sanitize: Remove non-Hebrew characters and trim
    const cleanWord = word.trim().replace(/[^א-ת]/g, "");

    // Edge case: empty string
    if (!cleanWord) return 0;

    let score = 0;

    // --- CONFIGURATION: Letter Weights ---

    // Group 1: The "Silent/Guttural" (Highest ambiguity)
    // Aleph and Ayin are often silent or indistinguishable.
    // He is tricky at the end of words (Ah vs A).
    const highRisk = new Set(['א', 'ע', 'ה']);

    // Group 2: Strong Homophones & Morphology
    // Tet/Tav, Kuf/Kaf (both sounds), Samekh/Sin (via Shin).
    // Kaf is included here because it confuses with both Kuf (Stop) and Het (Fricative).
    const medRisk = new Set(['ט', 'ת', 'ק', 'כ', 'ס']);

    // Group 3: Common/Soft Confusions
    // Het (confuses with Khaf), Bet (confuses with Vav), Vav (confuses with Bet).
    const lowRisk = new Set(['ח', 'ב', 'ו']);

    // Special handling for Shin (ש)
    // In unpointed text, 'ש' is ambiguous. It could be Shin (Sh) or Sin (S).
    // If it is Sin, it sounds exactly like Samekh (ס).
    const charShin = 'ש';

    // --- ALGORITHM ---

    // 1. Base Length Factor: Longer words are harder to visualize
    score += cleanWord.length * 0.2;

    // 2. Character Analysis Loop
    for (let i = 0; i < cleanWord.length; i++) {
        const char = cleanWord[i];
        const nextChar = cleanWord[i + 1] || null;
        const isFirst = i === 0;
        const isLast = i === cleanWord.length - 1;

        // A. Assign Weights based on letter groups
        if (highRisk.has(char)) {
            // Penalty boost: 'He' at the end of a word is very often confused with Aleph
            if (char === 'ה' && isLast) {
                score += 4.0;
            } else {
                score += 3.5;
            }
        }
        else if (medRisk.has(char)) {
            score += 3.0;
        }
        else if (lowRisk.has(char)) {
            score += 2.0;
        }
        else if (char === charShin) {
            // Moderate penalty for Shin/Sin ambiguity
            score += 2.5;
        }

        // B. Ktiv Male/Haser Ambiguity (The "Vav/Yod" problem)
        // If Vav or Yod appear in the middle of a word, it's often unclear 
        // if they should be written or omitted (e.g., "שולחן" vs "שלחן").
        if ((char === 'ו' || char === 'י') && !isFirst && !isLast) {
            score += 1.5;
        }

        // C. Cluster Penalty
        // If the current letter AND the next letter are both "Risk" letters,
        // the difficulty creates a cognitive load spike.
        // e.g., "משכנתא" (Kaf + Nun + Tav + Aleph)
        if (nextChar && isRiskyChar(char) && isRiskyChar(nextChar)) {
            score += 2.0;
        }
    }

    // 3. Frequency Penalty (Optional)
    // If a map is provided, we punish rare words.
    // Assumption: Map contains raw occurrences (e.g., 'the': 10000, 'platypus': 5)
    if (wordFrequencyMap) {
        const frequency = wordFrequencyMap[cleanWord] || 0;

        if (frequency === 0) {
            score += 5; // Very rare / Unknown word
        } else if (frequency < 100) {
            score += 3; // Uncommon
        } else if (frequency < 1000) {
            score += 1; // Average
        }
        // Very common words get 0 penalty
    }

    return parseFloat(score.toFixed(1));
}

/**
 * Creates a word pack with spelling difficulties for a list of words.
 * Difficulties are normalized to 1-10 scale.
 * @param words - Array of words to evaluate.
 * @param wordFrequencyMap - Optional frequency map for rarity penalty.
 * @returns Array of [word, difficulty] tuples, sorted by difficulty descending.
 */
export function createWordPack(words: string[], wordFrequencyMap?: WordFrequencyMap): [string, number][] {
    const rawScores = words.map(word => ({
        word,
        rawScore: scoreWordSpellingDifficulty(word, wordFrequencyMap)
    }));

    if (rawScores.length === 0) return [];

    const scores = rawScores.map(item => item.rawScore);
    const minRaw = Math.min(...scores);
    const maxRaw = Math.max(...scores);

    const normalized = rawScores.map(item => {
        let difficulty: number;
        if (maxRaw === minRaw) {
            difficulty = 5;
        } else {
            const result = ((item.rawScore - minRaw) * (10 - 1)) / (maxRaw - minRaw) + 1;
            difficulty = Math.round(result);
        }
        return [item.word, difficulty] as [string, number];
    });

    // Sort by difficulty descending
    normalized.sort((a, b) => b[1] - a[1]);

    return normalized;
}

// Helper to determine if a letter contributes to cluster difficulty
function isRiskyChar(c: string): boolean {
    return ['א', 'ע', 'ה', 'ט', 'ת', 'ק', 'כ', 'ס', 'ח', 'ש', 'ב', 'ו'].includes(c);
}
