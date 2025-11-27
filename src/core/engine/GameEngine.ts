import type { GameState, PlaySession, LevelState, RoundState, Word } from '../types';
import { generateLevel } from '../level/LevelDirector';
import { calculateScore } from '../scoring/ScoringEngine';
import type { GameMode } from '../scoring/ScoringEngine';

/**
 * Core Game Engine implementing the state machine and game flow.
 * Uses pure domain services (LevelDirector, ScoringEngine) and operates
 * without any UI or browser APIs.
 */
export class GameEngine {
    private state: GameState;
    private listeners: ((state: GameState) => void)[] = [];
    private playSession?: PlaySession;
    private roundState?: RoundState;
    private wordPack: Word[] = [];

    constructor(wordPack: Word[] = []) {
        this.wordPack = wordPack;
        this.state = {
            status: 'IDLE',
            currentLevel: 1,
            currentScore: 0,
            lives: 5,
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

    public getState(): GameState {
        return this.state;
    }

    /** Start a new game session */
    public startGame() {
        this.state.status = 'LEVEL_INTRO';
        this.notify();
        this.startLevel();
    }

    /** Initialise a level using the LevelDirector */
    private startLevel() {
        const levelIndex = this.state.currentLevel;
        const levelState: LevelState = generateLevel({ levelIndex, wordPack: this.wordPack });
        this.playSession = {
            currentLives: this.state.lives,
            currentLevelIndex: levelIndex,
            sessionScore: 0,
            levelState,
        };
        this.state.status = 'ROUND_ACTIVE';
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
        this.roundState = {
            status: 'INPUT',
            currentWord,
        };
        // UI would now present the word; we keep state as ROUND_ACTIVE
        this.state.status = 'ROUND_ACTIVE';
        this.notify();
    }

    /** Submit a word typed by the user */
    public submitWord(input: string, mode: GameMode = 'EASY') {
        if (!this.roundState || this.roundState.status !== 'INPUT') return;
        const correct = input.trim().toLowerCase() === this.roundState.currentWord?.text.toLowerCase();
        const mistakes = correct ? 0 : 1; // simple single‑mistake model
        const remainingPool = this.playSession?.levelState?.pointsPool ?? 0;
        const score = calculateScore({
            remainingPool,
            wordLength: this.roundState.currentWord?.text.length ?? 0,
            mistakes,
            mode,
        });
        // Update pools and session score
        if (this.playSession?.levelState) {
            this.playSession.levelState.pointsPool -= score.pointsEarned;
        }
        if (this.playSession) {
            this.playSession.sessionScore += score.pointsEarned;
        }
        this.state.currentScore = this.playSession?.sessionScore ?? 0;
        // Feedback handling
        this.roundState.feedback = correct ? 'CORRECT' : 'INCORRECT';
        this.roundState.status = 'FEEDBACK';
        this.state.status = 'ROUND_FEEDBACK';
        this.notify();
        // Advance after brief feedback (simulated instantly here)
        this.advanceRound();
    }

    /** Move to next word or finish level */
    private advanceRound() {
        if (!this.playSession?.levelState) return;
        this.playSession.levelState.currentWordIndex++;
        // If lives were lost (simple rule: incorrect loses a life)
        if (this.roundState?.feedback === 'INCORRECT') {
            this.playSession.currentLives--;
            this.state.lives = this.playSession.currentLives;
        }
        // Check for game over
        if (this.playSession.currentLives <= 0) {
            this.state.status = 'GAME_OVER';
            this.notify();
            return;
        }
        // Continue with next word or finish level
        const { targetWords, currentWordIndex } = this.playSession.levelState;
        if (currentWordIndex < targetWords.length) {
            this.startRound();
        } else {
            this.finishLevel();
        }
    }

    /** Conclude the current level and move to next or end game */
    private finishLevel() {
        // Update overall score (already accumulated in sessionScore)
        this.state.currentScore = this.playSession?.sessionScore ?? this.state.currentScore;
        // Simple progression rule: advance level until 10, then game over
        if (this.state.currentLevel >= 10) {
            this.state.status = 'GAME_OVER';
            this.notify();
            return;
        }
        this.state.currentLevel++;
        this.state.status = 'LEVEL_SUMMARY';
        this.notify();
        // Immediately start next level for demo purposes
        this.startLevel();
    }
}
