import type { RaceResults } from '../store/GameStore';

export interface GameEvents {
  'race:countdown': { text: string; final: boolean };
  'race:started': void;
  'race:finished': RaceResults;
  'race:lap': { lap: number; time: number; best: boolean; valid: boolean };
  'race:warning': { text: string; tone: 'info' | 'warn' | 'success' };
  'race:position': { position: number };
  'vehicle:collision': { intensity: number };
  'camera:changed': { mode: string };
  'ui:sound': { kind: 'click' | 'back' };
}

type Handler<T> = (payload: T) => void;

/** Minimal strongly typed event bus. */
export class EventBus {
  private listeners = new Map<keyof GameEvents, Set<Handler<never>>>();

  on<K extends keyof GameEvents>(event: K, handler: Handler<GameEvents[K]>): () => void {
    let set = this.listeners.get(event);
    if (!set) {
      set = new Set();
      this.listeners.set(event, set);
    }
    set.add(handler as Handler<never>);
    return () => {
      set?.delete(handler as Handler<never>);
    };
  }

  emit<K extends keyof GameEvents>(
    event: K,
    ...payload: GameEvents[K] extends void ? [] : [GameEvents[K]]
  ): void {
    const set = this.listeners.get(event);
    if (!set) return;
    for (const handler of set) {
      (handler as Handler<GameEvents[K]>)(payload[0] as GameEvents[K]);
    }
  }

  clear(): void {
    this.listeners.clear();
  }
}

export const gameEvents = new EventBus();
