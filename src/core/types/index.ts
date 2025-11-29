export interface UserProfile {
    id?: number;
    name: string;
    createdAt: number;
}

export interface LevelTracking {
    id?: number;
    userId: number;
    levelId: number;
    pointsEarned: number;
    status: 'locked' | 'unlocked' | 'gold';
}

export interface ScoreEntry {
    id?: number;
    userId: number;
    totalScore: number;
    maxLevel: number;
    playedAt: number;
}

export type GameStatus = 'IDLE' | 'LEVEL_INTRO' | 'ROUND_ACTIVE' | 'ROUND_FEEDBACK' | 'LEVEL_SUMMARY' | 'GAME_OVER' | 'ADMIN';

export interface GameState {
    status: GameStatus;
    currentLevel: number;
    currentScore: number; // Total cumulative score (never resets, persists across all plays)
    lives: number;
    roundState?: RoundState;
    roundHistory?: ('CORRECT' | 'INCORRECT')[];
    lastLevelResult?: 'PASSED' | 'FAILED';
    levelPool?: number; // Current level's remaining points pool (for debugging)
    isHardMode?: boolean; // Whether the current level is in Hard Mode
}

// New domain types for game logic
export interface Word {
    id: string;
    text: string;
    difficulty?: number;
}

export interface PlaySession {
    currentLives: number;
    currentLevelIndex: number;
    sessionScore: number;
    levelState?: LevelState;
}

export interface LevelState {
    targetWords: Word[];
    currentWordIndex: number;
    pointsPool: number;
    timeLimitSeconds?: number;
    roundHistory: ('CORRECT' | 'INCORRECT')[];
}

export interface RoundState {
    status: 'PRESENTING' | 'INPUT' | 'FEEDBACK';
    userInput?: string;
    feedback?: 'CORRECT' | 'INCORRECT';
    currentWord?: Word;
}

export interface ScoreResult {
    pointsEarned: number;
    multiplier?: number;
    reason?: string;
}
