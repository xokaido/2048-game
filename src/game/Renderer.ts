import { Tile } from './Game';

export class Renderer {
    private container: HTMLElement;
    private scoreElement: HTMLElement;
    private bestScoreElement: HTMLElement;
    private gameOverOverlay: HTMLElement;
    private winOverlay: HTMLElement;
    private finalScoreElement: HTMLElement;
    private winScoreElement: HTMLElement;
    private popupContainer: HTMLElement;

    private cellSize: number = 0;
    private gridGap: number = 0;

    constructor() {
        this.container = document.getElementById('tiles-container')!;
        this.scoreElement = document.getElementById('current-score')!;
        this.bestScoreElement = document.getElementById('best-score')!;
        this.gameOverOverlay = document.getElementById('game-over-overlay')!;
        this.winOverlay = document.getElementById('win-overlay')!;
        this.finalScoreElement = document.getElementById('final-score-value')!;
        this.winScoreElement = document.getElementById('win-score-value')!;
        this.popupContainer = document.getElementById('score-popup-container')!;

        this.calculateDimensions();
        window.addEventListener('resize', () => this.calculateDimensions());
    }

    private calculateDimensions(): void {
        const gameBoard = document.getElementById('game-board');
        if (!gameBoard) return;

        const style = getComputedStyle(document.documentElement);
        this.gridGap = parseInt(style.getPropertyValue('--grid-gap')) || 12;

        const boardWidth = gameBoard.clientWidth;
        const innerWidth = boardWidth - this.gridGap * 2; // padding
        this.cellSize = (innerWidth - this.gridGap * 3) / 4; // 4 cells, 3 gaps between
    }

    public render(tiles: Tile[]): void {
        // Clear container but use DocumentFragment for better performance
        const fragment = document.createDocumentFragment();

        tiles.forEach(tile => {
            const element = this.createTileElement(tile);
            fragment.appendChild(element);
        });

        this.container.innerHTML = '';
        this.container.appendChild(fragment);
    }

    private createTileElement(tile: Tile): HTMLElement {
        const element = document.createElement('div');

        // Determine tile class based on value
        const valueClass = tile.value <= 2048 ? `tile-${tile.value}` : 'tile-super';
        element.className = `tile ${valueClass}`;

        // Add animation class
        if (tile.isNew) {
            element.classList.add('tile-new');
        } else if (tile.isMerged) {
            element.classList.add('tile-merged');
        }

        element.textContent = String(tile.value);

        // Calculate position
        const x = tile.col * (this.cellSize + this.gridGap);
        const y = tile.row * (this.cellSize + this.gridGap);

        element.style.width = `${this.cellSize}px`;
        element.style.height = `${this.cellSize}px`;
        element.style.transform = `translate(${x}px, ${y}px)`;

        // If tile has previous position, animate from there
        if (tile.previousPosition && !tile.isNew) {
            const prevX = tile.previousPosition.col * (this.cellSize + this.gridGap);
            const prevY = tile.previousPosition.row * (this.cellSize + this.gridGap);

            // Set initial position
            element.style.transform = `translate(${prevX}px, ${prevY}px)`;

            // Force reflow to ensure transition works
            element.offsetHeight;

            // Animate to new position
            element.style.transform = `translate(${x}px, ${y}px)`;
        }

        return element;
    }

    public updateScore(score: number, best: number, gained: number): void {
        this.scoreElement.textContent = String(score);
        this.bestScoreElement.textContent = String(best);

        // Show score popup
        if (gained > 0) {
            this.showScorePopup(gained);
        }
    }

    private showScorePopup(points: number): void {
        const popup = document.createElement('div');
        popup.className = 'score-popup';
        popup.textContent = `+${points}`;

        // Position near the score display
        const scoreBox = this.scoreElement.closest('.score-box');
        if (scoreBox) {
            const rect = scoreBox.getBoundingClientRect();
            popup.style.left = `${rect.left + rect.width / 2}px`;
            popup.style.top = `${rect.bottom + 10}px`;
        }

        this.popupContainer.appendChild(popup);

        // Remove after animation
        setTimeout(() => {
            popup.remove();
        }, 800);
    }

    public showGameOver(score: number): void {
        this.finalScoreElement.textContent = String(score);
        this.gameOverOverlay.classList.add('active');
    }

    public hideGameOver(): void {
        this.gameOverOverlay.classList.remove('active');
    }

    public showWin(score: number): void {
        this.winScoreElement.textContent = String(score);
        this.winOverlay.classList.add('active');
    }

    public hideWin(): void {
        this.winOverlay.classList.remove('active');
    }

    public hideAllOverlays(): void {
        this.hideGameOver();
        this.hideWin();
    }
}
