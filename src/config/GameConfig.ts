/**
 * Global game configuration and shared domain types.
 * Keep gameplay tuning out of UI components — everything flows from here.
 */

export const GAME_TITLE = 'APEX CIRCUIT';
export const GAME_SUBTITLE = 'BROWSER RACING SIMULATOR';
export const GAME_VERSION = '1.0.0';

export type GraphicsPreset = 'low' | 'medium' | 'high';
export type Difficulty = 'easy' | 'normal' | 'hard';
export type CameraMode = 'chase' | 'close' | 'hood' | 'cockpit';

export type ScreenId =
  | 'loading'
  | 'menu'
  | 'garage'
  | 'tracks'
  | 'settings'
  | 'about'
  | 'race'
  | 'results';

export interface GraphicsSettings {
  preset: GraphicsPreset;
  pixelRatio: number;
  shadows: boolean;
  shadowMapSize: number;
  treeCount: number;
  smoke: boolean;
  headlights: boolean;
  /** Extra props / grandstand detail. */
  detail: number;
}

export const GRAPHICS_PRESETS: Record<GraphicsPreset, GraphicsSettings> = {
  low: {
    preset: 'low',
    pixelRatio: 1,
    shadows: false,
    shadowMapSize: 512,
    treeCount: 70,
    smoke: false,
    headlights: false,
    detail: 0,
  },
  medium: {
    preset: 'medium',
    pixelRatio: 1.5,
    shadows: true,
    shadowMapSize: 1024,
    treeCount: 150,
    smoke: true,
    headlights: false,
    detail: 1,
  },
  high: {
    preset: 'high',
    pixelRatio: 2,
    shadows: true,
    shadowMapSize: 2048,
    treeCount: 240,
    smoke: true,
    headlights: true,
    detail: 2,
  },
};

export const DIFFICULTY_SETTINGS: Record<
  Difficulty,
  { label: string; speedScale: number; skill: number; rubberBand: number }
> = {
  easy: { label: 'Easy', speedScale: 0.86, skill: 0.55, rubberBand: 0.9 },
  normal: { label: 'Normal', speedScale: 0.95, skill: 0.8, rubberBand: 0.65 },
  hard: { label: 'Hard', speedScale: 1, skill: 1, rubberBand: 0.4 },
};

export const RACE_LAPS = 3;
export const TOTAL_RACERS = 4;
export const CHECKPOINT_COUNT = 6;
/**
 * Safety net for an idle player or a tab left open: the race is classified
 * after ten minutes so results always arrive. Finishing under the limit is
 * unaffected.
 */
export const RACE_TIME_LIMIT_SECONDS = 600;

export const PHYSICS = {
  fixedStep: 1 / 60,
  maxSubSteps: 5,
  gravity: -9.81,
} as const;

export const COLLISION_GROUPS = {
  WORLD: 0x0001,
  CAR: 0x0002,
} as const;

export function interactionGroups(membership: number, filter: number): number {
  return ((membership & 0xffff) << 16) | (filter & 0xffff);
}

export const COLORS = {
  gold: '#d8b25a',
  goldBright: '#f3d98b',
  dark: '#08090c',
  panel: 'rgba(14, 16, 22, 0.88)',
  white: '#f5f3ee',
  red: '#e04646',
  green: '#63d18a',
  blue: '#6ab4ff',
} as const;
