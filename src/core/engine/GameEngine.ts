import type { GameState, PlaySession, LevelState, Word } from '../types';
import { generateLevel } from '../level/LevelDirector';
import { calculateScore } from '../scoring/ScoringEngine';

import { MAX_LIVES, PASS_THRESHOLD, MAX_LEVELS, ROUND_FEEDBACK_DELAY, WORD_DISPLAY_SECONDS, ROUNDS_PER_LEVEL } from './gameConfig';

/**
 * Core Game Engine implementing the state machine and game flow.
 * Uses pure domain services (LevelDirector, ScoringEngine) and operates
 * without any UI or browser APIs.
 */
export class GameEngine {
    private state: GameState;
    private listeners: ((state: GameState) => void)[] = [];
    private playSession?: PlaySession;
    // private roundState?: RoundState; // Removed, now part of state
    private wordPack: Word[] = [];
    private presentationTimer?: ReturnType<typeof setTimeout>;

    constructor(wordPack: Word[] = []) {
        this.wordPack = wordPack;
        this.state = {
            status: 'IDLE',
            currentLevel: 1,
            currentScore: 0,
            lives: MAX_LIVES,
            isHardMode: false,
        };
    }

    /** Subscribe UI or other observers to state changes */
    public subscribe(listener: (state: GameState) => void) {
        this.listeners.push(listener);
        return () => {
            this.listeners = this.listeners.filter(l => l !== listener);
        };
    }

    private notify() {
        this.listeners.forEach(l => l(this.state));
    }

    public forceNotify() {
        this.notify();
    }

    public getState(): GameState {
        return this.state;
    }

    /**
     * Determines if the current round should be in hard mode.
     * Hard mode applies to the last n/2 rounds (rounded down) of each level.
     * For example: with 5 rounds, hard mode applies to rounds 4-5 (last 2).
     */
    private isCurrentRoundHardMode(): boolean {
        if (!this.playSession?.levelState) return false;
        const currentRoundIndex = this.playSession.levelState.currentWordIndex;
        const totalRounds = ROUNDS_PER_LEVEL;
        const hardModeRoundCount = Math.floor(totalRounds / 2);
        const hardModeStartRound = totalRounds - hardModeRoundCount;
        return currentRoundIndex >= hardModeStartRound;
    }

    /** Start a new game session */
    public async startGame() {
        this.state.currentLevel = 1;
        this.state.lives = MAX_LIVES;
        this.state.isHardMode = false; // Will be set when rounds start

        // Load total score from database as the starting score
        try {
            const { GameStateService } = await import('../../adapters/storage/GameStateService');
            const totalScore = await GameStateService.getTotalScore();
            this.state.currentScore = totalScore;
        } catch (error) {
            console.warn('Failed to load total score:', error);
            this.state.currentScore = 0;
        }

        this.state.status = 'LEVEL_INTRO';
        this.notify();
        await this.startLevel();
    }

    /** Start or restart a level */
    private async startLevel() {
        const levelState: LevelState = generateLevel({
            levelIndex: this.state.currentLevel,
            wordPack: this.wordPack,
        });

        // Load the actual remaining pool from database
        try {
            const { GameStateService } = await import('../../adapters/storage/GameStateService');
            const poolFromDb = await GameStateService.getLevelPool(this.state.currentLevel);
            levelState.pointsPool = poolFromDb;
        } catch (error) {
            console.warn('Failed to load level pool from database:', error);
            // Fallback to generated pool (full)
        }

        // Initialize empty history
        levelState.roundHistory = [];

        this.playSession = {
            currentLives: this.state.lives,
            currentLevelIndex: this.state.currentLevel, // Use currentLevel from state
            sessionScore: this.state.currentScore, // Carry over score
            levelState,
        };
        this.state.roundHistory = [];
        this.state.levelPool = levelState.pointsPool; // Set initial pool
        this.state.status = 'ROUND_ACTIVE';
        // Hard mode will be determined per-round
        this.notify();
        this.startRound();
    }

    /** Begin a round for the current word */
    private startRound() {
        if (!this.playSession?.levelState) return;
        const { targetWords, currentWordIndex } = this.playSession.levelState;
        const currentWord = targetWords[currentWordIndex];
        if (!currentWord) {
            this.finishLevel();
            return;
        }
        // Update hard mode based on current round
        this.state.isHardMode = this.isCurrentRoundHardMode();
        this.state.roundState = {
            status: 'PRESENTING', // Start with presentation
            currentWord,
        };
        this.state.status = 'ROUND_ACTIVE';
        this.notify();

        // Handle Hard Mode Timer
        if (this.state.isHardMode) {
            if (this.presentationTimer) clearTimeout(this.presentationTimer);
            this.presentationTimer = setTimeout(() => {
                this.startInput();
            }, WORD_DISPLAY_SECONDS * 1000);
        }
    }

    /** Transition from PRESENTING to INPUT */
    public startInput() {
        if (!this.state.roundState || this.state.roundState.status !== 'PRESENTING') return;

        // Clear timer if manually triggered
        if (this.presentationTimer) {
            clearTimeout(this.presentationTimer);
            this.presentationTimer = undefined;
        }

        this.state.roundState.status = 'INPUT';
        this.notify();
    }

    /** Handle partial input for Sudden Death in Hard Mode */
    public handleInput(input: string) {
        if (!this.state.isHardMode) return; // Only for Hard Mode
        if (!this.state.roundState || this.state.roundState.status !== 'INPUT') return;

        const targetWord = this.state.roundState.currentWord?.text.toLowerCase() ?? '';
        const userInput = input.trim().toLowerCase();

        // Check for mismatch
        for (let i = 0; i < userInput.length; i++) {
            if (userInput[i] !== targetWord[i]) {
                // Mismatch detected - Sudden Death!
                this.submitWord(userInput);
                return;
            }
        }

        // If full match, submit
        if (userInput.length === targetWord.length) {
            this.submitWord(userInput);
        }
    }

