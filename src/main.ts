import './styles/main.css';
import { Game } from './game/Game';
import { Renderer } from './game/Renderer';
import { InputHandler } from './input/InputHandler';
import { initI18n, setupLanguageSelector } from './i18n/i18n';
import { audioManager } from './audio/AudioManager';

// Initialize the game when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
    // Initialize internationalization
    initI18n();
    setupLanguageSelector();

    // Create renderer
    const renderer = new Renderer();

    // Create game instance
    const game = new Game(
        // On update - render tiles
        () => {
            renderer.render(game.getTiles());
        },
        // On score change
        (score, best, gained) => {
            renderer.updateScore(score, best, gained);
        },
        // On game over
        () => {
            renderer.showGameOver(game.getScore());
        },
        // On win
        () => {
            renderer.showWin(game.getScore());
        }
    );

    // Initialize game
    game.init();

    // Setup input handler
    new InputHandler((direction) => {
        game.move(direction);
    });

    // New game button
    const newGameBtn = document.getElementById('new-game-btn');
    newGameBtn?.addEventListener('click', () => {
        audioManager.unlock();
        renderer.hideAllOverlays();
        game.newGame();
    });

    // Retry button (game over overlay)
    const retryBtn = document.getElementById('retry-btn');
    retryBtn?.addEventListener('click', () => {
        renderer.hideAllOverlays();
        game.newGame();
    });

    // Continue button (win overlay)
    const continueBtn = document.getElementById('continue-btn');
    continueBtn?.addEventListener('click', () => {
        renderer.hideWin();
        game.continueGame();
    });

    // New game from win overlay
    const newGameWinBtn = document.getElementById('new-game-win-btn');
    newGameWinBtn?.addEventListener('click', () => {
        renderer.hideAllOverlays();
        game.newGame();
    });

    // Sound toggle
    const soundToggle = document.getElementById('sound-toggle');
    soundToggle?.addEventListener('click', () => {
        audioManager.toggleMute();
    });

    // Unlock audio on any user interaction
    document.addEventListener('click', () => {
        audioManager.unlock();
    }, { once: true });

    document.addEventListener('touchstart', () => {
        audioManager.unlock();
    }, { once: true });
});
