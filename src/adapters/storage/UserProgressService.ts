import { db, type UserProgress } from './db';
import { LEVEL_TOTAL_POINTS } from '../../core/engine/gameConfig';

const DEFAULT_USER_ID = 'default';

export class UserProgressService {
    /**
     * Get or create user progress
     */
    static async getProgress(): Promise<UserProgress> {
        let progress = await db.userProgress.where('userId').equals(DEFAULT_USER_ID).first();

        if (!progress) {
            // Initialize new user
            progress = {
                userId: DEFAULT_USER_ID,
                totalScore: 0,
                levelPools: {},
                lastPlayed: new Date(),
            };
            await db.userProgress.add(progress);
        }

        return progress;
    }

    /**
     * Get remaining pool for a specific level
     */
    static async getLevelPool(level: number): Promise<number> {
        const progress = await this.getProgress();
        return progress.levelPools[level] ?? LEVEL_TOTAL_POINTS;
    }

    /**
     * Update level pool after scoring
     */
    static async updateLevelPool(level: number, newPool: number): Promise<void> {
        const progress = await this.getProgress();
        progress.levelPools[level] = newPool;
        progress.lastPlayed = new Date();
        await db.userProgress.put(progress);
    }

    /**
     * Update total score (replaces the current total)
     */
    static async updateTotalScore(newTotal: number): Promise<void> {
        const progress = await this.getProgress();
        progress.totalScore = newTotal;
        progress.lastPlayed = new Date();
        await db.userProgress.put(progress);
    }

    /**
     * Get total score
     */
    static async getTotalScore(): Promise<number> {
        const progress = await this.getProgress();
        return progress.totalScore;
    }

    /**
     * Reset all progress
     */
    static async resetProgress(): Promise<void> {
        await db.userProgress.where('userId').equals(DEFAULT_USER_ID).delete();
    }
}
