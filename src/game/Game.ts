import { Direction } from '../input/InputHandler';
import { audioManager } from '../audio/AudioManager';
import { saveGameState, loadGameState, saveBestScore, getBestScore } from '../storage/storage';

export interface Tile {
    value: number;
    row: number;
    col: number;
    id: number;
    isNew: boolean;
    isMerged: boolean;
    previousPosition?: { row: number; col: number };
    mergedFrom?: Tile[];
}

export interface MoveResult {
    moved: boolean;
    scoreGained: number;
    mergedTiles: Tile[];
}

export class Game {
    private grid: (Tile | null)[][];
    private score: number = 0;
    private bestScore: number = 0;
    private won: boolean = false;
    private over: boolean = false;
    private keepPlaying: boolean = false;
    private tileId: number = 0;

    private onUpdate: () => void;
    private onScoreChange: (score: number, best: number, gained: number) => void;
    private onGameOver: () => void;
    private onWin: () => void;

    constructor(
        onUpdate: () => void,
        onScoreChange: (score: number, best: number, gained: number) => void,
        onGameOver: () => void,
        onWin: () => void
    ) {
        this.grid = this.createEmptyGrid();
        this.onUpdate = onUpdate;
        this.onScoreChange = onScoreChange;
        this.onGameOver = onGameOver;
        this.onWin = onWin;
        this.bestScore = getBestScore();
    }

    private createEmptyGrid(): (Tile | null)[][] {
        return Array(4).fill(null).map(() => Array(4).fill(null));
    }

    public init(): void {
        const savedState = loadGameState();

        if (savedState && !savedState.over) {
            // Restore game
            this.score = savedState.score;
            this.bestScore = savedState.bestScore;
            this.won = savedState.won;
            this.over = savedState.over;
            this.keepPlaying = savedState.keepPlaying;

            // Restore tiles from grid values
            this.grid = this.createEmptyGrid();
            for (let row = 0; row < 4; row++) {
                for (let col = 0; col < 4; col++) {
                    const value = savedState.grid[row][col];
                    if (value > 0) {
                        this.grid[row][col] = {
                            value,
                            row,
                            col,
                            id: ++this.tileId,
                            isNew: false,
                            isMerged: false,
                        };
                    }
                }
            }
        } else {
            // New game
            this.newGame();
        }

        this.onScoreChange(this.score, this.bestScore, 0);
        this.onUpdate();
    }

    public newGame(): void {
        this.grid = this.createEmptyGrid();
        this.score = 0;
        this.won = false;
        this.over = false;
        this.keepPlaying = false;
        this.tileId = 0;

        // Spawn two initial tiles
        this.spawnTile();
        this.spawnTile();

        this.onScoreChange(this.score, this.bestScore, 0);
        this.saveState();
        this.onUpdate();
    }

    public continueGame(): void {
        this.keepPlaying = true;
        this.saveState();
    }

    private spawnTile(): void {
        const emptyCells: { row: number; col: number }[] = [];

        for (let row = 0; row < 4; row++) {
            for (let col = 0; col < 4; col++) {
                if (!this.grid[row][col]) {
                    emptyCells.push({ row, col });
                }
            }
        }

        if (emptyCells.length === 0) return;

        const { row, col } = emptyCells[Math.floor(Math.random() * emptyCells.length)];
        const value = Math.random() < 0.9 ? 2 : 4;

        this.grid[row][col] = {
            value,
            row,
            col,
            id: ++this.tileId,
            isNew: true,
            isMerged: false,
        };

        audioManager.playSpawn();
    }

    public move(direction: Direction): void {
        if (this.over && !this.keepPlaying) return;

        // Unlock audio on first move
        audioManager.unlock();

        // Clear animation states
        this.clearAnimationStates();

        const result = this.performMove(direction);

        if (result.moved) {
            audioManager.playSlide();

            // Play merge sounds
            result.mergedTiles.forEach(tile => {
                audioManager.playMerge(tile.value);
            });

            // Update score
            if (result.scoreGained > 0) {
                this.score += result.scoreGained;
                if (this.score > this.bestScore) {
                    this.bestScore = this.score;
                    saveBestScore(this.bestScore);
                }
                this.onScoreChange(this.score, this.bestScore, result.scoreGained);
            }

            // Spawn new tile
            this.spawnTile();

            // Check win condition
            if (!this.won && this.hasWon()) {
                this.won = true;
                audioManager.playWin();
                this.onWin();
            }

            // Check game over
            if (this.isGameOver()) {
                this.over = true;
                audioManager.playGameOver();
                this.onGameOver();
            }

            this.saveState();
            this.onUpdate();
        }
    }

    private clearAnimationStates(): void {
        for (let row = 0; row < 4; row++) {
            for (let col = 0; col < 4; col++) {
                const tile = this.grid[row][col];
                if (tile) {
                    tile.isNew = false;
                    tile.isMerged = false;
                    tile.previousPosition = undefined;
                    tile.mergedFrom = undefined;
                }
            }
        }
    }

