import React, { useState } from 'react';
import { useGameStore } from '../store/useGameStore';
import { createWordPack, type WordFrequencyMap } from '../../core/scoring/ScoringEngine';

let globalWordFreqData: WordFrequencyMap | undefined = undefined;

export const AdminScreen: React.FC = () => {
    const { goToMainMenu } = useGameStore();
    const [words, setWords] = useState<string[]>([]);
    const [results, setResults] = useState<{ word: string; difficulty: number }[]>([]);

    const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        if (file) {
            const reader = new FileReader();
            reader.onload = (e) => {
                const text = e.target?.result as string;
                const wordList = text.split('\n').map(w => w.trim()).filter(w => w.length > 0);
                setWords(wordList);
            };
            reader.readAsText(file);
        }
    };

    const handleCalculate = async () => {
        if (!globalWordFreqData) {
            globalWordFreqData = await import('../../../data/hebrew_frequency_normalized.json').then(data => data.default);
        }
        const wordPack = createWordPack(words, globalWordFreqData);
        const calculated = wordPack.map(([word, difficulty]) => ({ word, difficulty }));
        setResults(calculated);
    };

    const handleDownload = () => {
        const csvContent = 'word,spelling difficulty\n' + results.map(r => `${r.word},${r.difficulty}`).join('\n');
        const blob = new Blob([csvContent], { type: 'text/csv' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'word_pack.csv';
        a.click();
        URL.revokeObjectURL(url);
    };

    return (
        <div className="flex flex-col items-center justify-center min-h-screen bg-slate-900 text-white p-4">
            <h1 className="text-4xl font-bold mb-8">Admin - Word Pack Creator</h1>
            <input
                type="file"
                accept=".txt"
                onChange={handleFileChange}
                className="w-full max-w-md bg-slate-800 text-white p-4 rounded mb-4"
            />
            {words.length > 0 && (
                <p className="mb-4">{words.length} words loaded</p>
            )}
            <button
                onClick={handleCalculate}
                disabled={words.length === 0}
                className="bg-blue-600 hover:bg-blue-700 disabled:bg-gray-600 text-white font-bold py-2 px-6 rounded-full mb-8"
            >
                Calculate Difficulty
            </button>
            {results.length > 0 && (
                <div className="w-full max-w-md bg-slate-800 p-4 rounded mb-4">
                    <h2 className="text-2xl mb-4">Results:</h2>
                    <ul className="max-h-40 overflow-y-auto">
                        {results.slice(0, 10).map((result, index) => (
                            <li key={index} className="mb-2">
                                {result.word}: {result.difficulty}
                            </li>
                        ))}
                        {results.length > 10 && <li>... and {results.length - 10} more</li>}
                    </ul>
                    <button
                        onClick={handleDownload}
                        className="bg-green-600 hover:bg-green-700 text-white font-bold py-2 px-4 rounded mt-4"
                    >
                        Download CSV
                    </button>
                </div>
            )}
            <button
                onClick={goToMainMenu}
                className="bg-gray-600 hover:bg-gray-700 text-white font-bold py-2 px-6 rounded-full"
            >
                Back to Main Menu
            </button>
        </div>
    );
};