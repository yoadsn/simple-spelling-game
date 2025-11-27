// src/core/engine/GameEngine.test.ts
import { describe, it, expect, beforeEach } from 'vitest';
import { GameEngine } from './GameEngine';
import { Word } from '../types';

// Simple word pack for testing
const testWordPack: Word[] = [
    { id: 'w1', text: 'cat' },
    { id: 'w2', text: 'dog' },
    { id: 'w3', text: 'bird' },
    { id: 'w4', text: 'fish' },
    { id: 'w5', text: 'lion' },
];

describe('GameEngine core flow', () => {
    let engine: GameEngine;

    beforeEach(() => {
        engine = new GameEngine(testWordPack);
    });

    it('starts in IDLE and transitions to LEVEL_INTRO then ROUND_ACTIVE', () => {
        expect(engine.getState().status).toBe('IDLE');
        engine.startGame();
        expect(engine.getState().status).toBe('ROUND_ACTIVE');
        // Level should be 1 initially
        expect(engine.getState().currentLevel).toBe(1);
    });

    it('processes a correct word and updates score', () => {
        engine.startGame();
        const firstWord = testWordPack[0];
        engine.submitWord(firstWord.text, 'EASY');
        // After submission, state should be ROUND_FEEDBACK then back to ROUND_ACTIVE for next word
        expect(engine.getState().status).toBe('ROUND_ACTIVE');
        // Score should have increased (base = length*10 * 1.5 multiplier for EASY)
        const expectedPoints = Math.floor(firstWord.text.length * 10 * 1.5);
        expect(engine.getState().currentScore).toBe(expectedPoints);
    });

    it('handles an incorrect word and reduces lives', () => {
        engine.startGame();
        const wrongInput = 'wrong';
        const initialLives = engine.getState().lives;
        engine.submitWord(wrongInput, 'EASY');
        expect(engine.getState().lives).toBe(initialLives - 1);
    });

    it('advances levels and ends game after max level', () => {
        engine.startGame();
        // Simulate completing words for 10 levels (using same word pack repeatedly)
        for (let lvl = 1; lvl <= 10; lvl++) {
            // Complete all words in the level
            for (let i = 0; i < 5; i++) {
                const word = testWordPack[i];
                engine.submitWord(word.text, 'EASY');
            }
        }
        expect(engine.getState().status).toBe('GAME_OVER');
    });
});
