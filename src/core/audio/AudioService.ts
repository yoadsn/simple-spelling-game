/**
 * AudioService - Manages all game audio effects and background music
 * Uses Web Audio API to generate 8-bit style sounds
 */
export class AudioService {
    private audioContext: AudioContext | null = null;
    private backgroundMusicNode: OscillatorNode | null = null;
    private backgroundGainNode: GainNode | null = null;
    private isBackgroundMusicPlaying = false;
    private enabled = true;
    private melodyTimeoutId: number | null = null; // Track timeout to prevent overlapping

    constructor() {
        // Initialize audio context lazily (after user interaction)
        if (typeof window !== 'undefined') {
            try {
                this.audioContext = new (window.AudioContext || (window as typeof window & { webkitAudioContext: typeof AudioContext }).webkitAudioContext)();
            } catch (e) {
                console.warn('Web Audio API not supported', e);
                this.enabled = false;
            }
        }
    }

    /**
     * Enable audio (call after user interaction to avoid autoplay restrictions)
     */
    enable(): void {
        this.enabled = true;
        if (this.audioContext?.state === 'suspended') {
            this.audioContext.resume();
        }
    }

    /**
     * Disable all audio
     */
    disable(): void {
        this.enabled = false;
        this.stopBackgroundMusic();
    }

    /**
     * Getter - ia background audio playing
     */
    get isBackgroundMusicEnabled(): boolean {
        return this.isBackgroundMusicPlaying;
    }

    /**
     * Play a typing click sound
     */
    playTypingClick(): void {
        if (!this.enabled || !this.audioContext) return;

        const now = this.audioContext.currentTime;
        const oscillator = this.audioContext.createOscillator();
        const gainNode = this.audioContext.createGain();

        oscillator.connect(gainNode);
        gainNode.connect(this.audioContext.destination);

        // Short, sharp click sound
        oscillator.type = 'square';
        oscillator.frequency.setValueAtTime(800, now);
        oscillator.frequency.exponentialRampToValueAtTime(400, now + 0.02);

        // Quick envelope
        gainNode.gain.setValueAtTime(0.15, now);
        gainNode.gain.exponentialRampToValueAtTime(0.01, now + 0.05);

        oscillator.start(now);
        oscillator.stop(now + 0.05);
    }

    /**
     * Play success sound (happy chime)
     */
    playSuccessSound(): void {
        if (!this.enabled || !this.audioContext) return;

        const now = this.audioContext.currentTime;

        // Play 3-note ascending melody
        this.playNote(523.25, now, 0.15, 0.2); // C5
        this.playNote(659.25, now + 0.1, 0.15, 0.2); // E5
        this.playNote(783.99, now + 0.2, 0.2, 0.3); // G5
    }

    /**
     * Play failure sound (sad "wah wah")
     */
    playFailureSound(): void {
        if (!this.enabled || !this.audioContext) return;

        const now = this.audioContext.currentTime;

        // Play 2-note descending "wah wah"
        this.playNote(392.00, now, 0.2, 0.25); // G4
        this.playNote(293.66, now + 0.2, 0.25, 0.35); // D4
    }

    /**
     * Helper method to play a single note
     */
    private playNote(frequency: number, startTime: number, volume: number, duration: number): void {
        if (!this.audioContext) return;

        const oscillator = this.audioContext.createOscillator();
        const gainNode = this.audioContext.createGain();

        oscillator.connect(gainNode);
        gainNode.connect(this.audioContext.destination);

        // 8-bit style square wave
        oscillator.type = 'square';
        oscillator.frequency.setValueAtTime(frequency, startTime);

        // Envelope
        gainNode.gain.setValueAtTime(0, startTime);
        gainNode.gain.linearRampToValueAtTime(volume, startTime + 0.01);
        gainNode.gain.linearRampToValueAtTime(volume * 0.7, startTime + duration * 0.5);
        gainNode.gain.exponentialRampToValueAtTime(0.01, startTime + duration);

        oscillator.start(startTime);
        oscillator.stop(startTime + duration);
    }

    /**
     * Start playing background music (low-key 8-bit melody)
     */
    startBackgroundMusic(): void {
        if (!this.enabled || !this.audioContext || this.isBackgroundMusicPlaying) return;

        this.isBackgroundMusicPlaying = true;
        this.playBackgroundMelody();
    }