    private performMove(direction: Direction): MoveResult {
        let moved = false;
        let scoreGained = 0;
        const mergedTiles: Tile[] = [];

        // Get traversal order based on direction
        const vectors = this.getVector(direction);
        const traversals = this.buildTraversals(vectors);

        // Store previous positions
        for (const row of traversals.rows) {
            for (const col of traversals.cols) {
                const tile = this.grid[row][col];
                if (tile) {
                    tile.previousPosition = { row: tile.row, col: tile.col };
                }
            }
        }

        // Track merged positions to prevent double merging
        const mergedPositions = new Set<string>();

        // Process tiles in traversal order
        for (const row of traversals.rows) {
            for (const col of traversals.cols) {
                const tile = this.grid[row][col];
                if (!tile) continue;

                const { farthest, next } = this.findFarthestPosition(row, col, vectors);

                // Check if we can merge with the next tile
                const nextTile = next ? this.grid[next.row]?.[next.col] : null;
                const mergeKey = next ? `${next.row},${next.col}` : '';

                if (nextTile &&
                    nextTile.value === tile.value &&
                    !mergedPositions.has(mergeKey)) {
                    // Merge tiles
                    const mergedValue = tile.value * 2;

                    const mergedTile: Tile = {
                        value: mergedValue,
                        row: next!.row,
                        col: next!.col,
                        id: ++this.tileId,
                        isNew: false,
                        isMerged: true,
                        previousPosition: tile.previousPosition,
                        mergedFrom: [tile, nextTile],
                    };

                    // Update grid
                    this.grid[row][col] = null;
                    this.grid[next!.row][next!.col] = mergedTile;

                    // Track merge
                    mergedPositions.add(mergeKey);
                    scoreGained += mergedValue;
                    mergedTiles.push(mergedTile);
                    moved = true;
                } else if (farthest.row !== row || farthest.col !== col) {
                    // Move tile to farthest position
                    this.grid[row][col] = null;
                    this.grid[farthest.row][farthest.col] = tile;
                    tile.row = farthest.row;
                    tile.col = farthest.col;
                    moved = true;
                }
            }
        }

        return { moved, scoreGained, mergedTiles };
    }

    private getVector(direction: Direction): { row: number; col: number } {
        const vectors: Record<Direction, { row: number; col: number }> = {
            up: { row: -1, col: 0 },
            down: { row: 1, col: 0 },
            left: { row: 0, col: -1 },
            right: { row: 0, col: 1 },
        };
        return vectors[direction];
    }

    private buildTraversals(vector: { row: number; col: number }): { rows: number[]; cols: number[] } {
        const rows = [0, 1, 2, 3];
        const cols = [0, 1, 2, 3];

        // Process from the direction tiles are moving towards
        if (vector.row === 1) rows.reverse();
        if (vector.col === 1) cols.reverse();

        return { rows, cols };
    }

    private findFarthestPosition(
        row: number,
        col: number,
        vector: { row: number; col: number }
    ): {
        farthest: { row: number; col: number };
        next: { row: number; col: number } | null
    } {
        let currentRow = row;
        let currentCol = col;

        do {
            currentRow += vector.row;
            currentCol += vector.col;
        } while (
            this.isWithinBounds(currentRow, currentCol) &&
            !this.grid[currentRow][currentCol]
        );

        // Step back to last valid position
        const farthest = {
            row: currentRow - vector.row,
            col: currentCol - vector.col,
        };

        // Get the cell we bumped into
        const next = this.isWithinBounds(currentRow, currentCol)
            ? { row: currentRow, col: currentCol }
            : null;

        return { farthest, next };
    }

    private isWithinBounds(row: number, col: number): boolean {
        return row >= 0 && row < 4 && col >= 0 && col < 4;
    }

    private hasWon(): boolean {
        for (let row = 0; row < 4; row++) {
            for (let col = 0; col < 4; col++) {
                if (this.grid[row][col]?.value === 2048) {
                    return true;
                }
            }
        }
        return false;
    }

    private isGameOver(): boolean {
        // Check for empty cells
        for (let row = 0; row < 4; row++) {
            for (let col = 0; col < 4; col++) {
                if (!this.grid[row][col]) return false;
            }
        }

        // Check for possible merges
        for (let row = 0; row < 4; row++) {
            for (let col = 0; col < 4; col++) {
                const tile = this.grid[row][col];
                if (!tile) continue;

                // Check right neighbor
                if (col < 3 && this.grid[row][col + 1]?.value === tile.value) {
                    return false;
                }
                // Check bottom neighbor
                if (row < 3 && this.grid[row + 1][col]?.value === tile.value) {
                    return false;
                }
            }
        }

        return true;
    }

    private saveState(): void {
        const gridValues: number[][] = [];
        for (let row = 0; row < 4; row++) {
            gridValues[row] = [];
            for (let col = 0; col < 4; col++) {
                gridValues[row][col] = this.grid[row][col]?.value || 0;
            }
        }

        saveGameState({
            grid: gridValues,
            score: this.score,
            bestScore: this.bestScore,
            won: this.won,
            over: this.over,
            keepPlaying: this.keepPlaying,
        });
    }

    public getTiles(): Tile[] {
        const tiles: Tile[] = [];
        for (let row = 0; row < 4; row++) {
            for (let col = 0; col < 4; col++) {
                const tile = this.grid[row][col];
                if (tile) tiles.push(tile);
            }
        }
        return tiles;
    }

    public getScore(): number {
        return this.score;
    }

    public isOver(): boolean {
        return this.over;
    }

    public hasPlayerWon(): boolean {
        return this.won;
    }
}
