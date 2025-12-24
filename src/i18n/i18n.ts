export type Language = 'en' | 'ka' | 'ru';

export interface Translations {
    score: string;
    best: string;
    newGame: string;
    gameOver: string;
    youWin: string;
    tryAgain: string;
    keepPlaying: string;
    finalScore: string;
    tagline: string;
    instructions: string;
}

const translations: Record<Language, Translations> = {
    en: {
        score: 'SCORE',
        best: 'BEST',
        newGame: 'New Game',
        gameOver: 'Game Over!',
        youWin: 'You Win! 🎉',
        tryAgain: 'Try Again',
        keepPlaying: 'Keep Playing',
        finalScore: 'Final Score:',
        tagline: 'Join the tiles, get to <strong>2048!</strong>',
        instructions: 'Use <strong>arrow keys</strong> or <strong>swipe</strong> to move tiles',
    },
    ka: {
        score: 'ქულა',
        best: 'რეკორდი',
        newGame: 'ახალი თამაში',
        gameOver: 'თამაში დასრულდა!',
        youWin: 'გაიმარჯვე! 🎉',
        tryAgain: 'თავიდან',
        keepPlaying: 'გაგრძელება',
        finalScore: 'საბოლოო ქულა:',
        tagline: 'შეაერთე ფილები და მიაღწიე <strong>2048-ს!</strong>',
        instructions: 'გამოიყენე <strong>ისრები</strong> ან <strong>სვაიპი</strong> ფილების გადასაადგილებლად',
    },
    ru: {
        score: 'СЧЁТ',
        best: 'ЛУЧШИЙ',
        newGame: 'Новая игра',
        gameOver: 'Игра окончена!',
        youWin: 'Победа! 🎉',
        tryAgain: 'Ещё раз',
        keepPlaying: 'Продолжить',
        finalScore: 'Итоговый счёт:',
        tagline: 'Соединяй плитки и достигни <strong>2048!</strong>',
        instructions: 'Используй <strong>стрелки</strong> или <strong>свайп</strong> для перемещения',
    },
};

let currentLanguage: Language = 'en';
const listeners: Array<(lang: Language) => void> = [];

export function setLanguage(lang: Language): void {
    currentLanguage = lang;
    updateDOM();
    listeners.forEach(cb => cb(lang));
    localStorage.setItem('2048-language', lang);
}

export function getLanguage(): Language {
    return currentLanguage;
}

export function t(key: keyof Translations): string {
    return translations[currentLanguage][key];
}

export function initI18n(): void {
    const saved = localStorage.getItem('2048-language') as Language | null;
    if (saved && translations[saved]) {
        currentLanguage = saved;
    } else {
        // Try to detect browser language
        const browserLang = navigator.language.slice(0, 2);
        if (browserLang === 'ka') currentLanguage = 'ka';
        else if (browserLang === 'ru') currentLanguage = 'ru';
        else currentLanguage = 'en';
    }
    updateDOM();
    updateLanguageButtons();
}

export function onLanguageChange(callback: (lang: Language) => void): void {
    listeners.push(callback);
}

function updateDOM(): void {
    document.querySelectorAll('[data-i18n]').forEach(el => {
        const key = el.getAttribute('data-i18n') as keyof Translations;
        if (key && translations[currentLanguage][key]) {
            el.innerHTML = translations[currentLanguage][key];
        }
    });
}

function updateLanguageButtons(): void {
    document.querySelectorAll('.btn-lang').forEach(btn => {
        const lang = btn.getAttribute('data-lang');
        btn.classList.toggle('active', lang === currentLanguage);
    });
}

export function setupLanguageSelector(): void {
    const selector = document.getElementById('language-selector');
    if (!selector) return;

    selector.addEventListener('click', (e) => {
        const target = e.target as HTMLElement;
        const btn = target.closest('.btn-lang');
        if (!btn) return;

        const lang = btn.getAttribute('data-lang') as Language;
        if (lang && translations[lang]) {
            setLanguage(lang);
            updateLanguageButtons();
        }
    });
}
