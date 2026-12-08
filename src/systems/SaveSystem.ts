import type { CameraMode, Difficulty, GraphicsPreset } from '../config/GameConfig';

export interface SaveData {
  carId: string;
  trackId: string;
  graphics: GraphicsPreset;
  difficulty: Difficulty;
  volume: number;
  muted: boolean;
  camera: CameraMode;
  bestLaps: Record<string, number>;
  racesStarted: number;
}

const STORAGE_KEY = 'apex-circuit:save:v1';

export const DEFAULT_SAVE: SaveData = {
  carId: 'vantage-rs',
  trackId: 'coastal',
  graphics: 'medium',
  difficulty: 'normal',
  volume: 0.7,
  muted: false,
  camera: 'chase',
  bestLaps: {},
  racesStarted: 0,
};

export class SaveSystem {
  static load(): SaveData {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return { ...DEFAULT_SAVE, bestLaps: {} };
      const parsed = JSON.parse(raw) as Partial<SaveData>;
      return {
        ...DEFAULT_SAVE,
        ...parsed,
        bestLaps: { ...(parsed.bestLaps ?? {}) },
      };
    } catch {
      return { ...DEFAULT_SAVE, bestLaps: {} };
    }
  }

  static save(data: SaveData): void {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch {
      // Private mode / storage full: the game still runs, settings just won't persist.
    }
  }

  static reset(): SaveData {
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      // ignore
    }
    return { ...DEFAULT_SAVE, bestLaps: {} };
  }

  static bestLapKey(trackId: string, carId: string): string {
    return `${trackId}:${carId}`;
  }
}
