import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';

import he from './assets/locales/he.json';

i18n
    .use(initReactI18next)
    .init({
        resources: {
            en: {
                translation: {
                    "welcome": "Welcome to Spelling Game",
                    "startGame": "Start Game",
                    "settings": "Settings",
                    "lives": "Lives",
                    "score": "Score",
                    "level": "Level",
                    "round": "Round",
                    "ready": "Ready",
                    "next": "Next",
                    "gameOver": "Game Over",
                    "finalScore": "Final Score",
                    "retry": "Retry",
                    "mainMenu": "Main Menu",
                    "correct": "Correct!",
                    "incorrect": "Incorrect",
                    "language": "Language",
                    "levelComplete": "Level Complete!",
                    "levelFailed": "Level Failed",
                    "typeWord": "Type the word...",
                    "levelSuccessMessage": "Great job! Moving to next level.",
                    "levelFailureMessage": "You need to retry this level.",
                    "savedProgress": "Saved Progress Found!",
                    "continue": "Continue",
                    "newGame": "New Game",
                    "totalScore": "Total Score",
                    "levelPoolRemaining": "Level Pool Remaining"
                }
            },
            he: he
        },
        lng: "he", // Default to Hebrew
        fallbackLng: "en",
        interpolation: {
            escapeValue: false
        }
    });

// Handle RTL
i18n.on('languageChanged', (lng) => {
    document.dir = lng === 'he' ? 'rtl' : 'ltr';
});

// Set initial direction
document.dir = i18n.language === 'he' ? 'rtl' : 'ltr';

export default i18n;
