import type { Vehicle } from '../vehicles/Vehicle';
import type { Track } from '../tracks/Track';
import { progressDelta } from '../utils/MathUtils';

export interface LapState {
  id: string;
  lap: number;
  progress: number;
  lastProgress: number;
  totalProgress: number;
  nextCheckpoint: number;
  hintIndex: number;
  lapStartTime: number;
  lastLapTime: number | null;
  bestLap: number | null;
  invalid: boolean;
  invalidUntil: number;
  wrongWay: boolean;
  reverseTime: number;
  offTrack: boolean;
  finished: boolean;
  finishTime: number | null;
  lapCounted: number;
}

export interface LapUpdate {
  checkpoint: boolean;
  lapCompleted: { lap: number; time: number; best: boolean } | null;
  lapInvalid: boolean;
}

function crossedCheckpoint(last: number, now: number, checkpoint: number): boolean {
  if (last === now) return false;
  if (last < now) return checkpoint > last && checkpoint <= now;
  return checkpoint > last || checkpoint <= now;
}

/**
 * Per-racer progress and lap validation. Progress is derived from the closest
 * point on the centreline, so cutting the course cannot fake a lap: every
 * intermediate checkpoint has to be crossed in order.
 */
export class LapManager {
  private track: Track;
  private totalLaps: number;
  private states = new Map<string, LapState>();

  constructor(track: Track, totalLaps: number) {
    this.track = track;
    this.totalLaps = totalLaps;
  }

  register(id: string, progress: number, hintIndex: number, startTime: number): LapState {
    const state: LapState = {
      id,
      lap: 0,
      progress,
      lastProgress: progress,
      totalProgress: progress,
      nextCheckpoint: 1,
      hintIndex,
      lapStartTime: startTime,
      lastLapTime: null,
      bestLap: null,
      invalid: false,
      invalidUntil: 0,
      wrongWay: false,
      reverseTime: 0,
      offTrack: false,
      finished: false,
      finishTime: null,
      lapCounted: 0,
    };
    this.states.set(id, state);
    return state;
  }

  get(id: string): LapState {
    const state = this.states.get(id);
    if (!state) throw new Error(`Unknown racer ${id}`);
    return state;
  }

  update(id: string, vehicle: Vehicle, raceTime: number, dt: number): LapUpdate {
    const state = this.get(id);

    const nearest = this.track.nearest(vehicle.position, state.hintIndex);
    state.hintIndex = nearest.index;
    const now = nearest.progress;
    const last = state.lastProgress;
    const delta = progressDelta(last, now);

    let checkpoint = false;
    let lapCompleted: LapUpdate['lapCompleted'] = null;
    let lapInvalid = false;

    if (delta > 0.00001 && !state.finished) {
      // Intermediate checkpoints must be collected in order.
      while (
        state.nextCheckpoint < this.track.checkpoints.length &&
        crossedCheckpoint(last, now, state.nextCheckpoint / this.track.checkpoints.length)
      ) {
        state.nextCheckpoint += 1;
        checkpoint = true;
      }

      if (crossedCheckpoint(last, now, 0)) {
        if (state.nextCheckpoint >= this.track.checkpoints.length) {
          const lapTime = Math.max(0.001, raceTime - state.lapStartTime);
          state.lap += 1;
          state.lapCounted = state.lap;
          state.lastLapTime = lapTime;
          const isBest = state.bestLap === null || lapTime < state.bestLap;
          if (isBest) state.bestLap = lapTime;
          state.lapStartTime = raceTime;
          state.nextCheckpoint = 1;
          state.invalid = false;
          lapCompleted = { lap: state.lap, time: lapTime, best: isBest };
          if (state.lap >= this.totalLaps) {
            state.finished = true;
            state.finishTime = raceTime;
          }
        } else {
          // Crossing the line without every checkpoint: invalidate the lap.
          // Ignore shuffle crossings in the opening seconds at the grid.
          if (raceTime > 6 || state.lap > 0) {
            state.invalid = true;
            state.invalidUntil = raceTime + 3.5;
            lapInvalid = true;
            state.lapStartTime = raceTime;
          }
          state.nextCheckpoint = 1;
        }
      }
    }

    if (delta < -0.0002) {
      state.reverseTime += dt;
    } else {
      state.reverseTime = Math.max(0, state.reverseTime - dt * 2);
    }
    state.wrongWay = state.reverseTime > 1.1 && Math.abs(vehicle.forwardSpeed) > 2;

    if (state.invalid && raceTime > state.invalidUntil) state.invalid = false;

    state.offTrack = nearest.distance > this.track.config.width / 2 + 2.2;
    state.progress = now;
    state.lastProgress = now;
    state.totalProgress = state.lap + now;

    return { checkpoint, lapCompleted, lapInvalid };
  }

  setHint(id: string, hintIndex: number, progress: number): void {
    const state = this.get(id);
    state.hintIndex = hintIndex;
    state.progress = progress;
    state.lastProgress = progress;
    state.totalProgress = state.lap + progress;
  }

  get totalLapCount(): number {
    return this.totalLaps;
  }
}
