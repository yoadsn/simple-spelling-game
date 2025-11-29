import { db, type UserProgress } from './db';
import { LEVEL_TOTAL_POINTS } from '../../core/engine/gameConfig';
import type { GameState } from '../../core/types';

const DEFAULT_USER_ID = 'default';
const SESSION_STORAGE_KEY = 'spelling-game-session';

export interface PersistedSession {
    gameState: Partial<GameState>;
    timestamp: number;
}

export class GameStateService {
    /**
     * Get or create user progress (Long-term storage)
     */
    static async getUserProgress(): Promise<UserProgress> {
        let progress = await db.userProgress.where('userId').equals(DEFAULT_USER_ID).first();

        if (!progress) {
            // Initialize new user
            progress = {
                userId: DEFAULT_USER_ID,
                totalScore: 0,
                levelPools: {},
                lastPlayed: new Date(),
            };
            const id = await db.userProgress.add(progress) as number;
            progress.id = id;
        }

        return progress;
    }

    /**
     * Get remaining pool for a specific level
     */
    static async getLevelPool(level: number): Promise<number> {
        const progress = await this.getUserProgress();
        return progress.levelPools[level] ?? LEVEL_TOTAL_POINTS;
    }

    /**
     * Update level pool and total score atomically
     */
    static async updateGameProgress(level: number, newPool: number, newTotalScore: number): Promise<void> {
        const progress = await this.getUserProgress();
        progress.levelPools[level] = newPool;
        progress.totalScore = newTotalScore;
        progress.lastPlayed = new Date();
        await db.userProgress.put(progress);
    }

    /**
     * Update level pool after scoring
     */
    static async updateLevelPool(level: number, newPool: number): Promise<void> {
        const progress = await this.getUserProgress();
        progress.levelPools[level] = newPool;
        progress.lastPlayed = new Date();
        await db.userProgress.put(progress);
    }

    /**
     * Update total score (replaces the current total)
     */
    static async updateTotalScore(newTotal: number): Promise<void> {
        const progress = await this.getUserProgress();
        progress.totalScore = newTotal;
        progress.lastPlayed = new Date();
        await db.userProgress.put(progress);
    }

    /**
     * Get total score
     */
    static async getTotalScore(): Promise<number> {
        const progress = await this.getUserProgress();
        return progress.totalScore;
    }

    /**
     * Reset all progress (Long-term storage)
     */
    static async resetProgress(): Promise<void> {
        await db.userProgress.where('userId').equals(DEFAULT_USER_ID).delete();
        this.clearSession();
    }

    // --- Session Management (Short-term storage) ---

    /**
     * Save current game session
     */
    static saveSession(state: GameState): void {
        const session: PersistedSession = {
            gameState: {
                status: state.status,
                currentLevel: state.currentLevel,
                currentScore: state.currentScore,
                lives: state.lives,
                // We could persist more if needed
            },
            timestamp: Date.now(),
        };
        localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(session));
    }

    /**
     * Load saved game session
     */
    static loadSession(): Partial<GameState> | null {
        const json = localStorage.getItem(SESSION_STORAGE_KEY);
        if (!json) return null;

        try {
            const session: PersistedSession = JSON.parse(json);
            // Optional: Check timestamp for expiry?
            return session.gameState;
        } catch (e) {
            console.error('Failed to parse game session', e);
            return null;
        }
    }

    /**
     * Clear current session
     */
    static clearSession(): void {
        localStorage.removeItem(SESSION_STORAGE_KEY);
    }
}
