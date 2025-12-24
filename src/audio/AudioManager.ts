// Sound effects using Web Audio API with generated tones
class AudioManager {
    private audioContext: AudioContext | null = null;
    private isMuted: boolean = false;
    private isInitialized: boolean = false;

    constructor() {
        this.isMuted = localStorage.getItem('2048-muted') === 'true';
        this.updateMuteUI();
    }

    private init(): void {
        if (this.isInitialized) return;
        try {
            this.audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
            this.isInitialized = true;
        } catch (e) {
            console.warn('Web Audio API not supported');
        }
    }

    private playTone(frequency: number, duration: number, type: OscillatorType = 'sine', volume: number = 0.3): void {
        if (this.isMuted || !this.audioContext) return;

        try {
            const oscillator = this.audioContext.createOscillator();
            const gainNode = this.audioContext.createGain();

            oscillator.connect(gainNode);
            gainNode.connect(this.audioContext.destination);

            oscillator.type = type;
            oscillator.frequency.setValueAtTime(frequency, this.audioContext.currentTime);

            // Envelope for smooth sound
            gainNode.gain.setValueAtTime(0, this.audioContext.currentTime);
            gainNode.gain.linearRampToValueAtTime(volume, this.audioContext.currentTime + 0.01);
            gainNode.gain.exponentialRampToValueAtTime(0.01, this.audioContext.currentTime + duration);

            oscillator.start(this.audioContext.currentTime);
            oscillator.stop(this.audioContext.currentTime + duration);
        } catch (e) {
            // Ignore audio errors
        }
    }

    // Ensure audio context is ready (call on user interaction)
    public unlock(): void {
        this.init();
        if (this.audioContext?.state === 'suspended') {
            this.audioContext.resume();
        }
    }

    // Play when tiles slide
    public playSlide(): void {
        this.playTone(300, 0.08, 'sine', 0.15);
    }

    // Play when tiles merge
    public playMerge(value: number): void {
        // Higher pitch for higher values
        const baseFreq = 400;
        const freq = baseFreq + Math.log2(value) * 50;
        this.playTone(freq, 0.15, 'triangle', 0.25);
        // Add harmonic
        setTimeout(() => this.playTone(freq * 1.5, 0.1, 'sine', 0.1), 30);
    }

    // Play when new tile spawns
    public playSpawn(): void {
        this.playTone(600, 0.05, 'sine', 0.1);
    }

    // Play when reaching 2048
    public playWin(): void {
        const notes = [523, 659, 784, 1047]; // C5, E5, G5, C6
        notes.forEach((freq, i) => {
            setTimeout(() => this.playTone(freq, 0.3, 'triangle', 0.25), i * 100);
        });
    }

    // Play when game is over
    public playGameOver(): void {
        const notes = [400, 350, 300, 250];
        notes.forEach((freq, i) => {
            setTimeout(() => this.playTone(freq, 0.2, 'sawtooth', 0.15), i * 150);
        });
    }

    public toggleMute(): void {
        this.isMuted = !this.isMuted;
        localStorage.setItem('2048-muted', String(this.isMuted));
        this.updateMuteUI();

        // Play a test sound when unmuting
        if (!this.isMuted) {
            this.unlock();
            this.playSpawn();
        }
    }

    public getMuted(): boolean {
        return this.isMuted;
    }

    private updateMuteUI(): void {
        const soundOnIcon = document.getElementById('sound-on-icon');
        const soundOffIcon = document.getElementById('sound-off-icon');
        const soundToggle = document.getElementById('sound-toggle');

        if (soundOnIcon && soundOffIcon) {
            soundOnIcon.style.display = this.isMuted ? 'none' : 'block';
            soundOffIcon.style.display = this.isMuted ? 'block' : 'none';
        }

        if (soundToggle) {
            soundToggle.classList.toggle('muted', this.isMuted);
        }
    }
}

export const audioManager = new AudioManager();
