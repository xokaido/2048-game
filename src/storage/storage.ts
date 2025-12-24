export interface GameState {
    grid: number[][];
    score: number;
    bestScore: number;
    won: boolean;
    over: boolean;
    keepPlaying: boolean;
}

const STORAGE_KEY = '2048-game-state';
const BEST_SCORE_KEY = '2048-best-score';

export function saveGameState(state: GameState): void {
    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify({
            grid: state.grid,
            score: state.score,
            won: state.won,
            over: state.over,
            keepPlaying: state.keepPlaying,
        }));
        localStorage.setItem(BEST_SCORE_KEY, String(state.bestScore));
    } catch (e) {
        console.warn('Failed to save game state');
    }
}

export function loadGameState(): GameState | null {
    try {
        const saved = localStorage.getItem(STORAGE_KEY);
        const bestScore = parseInt(localStorage.getItem(BEST_SCORE_KEY) || '0', 10);

        if (saved) {
            const parsed = JSON.parse(saved);
            return {
                grid: parsed.grid,
                score: parsed.score,
                bestScore,
                won: parsed.won || false,
                over: parsed.over || false,
                keepPlaying: parsed.keepPlaying || false,
            };
        }

        return {
            grid: createEmptyGrid(),
            score: 0,
            bestScore,
            won: false,
            over: false,
            keepPlaying: false,
        };
    } catch (e) {
        return null;
    }
}

export function clearGameState(): void {
    try {
        localStorage.removeItem(STORAGE_KEY);
    } catch (e) {
        // Ignore
    }
}

export function getBestScore(): number {
    try {
        return parseInt(localStorage.getItem(BEST_SCORE_KEY) || '0', 10);
    } catch (e) {
        return 0;
    }
}

export function saveBestScore(score: number): void {
    try {
        const current = getBestScore();
        if (score > current) {
            localStorage.setItem(BEST_SCORE_KEY, String(score));
        }
    } catch (e) {
        // Ignore
    }
}

function createEmptyGrid(): number[][] {
    return Array(4).fill(null).map(() => Array(4).fill(0));
}
