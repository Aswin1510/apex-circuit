import { useSyncExternalStore } from 'react';
import type { CameraMode, Difficulty, GraphicsPreset, ScreenId } from '../config/GameConfig';
import { RACE_LAPS, TOTAL_RACERS } from '../config/GameConfig';
import { SaveSystem, type SaveData } from '../systems/SaveSystem';

export interface HudState {
  speed: number;
  gear: string;
  rpm: number;
  maxRpm: number;
  lap: number;
  totalLaps: number;
  position: number;
  totalRacers: number;
  lapTime: number;
  bestLap: number | null;
  totalTime: number;
  countdown: string;
  drift: number;
  airborne: boolean;
  invalidLap: boolean;
  wrongWay: boolean;
  trackProgress: number;
  raceStarted: boolean;
  finished: boolean;
  offTrack: boolean;
}

export interface RaceResultRow {
  position: number;
  name: string;
  carName: string;
  carId: string;
  isPlayer: boolean;
  laps: number;
  totalTime: number | null;
  bestLap: number | null;
  gap: number | null;
}

export interface RaceResults {
  position: number;
  totalTime: number | null;
  bestLap: number | null;
  rows: RaceResultRow[];
  trackName: string;
  carName: string;
  difficulty: Difficulty;
}

export interface Toast {
  id: number;
  text: string;
  tone: 'info' | 'warn' | 'success';
}

export interface GameState {
  screen: ScreenId;
  previousScreen: ScreenId;
  ready: boolean;
  loadingProgress: number;
  loadingMessage: string;
  error: string | null;
  save: SaveData;
  hud: HudState;
  results: RaceResults | null;
  paused: boolean;
  toast: Toast | null;
  bestLapThisSession: number | null;
}

const defaultHud: HudState = {
  speed: 0,
  gear: 'N',
  rpm: 900,
  maxRpm: 8000,
  lap: 1,
  totalLaps: RACE_LAPS,
  position: TOTAL_RACERS,
  totalRacers: TOTAL_RACERS,
  lapTime: 0,
  bestLap: null,
  totalTime: 0,
  countdown: '',
  drift: 0,
  airborne: false,
  invalidLap: false,
  wrongWay: false,
  trackProgress: 0,
  raceStarted: false,
  finished: false,
  offTrack: false,
};

type Listener = () => void;

class GameStore {
  private state: GameState;
  private listeners = new Set<Listener>();
  private toastId = 0;

  constructor() {
    this.state = {
      screen: 'loading',
      previousScreen: 'menu',
      ready: false,
      loadingProgress: 0,
      loadingMessage: 'Booting renderer',
      error: null,
      save: SaveSystem.load(),
      hud: defaultHud,
      results: null,
      paused: false,
      toast: null,
      bestLapThisSession: null,
    };
  }

  getState = (): GameState => this.state;

  subscribe = (listener: Listener): (() => void) => {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  };

  private set(partial: Partial<GameState>): void {
    this.state = { ...this.state, ...partial };
    for (const listener of this.listeners) listener();
  }

  setScreen = (screen: ScreenId): void => {
    const previousScreen = screen === 'race' || screen === 'results' ? this.state.screen : 'menu';
    this.set({ screen, previousScreen });
  };

  setLoading = (loadingProgress: number, loadingMessage: string): void => {
    this.set({ loadingProgress, loadingMessage });
  };

  setReady = (ready: boolean): void => {
    this.set({ ready });
  };

  setError = (error: string | null): void => {
    this.set({ error });
  };

  updateHud = (partial: Partial<HudState>): void => {
    this.set({ hud: { ...this.state.hud, ...partial } });
  };

  resetHud = (): void => {
    this.set({ hud: { ...defaultHud } });
  };

  setResults = (results: RaceResults | null): void => {
    this.set({
      results,
      bestLapThisSession: results?.bestLap ?? this.state.bestLapThisSession,
    });
  };

  setPaused = (paused: boolean): void => {
    this.set({ paused });
  };

  toast = (text: string, tone: Toast['tone'] = 'info'): void => {
    const id = ++this.toastId;
    this.set({ toast: { id, text, tone } });
    window.setTimeout(() => {
      if (this.state.toast?.id === id) this.set({ toast: null });
    }, 2600);
  };

  updateSave = (partial: Partial<SaveData>, persist = true): void => {
    const save = { ...this.state.save, ...partial };
    this.set({ save });
    if (persist) SaveSystem.save(save);
  };

  selectCar = (carId: string): void => {
    this.updateSave({ carId });
  };

  selectTrack = (trackId: string): void => {
    this.updateSave({ trackId });
  };

  setGraphics = (graphics: GraphicsPreset): void => {
    this.updateSave({ graphics });
  };

  setDifficulty = (difficulty: Difficulty): void => {
    this.updateSave({ difficulty });
  };

  setCamera = (camera: CameraMode): void => {
    this.updateSave({ camera });
  };

  setVolume = (volume: number): void => {
    this.updateSave({ volume });
  };

  setMuted = (muted: boolean): void => {
    this.updateSave({ muted });
  };

  incrementRaces = (): void => {
    this.updateSave({ racesStarted: this.state.save.racesStarted + 1 }, true);
  };

  /** Returns true when the lap is a new personal best for this car/track. */
  recordBestLap = (trackId: string, carId: string, time: number): boolean => {
    const key = SaveSystem.bestLapKey(trackId, carId);
    const existing = this.state.save.bestLaps[key];
    if (existing !== undefined && existing <= time) return false;
    this.updateSave({ bestLaps: { ...this.state.save.bestLaps, [key]: time } }, true);
    return true;
  };

  bestLapFor = (trackId: string, carId: string): number | null => {
    return this.state.save.bestLaps[SaveSystem.bestLapKey(trackId, carId)] ?? null;
  };

  resetProgress = (): void => {
    const save = SaveSystem.reset();
    this.set({ save, results: null, bestLapThisSession: null });
  };
}

export const gameStore = new GameStore();

export function useGameStore<T>(selector: (state: GameState) => T): T {
  return useSyncExternalStore(
    gameStore.subscribe,
    () => selector(gameStore.getState()),
    () => selector(gameStore.getState()),
  );
}
