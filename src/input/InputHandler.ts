export type Direction = 'up' | 'down' | 'left' | 'right';

type InputCallback = (direction: Direction) => void;

export class InputHandler {
    private callback: InputCallback;
    private touchStartX: number = 0;
    private touchStartY: number = 0;
    private touchThreshold: number = 30;

    constructor(callback: InputCallback) {
        this.callback = callback;
        this.setupKeyboard();
        this.setupTouch();
    }

    private setupKeyboard(): void {
        document.addEventListener('keydown', (e) => {
            switch (e.key) {
                case 'ArrowUp':
                case 'w':
                case 'W':
                    e.preventDefault();
                    this.callback('up');
                    break;
                case 'ArrowDown':
                case 's':
                case 'S':
                    e.preventDefault();
                    this.callback('down');
                    break;
                case 'ArrowLeft':
                case 'a':
                case 'A':
                    e.preventDefault();
                    this.callback('left');
                    break;
                case 'ArrowRight':
                case 'd':
                case 'D':
                    e.preventDefault();
                    this.callback('right');
                    break;
            }
        });
    }

    private setupTouch(): void {
        const gameContainer = document.querySelector('.game-container');
        if (!gameContainer) return;

        gameContainer.addEventListener('touchstart', (e) => {
            const touch = (e as TouchEvent).touches[0];
            this.touchStartX = touch.clientX;
            this.touchStartY = touch.clientY;
        }, { passive: true });

        gameContainer.addEventListener('touchmove', (e) => {
            // Prevent scrolling while swiping on game
            e.preventDefault();
        }, { passive: false });

        gameContainer.addEventListener('touchend', (e) => {
            const touch = (e as TouchEvent).changedTouches[0];
            const deltaX = touch.clientX - this.touchStartX;
            const deltaY = touch.clientY - this.touchStartY;

            const absDeltaX = Math.abs(deltaX);
            const absDeltaY = Math.abs(deltaY);

            // Check if swipe is significant
            if (Math.max(absDeltaX, absDeltaY) < this.touchThreshold) {
                return;
            }

            // Determine direction
            if (absDeltaX > absDeltaY) {
                // Horizontal swipe
                this.callback(deltaX > 0 ? 'right' : 'left');
            } else {
                // Vertical swipe
                this.callback(deltaY > 0 ? 'down' : 'up');
            }
        }, { passive: true });

        // Mouse support for testing on desktop
        let mouseDown = false;
        let mouseStartX = 0;
        let mouseStartY = 0;

        gameContainer.addEventListener('mousedown', (e) => {
            mouseDown = true;
            mouseStartX = (e as MouseEvent).clientX;
            mouseStartY = (e as MouseEvent).clientY;
        });

        document.addEventListener('mouseup', (e) => {
            if (!mouseDown) return;
            mouseDown = false;

            const deltaX = (e as MouseEvent).clientX - mouseStartX;
            const deltaY = (e as MouseEvent).clientY - mouseStartY;

            const absDeltaX = Math.abs(deltaX);
            const absDeltaY = Math.abs(deltaY);

            if (Math.max(absDeltaX, absDeltaY) < this.touchThreshold) {
                return;
            }

            if (absDeltaX > absDeltaY) {
                this.callback(deltaX > 0 ? 'right' : 'left');
            } else {
                this.callback(deltaY > 0 ? 'down' : 'up');
            }
        });
    }
}
