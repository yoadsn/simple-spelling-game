import { useTranslation } from 'react-i18next';
import { useGameStore } from './ui/store/useGameStore';
import { MainMenu } from './ui/screens/MainMenu';
import { GameScreen } from './ui/screens/GameScreen';
import { AdminScreen } from './ui/screens/AdminScreen';
import { useEffect } from 'react';

function App() {
  const { i18n } = useTranslation();
  const { gameState } = useGameStore();
  const { status } = gameState;

  // Ensure direction is correct on mount/change
  useEffect(() => {
    document.dir = i18n.dir();
  }, [i18n, i18n.language]);

  return (
    <div className="min-h-screen bg-slate-900 text-white font-sans" dir={i18n.dir()}>
      {status === 'IDLE' ? (
        <MainMenu />
      ) : status === 'ADMIN' ? (
        <AdminScreen />
      ) : (
        <GameScreen />
      )}
    </div>
  );
}

export default App;
