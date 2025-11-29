// src/core/engine/gameConfig.ts

/**
 * Game Configuration Constants
 * 
 * These parameters are soft-coded to allow balancing and testing.
 * Based on Section 5 of the Game Design Document.
 */

/**
 * Total number of levels in the game.
 * Default from spec: 10
 */
export const MAX_LEVELS = 10;

/**
 * Lifetime point pool per level (for diminishing returns economy).
 * Default from spec: 10,000
 */
export const LEVEL_TOTAL_POINTS = 10_000;

/**
 * Number of words (rounds) per level.
 * Default from spec: 10
 * Current value: 5 (for easier debugging)
 */
export const ROUNDS_PER_LEVEL = 5;

/**
 * Percentage of perfect scores required to advance to the next level.
 * Default from spec: 60% (0.6)
 */
export const PASS_THRESHOLD = 0.6;

/**
 * Starting lives for a "Play" (game session).
 * Default from spec: 5
 */
export const MAX_LIVES = 5;

/**
 * Timer duration (in seconds) for word display in Hard Mode.
 * Default from spec: 3.0 seconds
 */
export const WORD_DISPLAY_SECONDS = 5.0;

/**
 * The level at which Hard Mode mechanics begin.
 * Hard Mode includes:
 * - Timed word presentation
 * - No input hints
 * - Sudden death input validation
 * - Different scoring formula
 */
export const HARD_LEVEL_START = 4; // Debug value, normally higher (e.g. 5)

/**
 * Maximum number of entries in the local leaderboard history.
 * Default from spec: 50
 */
export const LEADERBOARD_SIZE = 50;

/**
 * @deprecated Use ROUNDS_PER_LEVEL instead
 */
export const WORDS_PER_LEVEL = ROUNDS_PER_LEVEL;

/**
 * Delay (in milliseconds) after word presentation before advancing to the next word.
 * Default from spec: 1 second
 */
export const ROUND_FEEDBACK_DELAY = 1500;
