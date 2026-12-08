import { useState } from 'react';
import { game } from '../../core/Game';
import { GAME_SUBTITLE, GAME_VERSION, GAME_TITLE } from '../../config/GameConfig';
import { gameStore, useGameStore } from '../../store/GameStore';
import { uiClick } from '../sound';

export function LoadingScreen() {
  const ready = useGameStore((state) => state.ready);
  const progress = useGameStore((state) => state.loadingProgress);
  const message = useGameStore((state) => state.loadingMessage);
  const error = useGameStore((state) => state.error);
  const [entering, setEntering] = useState(false);

  const enter = async (): Promise<void> => {
    if (entering) return;
    setEntering(true);
    uiClick();
    await game.enter();
    gameStore.setScreen('menu');
  };

  return (
    <div className="screen loading-screen">
      <div className="loading-grid" aria-hidden="true" />
      <div className="loading-brand">
        <span className="brand-mark">A</span>
        <div>
          <h1>{GAME_TITLE}</h1>
          <p>{GAME_SUBTITLE}</p>
        </div>
      </div>

      <div className="loading-body">
        {error ? (
          <div className="loading-error">
            <p className="eyebrow">ENGINE FAULT</p>
            <h2>Could not start the game</h2>
            <pre>{error}</pre>
            <button type="button" className="btn btn--gold" onClick={() => window.location.reload()}>
              Reload
            </button>
          </div>
        ) : (
          <>
            <div className="loading-status">
              <span>{message}</span>
              <strong>{Math.round(progress)}%</strong>
            </div>
            <div className="loading-track">
              <span style={{ width: `${Math.max(3, progress)}%` }} />
            </div>
            <p className="loading-hint">
              Three circuits · Four machines · Pure arcade racing in your browser
            </p>
            {ready ? (
              <button
                type="button"
                className="btn btn--gold btn--large loading-enter"
                onClick={() => void enter()}
                disabled={entering}
              >
                {entering ? 'Warming the engine…' : 'Enter the paddock'}
                <span aria-hidden="true">→</span>
              </button>
            ) : (
              <div className="loading-pulse" aria-hidden="true" />
            )}
          </>
        )}
      </div>

      <footer className="loading-footer">
        <span>v{GAME_VERSION}</span>
        <span>Three.js · Rapier · Web Audio</span>
        <span>Desktop &amp; gamepad</span>
      </footer>
    </div>
  );
}
