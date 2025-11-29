import React from 'react';
import { useTranslation } from 'react-i18next';
import { useGameStore } from '../store/useGameStore';

export const MainMenu: React.FC = () => {
    const { t, i18n } = useTranslation();
    const { startGame, resetGame, gameState, totalScore, loadTotalScore, goToAdmin, initializeAudio } = useGameStore();

    // Load total score on mount
    React.useEffect(() => {
        loadTotalScore();
    }, [loadTotalScore]);

    const toggleLanguage = () => {
        const newLang = i18n.language === 'he' ? 'en' : 'he';
        i18n.changeLanguage(newLang);
    };

    const hasSavedProgress = gameState.status !== 'IDLE' && gameState.currentLevel > 1;

    const handleStartGame = async () => {
        // Initialize audio on game start to ensure it's ready for background music
        await initializeAudio();
        await startGame();
    };

    return (
        <div className="flex flex-col items-center justify-center min-h-screen bg-slate-900 text-white">
            <h1 className="text-6xl font-bold mb-12 text-blue-400">{t('welcome')}</h1>

            {/* Total Score Display */}
            <div className="mb-8 text-center">
                <p className="text-2xl text-yellow-400 font-bold">
                    {t('totalScore') || 'Total Score'}: {totalScore.toLocaleString()}
                </p>
            </div>

            {hasSavedProgress && (
                <div className="mb-8 text-center">
                    <p className="text-xl text-green-400 mb-2">
                        {t('savedProgress') || 'Saved Progress Found!'}
                    </p>
                    <p className="text-lg text-slate-300">
                        {t('level')} {gameState.currentLevel} • {t('score')}: {gameState.currentScore} • {t('lives')}: {gameState.lives}
                    </p>
                </div>
            )}

            <button
                onClick={handleStartGame}
                className="bg-blue-600 hover:bg-blue-700 text-white font-bold py-4 px-12 rounded-full text-2xl mb-6 shadow-xl transition-transform hover:scale-105"
            >
                {hasSavedProgress ? t('continue') || 'Continue' : t('startGame')}
            </button>

            {hasSavedProgress && (
                <button
                    onClick={handleStartGame}
                    className="bg-red-600 hover:bg-red-700 text-white font-bold py-3 px-8 rounded-full text-lg mb-6 shadow-lg transition-transform hover:scale-105"
                >
                    {t('newGame') || 'New Game'}
                </button>
            )}

            <button
                onClick={resetGame}
                className="bg-orange-600 hover:bg-orange-700 text-white font-bold py-3 px-8 rounded-full text-lg mb-6 shadow-lg transition-transform hover:scale-105"
            >
                {t('resetPlayerHistory') || 'Reset Player History'}
            </button>

            <button
                onClick={goToAdmin}
                className="bg-purple-600 hover:bg-purple-700 text-white font-bold py-3 px-8 rounded-full text-lg mb-6 shadow-lg transition-transform hover:scale-105"
            >
                Admin
            </button>

            <button
                onClick={toggleLanguage}
                className="bg-slate-700 hover:bg-slate-600 text-white font-bold py-3 px-8 rounded-full text-lg shadow-lg transition-transform hover:scale-105"
            >
                {t('language')}: {i18n.language === 'he' ? 'עברית' : 'English'}
            </button>
        </div>
    );
};
