import { create } from 'zustand';
import { GameEngine } from '../../core/engine/GameEngine';
import type { GameState } from '../../core/types';

interface GameStore extends GameState {
    engine: GameEngine;
    startGame: () => void;
}

const engine = new GameEngine();

export const useGameStore = create<GameStore>((set) => {
    // Subscribe to engine updates
    engine.subscribe((state) => {
        set({ ...state });
    });

    return {
        engine,
        ...engine.getState(),
        startGame: () => engine.startGame(),
    };
});