    /**
     * Stop background music
     */
    stopBackgroundMusic(): void {
        if (this.backgroundMusicNode) {
            this.backgroundMusicNode.stop();
            this.backgroundMusicNode = null;
        }
        if (this.backgroundGainNode) {
            this.backgroundGainNode.disconnect();
            this.backgroundGainNode = null;
        }
        // Clear any pending melody timeout to prevent overlapping
        if (this.melodyTimeoutId !== null) {
            clearTimeout(this.melodyTimeoutId);
            this.melodyTimeoutId = null;
        }
        this.isBackgroundMusicPlaying = false;
    }

    /**
     * Define modular melody parts inspired by Mozart
     * These can be combined in any order to create long, varied sequences
     */
    private getMelodyParts(): Array<Array<{ freq: number; duration: number }>> {
        return [
            // Part 1: Opening phrase (Eine Kleine Nachtmusik style)
            [
                { freq: 392.00, duration: 0.15 }, // G4
                { freq: 0, duration: 0.05 },
                { freq: 293.66, duration: 0.15 }, // D4
                { freq: 0, duration: 0.05 },
                { freq: 392.00, duration: 0.15 }, // G4
                { freq: 0, duration: 0.05 },
                { freq: 293.66, duration: 0.15 }, // D4
                { freq: 0, duration: 0.05 },
                { freq: 392.00, duration: 0.2 },  // G4
                { freq: 293.66, duration: 0.2 },  // D4
                { freq: 392.00, duration: 0.2 },  // G4
                { freq: 493.88, duration: 0.5 },  // B4
            ],

            // Part 2: Ascending scale
            [
                { freq: 261.63, duration: 0.25 }, // C4
                { freq: 293.66, duration: 0.25 }, // D4
                { freq: 329.63, duration: 0.25 }, // E4
                { freq: 349.23, duration: 0.25 }, // F4
                { freq: 392.00, duration: 0.25 }, // G4
                { freq: 440.00, duration: 0.25 }, // A4
                { freq: 493.88, duration: 0.25 }, // B4
                { freq: 523.25, duration: 0.5 },  // C5
            ],

            // Part 3: Playful bounce
            [
                { freq: 523.25, duration: 0.2 },  // C5
                { freq: 392.00, duration: 0.2 },  // G4
                { freq: 523.25, duration: 0.2 },  // C5
                { freq: 392.00, duration: 0.2 },  // G4
                { freq: 493.88, duration: 0.3 },  // B4
                { freq: 440.00, duration: 0.3 },  // A4
                { freq: 392.00, duration: 0.4 },  // G4
            ],

            // Part 4: Descending melody
            [
                { freq: 523.25, duration: 0.25 }, // C5
                { freq: 493.88, duration: 0.25 }, // B4
                { freq: 440.00, duration: 0.25 }, // A4
                { freq: 392.00, duration: 0.25 }, // G4
                { freq: 349.23, duration: 0.25 }, // F4
                { freq: 329.63, duration: 0.25 }, // E4
                { freq: 293.66, duration: 0.25 }, // D4
                { freq: 261.63, duration: 0.5 },  // C4
            ],

            // Part 5: Chord arpeggio pattern
            [
                { freq: 261.63, duration: 0.2 },  // C4
                { freq: 329.63, duration: 0.2 },  // E4
                { freq: 392.00, duration: 0.2 },  // G4
                { freq: 523.25, duration: 0.3 },  // C5
                { freq: 392.00, duration: 0.2 },  // G4
                { freq: 329.63, duration: 0.2 },  // E4
                { freq: 261.63, duration: 0.4 },  // C4
            ],

            // Part 6: Mozart-style trill variation
            [
                { freq: 440.00, duration: 0.15 }, // A4
                { freq: 493.88, duration: 0.15 }, // B4
                { freq: 440.00, duration: 0.15 }, // A4
                { freq: 493.88, duration: 0.15 }, // B4
                { freq: 523.25, duration: 0.4 },  // C5
                { freq: 493.88, duration: 0.2 },  // B4
                { freq: 440.00, duration: 0.4 },  // A4
            ],

            // Part 7: Gentle resolution
            [
                { freq: 392.00, duration: 0.3 },  // G4
                { freq: 349.23, duration: 0.3 },  // F4
                { freq: 329.63, duration: 0.3 },  // E4
                { freq: 293.66, duration: 0.4 },  // D4
                { freq: 261.63, duration: 0.6 },  // C4
                { freq: 0, duration: 0.4 },       // Rest
            ],

            // Part 8: Dance-like rhythm
            [
                { freq: 329.63, duration: 0.2 },  // E4
                { freq: 0, duration: 0.1 },
                { freq: 392.00, duration: 0.2 },  // G4
                { freq: 0, duration: 0.1 },
                { freq: 440.00, duration: 0.2 },  // A4
                { freq: 0, duration: 0.1 },
                { freq: 392.00, duration: 0.3 },  // G4
                { freq: 349.23, duration: 0.3 },  // F4
                { freq: 329.63, duration: 0.4 },  // E4
            ],
        ];
    }

