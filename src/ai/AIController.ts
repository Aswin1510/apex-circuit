import type { Vehicle } from '../vehicles/Vehicle';
import type { Track } from '../tracks/Track';
import type { DriveControls } from '../input/InputManager';
import type { LapState } from '../racing/LapManager';
import type { Difficulty } from '../config/GameConfig';
import { DIFFICULTY_SETTINGS } from '../config/GameConfig';
import { clamp, wrapAngle } from '../utils/MathUtils';

export interface AIProfile {
  name: string;
  lineOffset: number;
  phase: number;
  aggression: number;
}

/**
 * AI driver that produces the exact same controls a human would: steering,
 * throttle and brake. It drives the shared Vehicle physics, so opponents can
 * spin, collide, run wide and recover just like the player.
 */
export class AIController {
  private vehicle: Vehicle;
  private track: Track;
  private profile: AIProfile;
  private difficulty: Difficulty;
  private stuckTime = 0;
  private offTrackTime = 0;
  private overtakeOffset = 0;
  private recoverCooldown = 0;
  private wobble = 0;
  onRecover?: () => void;

  constructor(vehicle: Vehicle, track: Track, profile: AIProfile, difficulty: Difficulty) {
    this.vehicle = vehicle;
    this.track = track;
    this.profile = profile;
    this.difficulty = difficulty;
  }

  update(
    dt: number,
    state: LapState,
    racers: Array<{ vehicle: Vehicle; state: LapState }>,
    playerProgress: number,
  ): DriveControls {
    const settings = DIFFICULTY_SETTINGS[this.difficulty];
    const car = this.vehicle.car;
    const progress = state.progress;
    const speed = Math.abs(this.vehicle.forwardSpeed);
    const position = this.vehicle.position;
    const forward = this.vehicle.forward;
    const right = this.vehicle.right;
    const yaw = Math.atan2(forward.x, forward.z);

    // Rubber banding keeps the pack close without making the AI feel scripted.
    const gap = playerProgress - state.totalProgress;
    const band = gap > 0.012 ? 1 + settings.rubberBand * 0.05 : gap < -0.02 ? 1 - settings.rubberBand * 0.03 : 1;

    // ---- Overtake / avoid the car directly ahead ----
    let desiredOvertake = 0;
    for (const other of racers) {
      if (other.vehicle === this.vehicle) continue;
      const offset = other.vehicle.position.clone().sub(position);
      const ahead = offset.dot(forward);
      const lateral = offset.dot(right);
      if (ahead > 0 && ahead < 26 && Math.abs(lateral) < 3.4) {
        desiredOvertake = lateral >= 0 ? -3.1 : 3.1;
        break;
      }
    }
    this.overtakeOffset += (desiredOvertake - this.overtakeOffset) * Math.min(1, dt * 2.5);

    const racingLine =
      this.profile.lineOffset + Math.sin(progress * Math.PI * 4 + this.profile.phase) * 1.3;
    const maxOffset = this.track.config.width * 0.5 - 2.1;
    const offset = clamp(racingLine + this.overtakeOffset, -maxOffset, maxOffset);

    const lookahead = clamp(11 + speed * 0.7, 11, 58);
    const targetProgress = progress + lookahead / this.track.length;
    const targetSample = this.track.sampleAtProgress(targetProgress);
    const targetPoint = targetSample.position.clone().addScaledVector(targetSample.right, offset);
    const dx = targetPoint.x - position.x;
    const dz = targetPoint.z - position.z;
    const desiredYaw = Math.atan2(dx, dz);
    let angleError = wrapAngle(desiredYaw - yaw);

    this.wobble += dt;
    const skillNoise = (1 - settings.skill) * Math.sin(this.wobble * 2.1 + this.profile.phase) * 0.08;
    angleError += skillNoise;

    // Player control convention: +1 is "steer right", which in the physics
    // controller (STEER_SIGN = -1) decreases the heading yaw. A positive
    // angleError means the target is to the left, so the sign is inverted.
    let steer = clamp(-angleError * (1.65 + settings.skill * 0.5), -1, 1);

    // ---- Corner speed target ----
    const curvatureAhead = this.track.curvatureAhead(progress, 30 + speed * 2.4);
    const lateralCapacity = 12.5 + car.physics.frictionSlip * 0.55;
    const cornerSpeed = Math.sqrt(lateralCapacity / Math.max(0.0018, curvatureAhead));
    const maxSpeed = (car.physics.maxSpeedKmh / 3.6) * 0.96;
    let targetSpeed = Math.min(maxSpeed, cornerSpeed * (0.82 + settings.skill * 0.22)) * band;

    // Braking anticipation for a corner just beyond the current lookahead.
    const farCurvature = this.track.curvatureAhead(progress, 70 + speed * 3.5);
    const farCornerSpeed =
      Math.sqrt(lateralCapacity / Math.max(0.0016, farCurvature)) * (0.78 + settings.skill * 0.2);
    if (speed > farCornerSpeed + 6) {
      targetSpeed = Math.min(targetSpeed, farCornerSpeed + (speed - farCornerSpeed) * 0.55);
    }

    let throttle = 0;
    let brake = 0;
    if (speed > targetSpeed + 1.2) {
      brake = clamp((speed - targetSpeed) / 10, 0.25, 1);
      throttle = 0;
    } else {
      throttle = clamp((targetSpeed - speed) / 5 + 0.32, 0, 1);
      if (settings.skill < 0.7 && Math.random() < dt * 0.25) throttle *= 0.6;
    }

    // ---- Recovery ----
    this.recoverCooldown = Math.max(0, this.recoverCooldown - dt);
    const stuck = speed < 1.4 && throttle > 0.45;
    this.stuckTime = stuck ? this.stuckTime + dt : Math.max(0, this.stuckTime - dt * 2);
    this.offTrackTime = state.offTrack ? this.offTrackTime + dt : 0;

    if (this.recoverCooldown <= 0 && (this.stuckTime > 2.6 || this.offTrackTime > 3.5)) {
      this.stuckTime = 0;
      this.offTrackTime = 0;
      this.recoverCooldown = 3;
      this.onRecover?.();
      throttle = 0;
      brake = 1;
      steer = 0;
    }

    return {
      throttle,
      brake,
      steer: Number.isFinite(steer) ? steer : 0,
      handbrake: false,
    };
  }
}
