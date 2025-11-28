import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { GameEngine } from '../../core/engine/GameEngine';
import type { GameState, Word } from '../../core/types';
import heCsv from '../../assets/wordpacks/he.csv?raw';

// Helper to parse CSV to Word[]
const parseCsvToWordPack = (csv: string): Word[] => {
    const lines = csv.trim().split('\n').slice(1); // Ignore header
    return lines.map((line, index) => {
        const [text, difficultyStr] = line.split(',');
        return {
            id: `word-${index}-${text}`,
            text: text.trim(),
            difficulty: Math.round(parseFloat(difficultyStr.trim()))
        };
    });
};

interface GameStore {
    engine: GameEngine;
    gameState: GameState;
    totalScore: number;
    startGame: () => void;
    startInput: () => void;
    nextLevel: () => void;
    submitWord: (input: string) => void;
    resetGame: () => void;
    loadTotalScore: () => Promise<void>;
    abortGame: () => void;
    goToAdmin: () => void;
    goToMainMenu: () => void;
}

// Persisted state interface
interface PersistedGameState {
    currentLevel: number;
    currentScore: number;
    lives: number;
    status: GameState['status'];
}

// Initialize engine with parsed CSV wordpack
const wordPack = parseCsvToWordPack(heCsv);
const engine = new GameEngine(wordPack);

export const useGameStore = create<GameStore>()(
    persist(
        (set) => {
            // Subscribe to engine changes
            engine.subscribe((state) => {
                set({ gameState: { ...state } });
            });

            // Load total score on initialization
            import('../../adapters/storage/UserProgressService').then(({ UserProgressService }) => {
                UserProgressService.getTotalScore().then(totalScore => {
                    set({ totalScore });
                }).catch(console.error);
            });

            return {
                engine,
                gameState: engine.getState(),
                totalScore: 0,
                startGame: async () => {
                    await engine.startGame();
                },
                startInput: () => engine.startInput(),
                nextLevel: () => engine.nextLevel(),
                submitWord: (input: string) => engine.submitWord(input),
                resetGame: async () => {
                    // Clear persisted state and database
                    localStorage.removeItem('spelling-game-storage');
                    const { UserProgressService } = await import('../../adapters/storage/UserProgressService');
                    await UserProgressService.resetProgress();
                    window.location.reload();
                },
                loadTotalScore: async () => {
                    const { UserProgressService } = await import('../../adapters/storage/UserProgressService');
                    const totalScore = await UserProgressService.getTotalScore();
                    set({ totalScore });
                },
                abortGame: () => engine.abortGame(),
                goToAdmin: () => engine.setStatus('ADMIN'),
                goToMainMenu: () => engine.setStatus('IDLE'),
            };
        },
        {
            name: 'spelling-game-storage',
            // Only persist the essential game state, not the entire engine
            partialize: (state) => ({
                gameState: {
                    status: state.gameState.status,
                    currentLevel: state.gameState.currentLevel,
                    currentScore: state.gameState.currentScore,
                    lives: state.gameState.lives,
                } as PersistedGameState,
            }),
            // Restore the game state when hydrating
            onRehydrateStorage: () => (state) => {
                if (state?.gameState) {
                    const persistedState = state.gameState as unknown as PersistedGameState;
                    // Only restore if the game was in progress (not IDLE or GAME_OVER)
                    if (persistedState.status !== 'IDLE' && persistedState.status !== 'GAME_OVER') {
                        // Restore the basic state to the engine
                        // Note: We can't fully restore mid-round state, so we'll restart the current level
                        engine['state'].currentLevel = persistedState.currentLevel;
                        engine['state'].currentScore = persistedState.currentScore;
                        engine['state'].lives = persistedState.lives;
                        engine['state'].status = 'IDLE';
                        engine.forceNotify();
                    }
                }
            },
        }
    )
);