    /**
     * Create a long melody sequence by randomly combining parts
     * Target: 15-20 parts = approx 100-120 seconds of music
     */
    private createMelodySequence(): Array<{ freq: number; duration: number }> {
        const parts = this.getMelodyParts();
        const sequence: Array<{ freq: number; duration: number }> = [];

        // Combine 15-20 random parts for a very long sequence
        const numParts = 15 + Math.floor(Math.random() * 6); // 15-20 parts

        for (let i = 0; i < numParts; i++) {
            const randomIndex = Math.floor(Math.random() * parts.length);
            sequence.push(...parts[randomIndex]);

            // Add a small rest between parts occasionally
            if (Math.random() > 0.5) {
                sequence.push({ freq: 0, duration: 0.3 });
            }
        }

        // Add final rest before loop
        sequence.push({ freq: 0, duration: 0.8 });

        return sequence;
    }

    /**
     * Play background melody using modular parts
     * Ensures only one melody plays at a time (single channel)
     */
    private playBackgroundMelody(): void {
        if (!this.enabled || !this.audioContext || !this.isBackgroundMusicPlaying) return;

        // Clear any existing timeout to prevent overlapping
        if (this.melodyTimeoutId !== null) {
            clearTimeout(this.melodyTimeoutId);
            this.melodyTimeoutId = null;
        }

        const now = this.audioContext.currentTime;
        const melody = this.createMelodySequence();

        let currentTime = now;

        melody.forEach((note) => {
            if (note.freq > 0) { // Skip rests
                this.playBackgroundNote(note.freq, currentTime, note.duration);
            }
            currentTime += note.duration;
        });

        // Schedule next iteration on a single channel
        const totalDuration = melody.reduce((sum, note) => sum + note.duration, 0);
        console.log(`🎵 Playing background melody: ${totalDuration.toFixed(1)}s (${melody.length} notes)`);

        this.melodyTimeoutId = window.setTimeout(() => {
            this.melodyTimeoutId = null;
            if (this.isBackgroundMusicPlaying) {
                this.playBackgroundMelody();
            }
        }, totalDuration * 1000);
    }

    /**
     * Play a single background note
     */
    private playBackgroundNote(frequency: number, startTime: number, duration: number): void {
        if (!this.audioContext) return;

        const oscillator = this.audioContext.createOscillator();
        const gainNode = this.audioContext.createGain();

        oscillator.connect(gainNode);
        gainNode.connect(this.audioContext.destination);

        // Soft square wave for 8-bit feel
        oscillator.type = 'square';
        oscillator.frequency.setValueAtTime(frequency, startTime);

        // Very low volume for background music (50% lower than before)
        const volume = 0.025;
        gainNode.gain.setValueAtTime(0, startTime);
        gainNode.gain.linearRampToValueAtTime(volume, startTime + 0.02);
        gainNode.gain.linearRampToValueAtTime(volume * 0.8, startTime + duration - 0.05);
        gainNode.gain.exponentialRampToValueAtTime(0.01, startTime + duration);

        oscillator.start(startTime);
        oscillator.stop(startTime + duration);
    }

    /**
     * Cleanup
     */
    destroy(): void {
        this.stopBackgroundMusic();
        if (this.audioContext) {
            this.audioContext.close();
        }
    }
}

// Singleton instance
export const audioService = new AudioService();
