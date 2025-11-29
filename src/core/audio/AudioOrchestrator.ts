import type { GameState, RoundState } from '../types';
import { audioService } from './AudioService';

/**
 * AudioOrchestrator - Listens to GameEngine events and orchestrates audio playback
 * This follows the hexagonal architecture by keeping audio logic separate from the UI
 * and having it react to domain events from the game engine.
 */
export class AudioOrchestrator {
    private previousStatus: GameState['status'] | null = null;
    private previousRoundStatus: RoundState['status'] | null = null;
    private isInitialized = false;

    /**
     * Initialize audio on first user interaction
     * Call this from a user interaction handler (click, keydown, etc.)
     */
    async initialize(): Promise<void> {
        if (!this.isInitialized) {
            console.log('🎵 Initializing audio orchestrator...');
            await audioService.enable();
            this.isInitialized = true;
            console.log('🎵 Audio orchestrator initialized successfully');
        } else {
            console.log('🎵 Audio orchestrator already initialized');
        }
    }

    /**
     * Handle game state changes
     * This is the main event handler that gets called whenever the game state updates
     */
    handleGameStateChange(newState: GameState): void {
        console.log('🎵 Audio orchestrator received state change:', newState.status, 'initialized:', this.isInitialized);

        if (!this.isInitialized) {
            // Don't play any audio until user has interacted
            console.log('🎵 Audio not initialized yet, skipping');
            return;
        }

        const currentStatus = newState.status;
        const currentRoundStatus = newState.roundState?.status;
        const currentFeedback = newState.roundState?.feedback;

        // Background music management based on game status
        this.handleBackgroundMusic(currentStatus);

        // Round feedback sounds
        this.handleFeedbackSounds(currentRoundStatus, currentFeedback);

        // Update previous state for next comparison
        this.previousStatus = currentStatus;
        this.previousRoundStatus = currentRoundStatus || null;
    }

    /**
     * Manage background music based on game status
     */
    private handleBackgroundMusic(currentStatus: GameState['status']): void {
        // Start music when entering ROUND_ACTIVE (from any previous state)
        if (currentStatus === 'ROUND_ACTIVE' && !audioService.isBackgroundMusicEnabled) {
            console.log('🎵 Starting background music (entering ROUND_ACTIVE)');
            // Stop any existing music first to prevent parallel playback
            audioService.stopBackgroundMusic();
            audioService.startBackgroundMusic();
        }
        // Stop music when entering IDLE
        else if (currentStatus === 'IDLE' && this.previousStatus !== 'IDLE') {
            console.log('🎵 Stopping background music (entering IDLE)');
            audioService.stopBackgroundMusic();
        }
    }

    /**
     * Play feedback sounds when round completes
     */
    private handleFeedbackSounds(
        currentRoundStatus: RoundState['status'] | undefined,
        currentFeedback: RoundState['feedback'] | undefined
    ): void {
        // Only play feedback sounds when transitioning TO feedback status
        if (
            currentRoundStatus === 'FEEDBACK' &&
            this.previousRoundStatus !== 'FEEDBACK' &&
            currentFeedback
        ) {
            if (currentFeedback === 'CORRECT') {
                console.log('🎵 Playing success sound');
                audioService.playSuccessSound();
            } else if (currentFeedback === 'INCORRECT') {
                console.log('🎵 Playing failure sound');
                audioService.playFailureSound();
            }
        }
    }

    /**
     * Play typing click sound
     * This is called directly from UI components when user types
     */
    playTypingClick(): void {
        if (this.isInitialized) {
            audioService.playTypingClick();
        }
    }

    /**
     * Cleanup
     */
    destroy(): void {
        audioService.destroy();
        this.isInitialized = false;
    }
}

// Singleton instance
export const audioOrchestrator = new AudioOrchestrator();
