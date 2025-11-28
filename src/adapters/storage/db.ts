import Dexie, { type EntityTable } from 'dexie';
import type { UserProfile, LevelTracking, ScoreEntry } from '../../core/types';

// User progress tracking
export interface UserProgress {
    id?: number;
    userId: string; // 'default' for single user
    totalScore: number; // Cumulative score across all plays
    levelPools: Record<number, number>; // Remaining points per level
    lastPlayed: Date;
}

const db = new Dexie('SpellingGameDB') as Dexie & {
    profiles: EntityTable<UserProfile, 'id'>;
    levelTracking: EntityTable<LevelTracking, 'id'>;
    scores: EntityTable<ScoreEntry, 'id'>;
    userProgress: EntityTable<UserProgress, 'id'>;
};

db.version(1).stores({
    profiles: '++id, &name',
    levelTracking: '++id, [userId+levelId]',
    scores: '++id, userId, totalScore'
});

// Add userProgress table in version 2
db.version(2).stores({
    profiles: '++id, &name',
    levelTracking: '++id, [userId+levelId]',
    scores: '++id, userId, totalScore',
    userProgress: '++id, &userId'
});

export { db };
