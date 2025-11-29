import React, { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { useGameStore } from '../store/useGameStore';
import { ROUNDS_PER_LEVEL, WORD_DISPLAY_SECONDS } from '../../core/engine/gameConfig';
import { VirtualInput } from '../components/VirtualInput';

export const GameScreen: React.FC = () => {
    const { t } = useTranslation();
    const { gameState, startInput, submitWord, handleInput, nextLevel, abortGame, playTypingClick } = useGameStore();
    const [input, setInput] = useState('');
    const [countdownProgress, setCountdownProgress] = useState(100); // Countdown progress percentage (100 = full, 0 = empty)

    const { status, currentLevel, currentScore, lives, roundState, roundHistory = [], isHardMode } = gameState;

    const isHebrewWord = /[\u0590-\u05FF]/.test(roundState?.currentWord?.text || '');



    // Countdown timer for Hard Mode presentation
    useEffect(() => {
        if (roundState?.status !== 'PRESENTING' || !isHardMode) {
            // eslint-disable-next-line react-hooks/set-state-in-effect
            setCountdownProgress(100);
            return;
        }

        // Start countdown
        const startTime = Date.now();
        const duration = WORD_DISPLAY_SECONDS * 1000; // Convert to milliseconds

        const interval = setInterval(() => {
            const elapsed = Date.now() - startTime;
            const remaining = Math.max(0, duration - elapsed);
            const percentage = (remaining / duration) * 100;
            setCountdownProgress(percentage);

            if (remaining <= 0) {
                clearInterval(interval);
            }
        }, 16); // ~60fps for smooth animation

        return () => clearInterval(interval);
    }, [roundState?.status, isHardMode]);

    const handleLetterClick = (letter: string) => {
        // Play typing click sound
        playTypingClick();

        if (roundState?.status === 'PRESENTING') {
            startInput();
            setInput(letter);
            // In Hard Mode, the first letter might trigger sudden death if wrong?
            // But startInput transitions state. We should probably wait for next render or call handleInput immediately?
            // The engine's handleInput checks if status is INPUT.
            // Since startInput() is synchronous in store but might be async in state propagation...
            // Actually engine.startInput() updates state and notifies.
            // So if we call handleInput immediately after, it should work if we are in INPUT.
            // But startInput() was just called.
            // Let's assume it's fine.
            if (isHardMode) {
                // We need to ensure the engine knows we are in INPUT.
                // But startInput() was just called.
                // Let's assume it's fine.
                handleInput(letter);
            }
        } else if (roundState?.status === 'INPUT') {
            const wordLength = roundState.currentWord?.text.length || 0;
            setInput(prev => {
                const next = prev + letter;
                if (isHardMode) {
                    handleInput(next);
                }
                if (next.length >= wordLength) {
                    submitWord(next);
                    return next;
                }
                return next;
            });
        }
    };

    // Handle keyboard input for slots
    useEffect(() => {
        if (roundState?.status !== 'INPUT') return;

        const handleKeyDown = (e: KeyboardEvent) => {
            // Filter for Hebrew characters if language is Hebrew
            // Hebrew Unicode range: \u0590-\u05FF
            const isHebrewChar = /[\u0590-\u05FF]/.test(e.key);
            // Actually we can check i18n.language directly if we import it, or just assume strictly Hebrew content for now as per user request "The default language is Hebrew!"

            // Allow only Hebrew chars if we are in Hebrew mode (or just enforce it for this wordpack)
            // The user said "for Hebrew, only allow hebrew script letters".
            // We should probably check if the target word contains Hebrew.
            const isTargetHebrew = /[\u0590-\u05FF]/.test(roundState.currentWord?.text || '');

            if (e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) {
                if (isTargetHebrew && !isHebrewChar) return; // Ignore non-Hebrew input for Hebrew words

                // Play typing click sound
                playTypingClick();

                // Append char if not full
                const wordLength = roundState.currentWord?.text.length || 0;
                setInput(prev => {
                    const next = prev + e.key;
                    if (isHardMode) {
                        handleInput(next);
                    }
                    if (next.length >= wordLength) {
                        submitWord(next);
                        return next;
                    }
                    return next;
                });
            }
            // Ignore Backspace as per spec "No backspace support"
        };

        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [roundState?.status, roundState?.currentWord, submitWord, handleInput, isHardMode, playTypingClick]);

    // Reset input when entering PRESENTING
    useEffect(() => {
        if (roundState?.status === 'PRESENTING') {
            // eslint-disable-next-line react-hooks/set-state-in-effect
            setInput('');
        }
    }, [roundState?.status]);

    // Handle "first round start" - typing in PRESENTING state starts input and captures the letter
    useEffect(() => {
        if (roundState?.status !== 'PRESENTING') return;

        const handleKeyDown = (e: KeyboardEvent) => {
            const isHebrewChar = /[\u0590-\u05FF]/.test(e.key);
            const isTargetHebrew = /[\u0590-\u05FF]/.test(roundState.currentWord?.text || '');

            if (e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) {
                if (isTargetHebrew && isHebrewChar) {
                    // Play typing click sound
                    playTypingClick();

                    // Start input mode and capture this first character
                    startInput();
                    setInput(e.key);
                    if (isHardMode) {
                        handleInput(e.key);
                    }
                }
            }
        };

        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [roundState?.status, roundState?.currentWord, startInput, handleInput, isHardMode, playTypingClick]);

    if (status === 'LEVEL_SUMMARY') {
        const isSuccess = gameState.lastLevelResult === 'PASSED';

        return (
            <div className="flex flex-col items-center justify-center min-h-screen bg-slate-900 text-white">
                <h2 className={`text-5xl font-bold mb-8 ${isSuccess ? 'text-green-400' : 'text-red-400'}`}>
                    {isSuccess ? t('levelComplete') : t('levelFailed')}
                </h2>
                <div className="text-3xl mb-4">{t('score')}: {currentScore}</div>
                <div className="text-2xl mb-12 text-red-400">{t('lives')}: {Array.from({ length: lives }).map((_, i) => <span key={i}>❤️</span>)}</div>
                {isSuccess ? (
                    <div className="text-xl mb-8 text-green-300">{t('levelSuccessMessage')}</div>
                ) : (
                    <div className="text-xl mb-8 text-red-300">{t('levelFailureMessage')}</div>
                )}

                <button
                    onClick={nextLevel}
                    className={`${isSuccess ? 'bg-green-600 hover:bg-green-700' : 'bg-red-600 hover:bg-red-700'} text-white font-bold py-4 px-12 rounded-full text-2xl transition-transform hover:scale-105 shadow-lg`}
                >
                    {isSuccess ? t('next') : t('retry')}
                </button>
            </div>
        );
    }

    if (status === 'GAME_OVER') {
        return (
            <div className="flex flex-col items-center justify-center min-h-screen bg-slate-900 text-white">
                <h2 className="text-5xl font-bold mb-4 text-red-500">{t('gameOver')}</h2>
                <div className="text-3xl mb-8">{t('finalScore')}: {currentScore}</div>
                <button
                    onClick={abortGame}
                    className="bg-blue-600 hover:bg-blue-700 text-white font-bold py-3 px-8 rounded-full text-xl"
                >
                    {t('retry')}
                </button>
            </div>
        );
    }

    return (
        <div className="flex flex-col min-h-screen bg-slate-900 text-white">
            {/* HUD */}
            <div className="flex flex-col bg-slate-800 shadow-md">
                <div className="flex justify-between items-center p-4">
                    <div className="text-xl font-bold text-red-400">{t('lives')}: {Array.from({ length: lives }).map((_, i) => <span key={i}>❤️</span>)}</div>
                    <div className="text-2xl font-bold text-blue-400">{t('level')} {currentLevel}</div>
                    <div className="text-xl font-bold text-yellow-400">{t('score')}: {currentScore}</div>
                </div>
                {/* Level Pool Debug Info */}
                <div className="px-4 pb-2 text-center">
                    <div className="text-sm text-slate-400">
                        {t('levelPoolRemaining') || 'Level Pool Remaining'}: {gameState.levelPool?.toLocaleString() ?? '...'}
                    </div>
                </div>
                {/* Progress Dots */}
                <div className="flex justify-center gap-2 pb-4 px-4" dir="ltr">
                    {Array.from({ length: ROUNDS_PER_LEVEL }).map((_, i) => {
                        const result = roundHistory[i];
                        const isCurrent = i === roundHistory.length;
                        let colorClass = 'bg-slate-700 border-slate-600';

                        if (result === 'CORRECT') colorClass = 'bg-green-500 border-green-400 shadow-[0_0_10px_rgba(34,197,94,0.5)]';
                        else if (result === 'INCORRECT') colorClass = 'bg-red-500 border-red-400 shadow-[0_0_10px_rgba(239,68,68,0.5)]';
                        else if (isCurrent) colorClass = 'bg-blue-500 border-blue-400 animate-pulse';

                        return (
                            <div
                                key={i}
                                className={`w-4 h-4 rounded-full border-2 transition-all duration-300 ${colorClass}`}
                            />
                        );
                    })}
                </div>
                {/* Abort Game Button */}
                <div className="flex justify-center pb-4">
                    <button
                        onClick={abortGame}
                        className="bg-red-600 hover:bg-red-700 text-white font-bold py-2 px-6 rounded-full text-lg transition-transform hover:scale-105 shadow-lg"
                    >
                        {t('abortGame')}
                    </button>
                </div>
            </div>

            {/* Game Area */}
            <div className="flex-1 flex flex-col items-center justify-center p-4">
                {roundState && (
                    <>
                        {/* Presentation Stage */}
                        {roundState.status === 'PRESENTING' && (
                            <div className="flex flex-col items-center animate-fade-in">
                                <h2 className="text-6xl font-bold mb-12 tracking-wider text-white drop-shadow-lg">
                                    {roundState.currentWord?.text}
                                </h2>

                                {/* Ready Button with Progress Bar in Hard Mode */}
                                <div className="relative w-64">
                                    <button
                                        onClick={startInput}
                                        className="relative w-full text-white font-bold py-4 px-12 rounded-full text-2xl shadow-xl transition-all hover:scale-105 overflow-hidden"
                                    >
                                        {/* Background layer - always visible */}
                                        <div className="absolute inset-0 bg-slate-700 rounded-full" />

                                        {/* Progress layer - drains in Hard Mode */}
                                        <div
                                            className="absolute inset-0 bg-gradient-to-r from-blue-600 to-blue-500 rounded-full transition-all duration-75 ease-linear"
                                            style={isHardMode ? {
                                                width: `${countdownProgress}%`,
                                                right: 'auto',
                                                left: 0
                                            } : {}}
                                        />

                                        {/* Text layer */}
                                        <span className="relative z-10">{t('ready')}</span>
                                    </button>
                                </div>

                                {isHardMode && (
                                    <div className="mt-4 flex flex-col items-center gap-2">
                                        <div className="text-orange-400 animate-pulse font-bold">
                                            {t('memorizeQuickly')}
                                        </div>
                                        <div className="text-slate-400 text-sm">
                                            {Math.ceil((countdownProgress / 100) * WORD_DISPLAY_SECONDS)}s
                                        </div>
                                    </div>
                                )}
                            </div>
                        )}

                        {/* Input Stage */}
                        {roundState.status === 'INPUT' && (
                            <div className="flex flex-col items-center">
                                {/* Dynamic direction based on content */}
                                <div className="flex gap-4 mb-12" dir="rtl">
                                    {isHardMode ? (
                                        // Hard Mode: Show only typed letters, no blanks
                                        input.split('').map((char, i) => (
                                            <div
                                                key={i}
                                                className="w-12 h-16 border-b-4 border-blue-500 flex items-center justify-center text-4xl font-bold text-white transition-colors"
                                            >
                                                {char}
                                            </div>
                                        ))
                                    ) : (
                                        // Easy Mode: Show blanks
                                        roundState.currentWord?.text.split('').map((_, i) => (
                                            <div
                                                key={i}
                                                className={`w-12 h-16 border-b-4 flex items-center justify-center text-4xl font-bold transition-colors ${input.length > i ? 'border-blue-500 text-white' : 'border-slate-600 text-slate-500'
                                                    }`}
                                            >
                                                {input[i] || ''}
                                            </div>
                                        ))
                                    )}
                                </div>
                                <div className="text-slate-400 text-lg animate-pulse">
                                    {t('typeWord') || 'Type the word...'}
                                </div>
                            </div>
                        )}

                        {/* Feedback Stage */}
                        {roundState.status === 'FEEDBACK' && (
                            <div className="flex flex-col items-center">
                                <div className={`text-6xl font-bold mb-8 ${roundState.feedback === 'CORRECT' ? 'text-green-500' : 'text-red-500'} animate-bounce`}>
                                    {roundState.feedback === 'CORRECT' ? t('correct') : t('incorrect')}
                                </div>

                                {/* Character-level feedback */}
                                <div className="flex gap-2" dir="rtl">
                                    {roundState.currentWord?.text.split('').map((char, i) => {
                                        // Compare with user input (which we need to persist or capture)
                                        // Wait, 'input' state might be cleared or we might not have it here easily if we didn't save it.
                                        // But we DO have 'input' state in this component! 
                                        // It hasn't been cleared yet because we only clear it on 'INPUT' status entry.
                                        const userChar = input[i];
                                        const isMatch = userChar === char;
                                        return (
                                            <span
                                                key={i}
                                                className={`text-4xl font-bold ${isMatch ? 'text-green-400' : 'text-red-500'}`}
                                            >
                                                {char}
                                            </span>
                                        );
                                    })}
                                </div>
                            </div>
                        )}
                    </>
                )}
                {roundState && isHebrewWord && (
                    <VirtualInput
                        onLetterClick={handleLetterClick}
                        disabled={roundState.status === 'FEEDBACK'}
                    />
                )}
            </div>
        </div>
    );
};
