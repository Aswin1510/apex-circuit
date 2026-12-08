import { useEffect, useRef } from 'react';
import { game } from './core/Game';
import { gameStore, useGameStore } from './store/GameStore';
import './App.css';

import { LoadingScreen } from './ui/screens/LoadingScreen';
import { MainMenu } from './ui/screens/MainMenu';
import { GarageScreen } from './ui/screens/GarageScreen';
import { TrackScreen } from './ui/screens/TrackScreen';
import { SettingsScreen } from './ui/screens/SettingsScreen';
import { AboutScreen } from './ui/screens/AboutScreen';
import { RaceHud } from './ui/screens/RaceHud';
import { ResultsScreen } from './ui/screens/ResultsScreen';
import { Toast } from './ui/components/Toast';

function App() {
  const hostRef = useRef<HTMLDivElement>(null);
  const ready = useGameStore((state) => state.ready);
  const screen = useGameStore((state) => state.screen);
  const carId = useGameStore((state) => state.save.carId);
  const trackId = useGameStore((state) => state.save.trackId);
  const difficulty = useGameStore((state) => state.save.difficulty);
  const graphics = useGameStore((state) => state.save.graphics);
  const error = useGameStore((state) => state.error);

  useEffect(() => {
    const host = hostRef.current;
    if (host) void game.mount(host);
  }, []);

  // Screen-driven scene lifecycle. Race starts only when the screen becomes
  // 'race', and the showroom is rebuilt whenever we return to menus.
  useEffect(() => {
    if (!ready || screen === 'loading') return;

    if (screen === 'race') {
      const results = gameStore.getState().results;
      if (game.currentMode !== 'race' || results !== null) {
        game.startRace({
          trackId,
          carId,
          difficulty,
          graphics,
        });
      }
      return;
    }

    if (screen === 'results') return;

    if (game.currentMode === 'race') {
      game.exitRace(carId);
    } else {
      game.showShowroom(carId);
    }
  }, [ready, screen, carId, trackId, difficulty, graphics]);

  // The garage swaps the displayed car without rebuilding the showroom.
  useEffect(() => {
    if (!ready) return;
    if (screen === 'race' || screen === 'results' || screen === 'loading') return;
    game.showShowroom(carId);
  }, [ready, screen, carId]);

  return (
    <div className="app-shell">
      <div className="canvas-host" ref={hostRef} aria-hidden="true" />
      <div className="screen-fx" aria-hidden="true">
        <div className="screen-fx__vignette" />
        <div className="screen-fx__grain" />
        <div className="screen-fx__line" />
      </div>

      {screen === 'loading' && <LoadingScreen />}
      {screen === 'menu' && <MainMenu />}
      {screen === 'garage' && <GarageScreen />}
      {screen === 'tracks' && <TrackScreen />}
      {screen === 'settings' && <SettingsScreen />}
      {screen === 'about' && <AboutScreen />}
      {screen === 'race' && <RaceHud />}
      {screen === 'results' && <ResultsScreen />}

      {error && screen !== 'loading' && (
        <div className="fatal-error">
          <span className="eyebrow">Engine fault</span>
          <h3>Something went wrong</h3>
          <pre>{error}</pre>
          <button type="button" className="btn btn--gold" onClick={() => window.location.reload()}>
            Reload game
          </button>
        </div>
      )}

      <Toast />
    </div>
  );
}

export default App;
