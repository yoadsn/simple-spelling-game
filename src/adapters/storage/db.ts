import Dexie, { type EntityTable } from 'dexie';
import type { UserProfile, LevelTracking, ScoreEntry } from '../../core/types';

const db = new Dexie('SpellingGameDB') as Dexie & {
    profiles: EntityTable<UserProfile, 'id'>;
    levelTracking: EntityTable<LevelTracking, 'id'>;
    scores: EntityTable<ScoreEntry, 'id'>;
};

db.version(1).stores({
    profiles: '++id, &name',
    levelTracking: '++id, [userId+levelId]',
    scores: '++id, userId, totalScore'
});

export { db };
