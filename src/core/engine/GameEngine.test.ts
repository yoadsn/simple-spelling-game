import { describe, it, expect, beforeEach, vi, afterEach } from 'vitest';
import { GameEngine } from './GameEngine';
import { ROUND_FEEDBACK_DELAY } from './gameConfig';

const mockWordPack = [
    { id: '1', text: 'שלום', difficulty: 1 },
    { id: '2', text: 'בוקר', difficulty: 1 },
    { id: '3', text: 'לילה', difficulty: 1 },
];

describe('GameEngine core flow', () => {
    let engine: GameEngine;

    beforeEach(() => {
        engine = new GameEngine(mockWordPack);
        vi.useFakeTimers();
    });

    afterEach(() => {
        vi.useRealTimers();
    });

    it('starts in IDLE and transitions to LEVEL_INTRO then ROUND_ACTIVE', async () => {
        expect(engine.getState().status).toBe('IDLE');
        await engine.startGame();
        expect(engine.getState().status).toBe('ROUND_ACTIVE');
        expect(engine.getState().roundState?.status).toBe('PRESENTING');
    });

    it('processes a correct word and updates score', async () => {
        await engine.startGame();
        engine.startInput();

        const currentWord = engine.getState().roundState?.currentWord;
        expect(currentWord).toBeDefined();

        engine.submitWord(currentWord!.text);

        // Should be in feedback state initially
        expect(engine.getState().roundState?.status).toBe('FEEDBACK');

        // Advance time to trigger next round
        vi.advanceTimersByTime(ROUND_FEEDBACK_DELAY);

        // Score should have increased
        expect(engine.getState().currentScore).toBeGreaterThan(0);
    });

    it('handles an incorrect word and DOES NOT reduce lives immediately', async () => {
        await engine.startGame();
        engine.startInput();

        const initialLives = engine.getState().lives;
        const wrongInput = 'xyz';

        engine.submitWord(wrongInput);

        // Should be in feedback state
        expect(engine.getState().roundState?.status).toBe('FEEDBACK');
        expect(engine.getState().roundState?.feedback).toBe('INCORRECT');

        vi.advanceTimersByTime(ROUND_FEEDBACK_DELAY);

        // Lives should NOT change on single mistake
        expect(engine.getState().lives).toBe(initialLives);
    });

    it('fails level if threshold not met and reduces lives', async () => {
        // Create engine with 1 word per level for easy testing
        const tinyPack = [{ id: '1', text: 'a', difficulty: 1 }];
        engine = new GameEngine(tinyPack);

        await engine.startGame();

        // Submit 5 wrong answers (ROUNDS_PER_LEVEL = 5)
        for (let i = 0; i < 5; i++) {
            engine.startInput();
            engine.submitWord('wrong');
            vi.advanceTimersByTime(ROUND_FEEDBACK_DELAY);
        }

        // Should be in LEVEL_SUMMARY
        expect(engine.getState().status).toBe('LEVEL_SUMMARY');
        expect(engine.getState().lastLevelResult).toBe('FAILED');

        // Lives should have been reduced
        expect(engine.getState().lives).toBe(4);

        // Trigger next level (retry)
        await engine.nextLevel();
        expect(engine.getState().status).toBe('ROUND_ACTIVE');
    });

    it('passes level if threshold met', async () => {
        const tinyPack = [{ id: '1', text: 'a', difficulty: 1 }];
        engine = new GameEngine(tinyPack);

        await engine.startGame();

        // Submit 5 correct answers (ROUNDS_PER_LEVEL = 5)
        for (let i = 0; i < 5; i++) {
            engine.startInput();
            engine.submitWord('a');
            vi.advanceTimersByTime(ROUND_FEEDBACK_DELAY);
        }

        expect(engine.getState().status).toBe('LEVEL_SUMMARY');
        expect(engine.getState().lastLevelResult).toBe('PASSED');
    });
});
