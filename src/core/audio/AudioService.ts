import * as Tone from 'tone';
import flow1Json from '../../assets/audio/flow1.json';

/**
 * AudioService - Manages all game audio effects and background music
 * Uses Web Audio API for sound effects and Tone.js for background music
 */
export class AudioService {
    private audioContext: AudioContext | null = null;
    private backgroundPart: Tone.Part | null = null;
    private backgroundSynth: Tone.PolySynth | null = null;
    private isBackgroundMusicPlaying = false;
    private enabled = true;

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
    async enable(): Promise<void> {
        this.enabled = true;
        if (this.audioContext?.state === 'suspended') {
            this.audioContext.resume();
        }
        // Start Tone.js audio context
        await Tone.start();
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
        gainNode.gain.setValueAtTime(0.45, now);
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
        this.playNote(523.25, now, 0.45, 0.2); // C5
        this.playNote(659.25, now + 0.1, 0.45, 0.2); // E5
        this.playNote(783.99, now + 0.2, 0.6, 0.3); // G5
    }

    /**
     * Play failure sound (sad "wah wah")
     */
    playFailureSound(): void {
        if (!this.enabled || !this.audioContext) return;

        const now = this.audioContext.currentTime;

        // Play 2-note descending "wah wah"
        this.playNote(392.00, now, 0.6, 0.25); // G4
        this.playNote(293.66, now + 0.2, 0.75, 0.35); // D4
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
     * Start playing background music using Tone.js and flow1.json MIDI data
     */
    startBackgroundMusic(): void {
        if (!this.enabled || this.isBackgroundMusicPlaying) return;

        this.isBackgroundMusicPlaying = true;

        // Create a polyphonic synth for the background music
        this.backgroundSynth = new Tone.PolySynth(Tone.Synth, {
            oscillator: { type: 'fatsine' }, // Guitar-like sound
            envelope: {
                attack: 0.02,
                decay: 0.1,
                sustain: 0.3,
                release: 1
            },
            volume: -12 // Lower volume by 12 dB (about 1/4 volume)
        }).toDestination();

        // Parse MIDI data and create events for Tone.Part
        const events: Array<[string, [string, string | number, number?]]> = [];

        // Combine notes from all tracks
        flow1Json.tracks.forEach(track => {
            track.notes.forEach(note => {
                const noteName = Tone.Frequency(note.midi, 'midi').toNote();
                events.push([note.time.toString() + 's', [noteName, note.duration, note.velocity]]);
            });
        });

        // Sort events by time
        events.sort((a, b) => Tone.Time(a[0]).toSeconds() - Tone.Time(b[0]).toSeconds());

        // Find the loop end time (last note time + duration)
        const lastEvent = events[events.length - 1];
        const loopEnd = Tone.Time(lastEvent[0]).toSeconds() + (lastEvent[1][1] as number);

        // Create Tone.Part
        this.backgroundPart = new Tone.Part((time, [note, duration, velocity]) => {
            this.backgroundSynth?.triggerAttackRelease(note as string, duration as string | number, time, velocity as number);
        }, events);

        // Set up transport for looping
        Tone.Transport.loop = true;
        Tone.Transport.loopEnd = loopEnd;
        Tone.Transport.bpm.value = 150; // Approximate BPM from the MIDI

        // Start the part and transport
        this.backgroundPart.start(0);
        Tone.Transport.start();
    }

    /**
     * Stop background music
     */
    stopBackgroundMusic(): void {
        if (this.backgroundPart) {
            this.backgroundPart.dispose();
            this.backgroundPart = null;
        }
        if (this.backgroundSynth) {
            this.backgroundSynth.dispose();
            this.backgroundSynth = null;
        }
        Tone.Transport.stop();
        Tone.Transport.loop = false;
        this.isBackgroundMusicPlaying = false;
    }



    /**
     * Cleanup
     */
    destroy(): void {
        this.stopBackgroundMusic();
        if (this.audioContext) {
            this.audioContext.close();
        }
        Tone.Transport.dispose();
    }
}

// Singleton instance
export const audioService = new AudioService();
