import { useTranslation } from 'react-i18next';
import { useGameStore } from './ui/store/useGameStore';

function App() {
  const { t } = useTranslation();
  const { status, startGame } = useGameStore();

  return (
    <div className="min-h-screen bg-gray-900 text-white flex flex-col items-center justify-center p-4">
      <h1 className="text-4xl font-bold mb-8">{t('welcome')}</h1>

      <div className="bg-gray-800 p-8 rounded-lg shadow-lg text-center">
        <p className="text-xl mb-4">Status: <span className="font-mono text-yellow-400">{status}</span></p>

        {status === 'IDLE' && (
          <button
            onClick={startGame}
            className="bg-blue-600 hover:bg-blue-700 text-white font-bold py-2 px-4 rounded transition-colors"
          >
            Start Game
          </button>
        )}
      </div>
    </div>
  );
}

export default App;