    /** Submit a word typed by the user */
    public submitWord(input: string) {
        if (!this.state.roundState || this.state.roundState.status !== 'INPUT') return;

        // Force mode based on state if not explicitly provided (though caller should know)
        // Actually, let's trust the state over the argument if we want to enforce it
        const actualMode = this.state.isHardMode ? 'HARD' : 'EASY';

        const targetWord = this.state.roundState.currentWord?.text.toLowerCase() ?? '';
        const userInput = input.trim().toLowerCase();
        const correct = userInput === targetWord;

        // Count actual character mistakes and correct letters for Hard Mode
        let mistakes = 0;
        let lettersTypedCorrectly = 0;
        let mismatchFound = false;

        for (let i = 0; i < targetWord.length; i++) {
            if (userInput[i] !== targetWord[i]) {
                mistakes++;
                if (!mismatchFound) {
                    mismatchFound = true;
                    // In Hard Mode, this is where we stop counting correct letters
                    // lettersTypedCorrectly is already set to i (number of chars before this one)
                }
            } else if (!mismatchFound) {
                lettersTypedCorrectly++;
            }
        }

        const remainingPool = this.playSession?.levelState?.pointsPool ?? 0;
        const score = calculateScore({
            remainingPool,
            wordLength: targetWord.length,
            mistakes,
            lettersTypedCorrectly,
            mode: actualMode,
        });

        // Update session score first
        if (this.playSession) {
            this.playSession.sessionScore += score.pointsEarned;
        }
        this.state.currentScore = this.playSession?.sessionScore ?? 0;

        // Update pools and session score
        if (this.playSession?.levelState) {
            this.playSession.levelState.pointsPool -= score.pointsEarned;
            this.state.levelPool = this.playSession.levelState.pointsPool;
            // Track history
            this.playSession.levelState.roundHistory.push(correct ? 'CORRECT' : 'INCORRECT');
            this.state.roundHistory = [...this.playSession.levelState.roundHistory];

            // Persist pool changes to database
            const currentLevel = this.state.currentLevel;
            const newPool = this.playSession.levelState.pointsPool;
            const newTotalScore = this.state.currentScore; // Use the updated currentScore

            import('../../adapters/storage/GameStateService').then(({ GameStateService }) => {
                GameStateService.updateGameProgress(currentLevel, newPool, newTotalScore)
                    .catch(() => { }); // Suppress error logging
            });
        }

        // Feedback handling
        this.state.roundState.feedback = correct ? 'CORRECT' : 'INCORRECT';
        this.state.roundState.status = 'FEEDBACK';
        this.state.status = 'ROUND_FEEDBACK';
        this.notify();

        // Advance after brief feedback
        setTimeout(() => {
            this.advanceRound();
        }, ROUND_FEEDBACK_DELAY);
    }

    /** Move to next word or finish level */
    private advanceRound() {
        if (!this.playSession?.levelState) return;
        this.playSession.levelState.currentWordIndex++;

        // Note: Lives are NOT lost here anymore. Only at level end.

        const { targetWords, currentWordIndex } = this.playSession.levelState;
        if (currentWordIndex < targetWords.length) {
            this.startRound();
        } else {
            this.finishLevel();
        }
    }

    /** Conclude the current level and move to next or end game */
    private finishLevel() {
        if (!this.playSession?.levelState) return;

        const history = this.playSession.levelState.roundHistory;
        const correctCount = history.filter(h => h === 'CORRECT').length;
        const totalWords = history.length;
        const passThreshold = PASS_THRESHOLD; // From config

        const passed = (correctCount / totalWords) >= passThreshold;

        if (passed) {
            // Level Passed
            this.state.currentScore = this.playSession.sessionScore;

            if (this.state.currentLevel >= MAX_LEVELS) {
                this.state.status = 'GAME_OVER';
                this.notify();
                return;
            }

            this.state.currentLevel++;
            this.state.lastLevelResult = 'PASSED';
            this.state.status = 'LEVEL_SUMMARY';
            this.notify();
            // User must trigger next level manually
        } else {
            // Level Failed
            this.playSession.currentLives--;
            this.state.lives = this.playSession.currentLives;

            if (this.state.lives <= 0) {
                this.state.status = 'GAME_OVER';
                this.notify();
                return;
            }

            // Retry same level
            // Reset score for this level attempt? 
            // Spec says "retry the level at the cost of 1 Life". 
            // Usually implies score for that level is lost/reset.
            // We'll reset sessionScore to what it was before this level started.
            // But we don't track "score before level" explicitly in state.
            // For now, let's just restart the level logic.

            this.state.lastLevelResult = 'FAILED';
            this.state.status = 'LEVEL_SUMMARY'; // Or a "LEVEL_FAILED" state? Using Summary for now.
            this.notify();
            // User must trigger retry manually
        }
    }

    /** Start the next level (or retry current) */
    public async nextLevel() {
        await this.startLevel();
    }

    /** Abort the current game and return to main menu */
    public abortGame() {
        this.playSession = undefined;
        this.state.status = 'IDLE';
        this.state.roundState = undefined;
        this.state.roundHistory = [];
        this.state.lastLevelResult = undefined;
        this.state.levelPool = undefined;
        this.notify();
    }

    /** Set the game status */
    public setStatus(status: GameState['status']) {
        this.state.status = status;
        this.notify();
    }
}
