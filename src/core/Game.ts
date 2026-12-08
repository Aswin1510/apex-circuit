import * as THREE from 'three';
import {
  GRAPHICS_PRESETS,
  PHYSICS,
  type CameraMode,
  type Difficulty,
  type GraphicsPreset,
} from '../config/GameConfig';
import { Renderer } from '../rendering/Renderer';
import { EnvironmentMap } from '../rendering/Environment';
import { Sky } from '../rendering/Sky';
import { Lighting } from '../rendering/Lighting';
import { Showroom } from './Showroom';
import { initPhysics, PhysicsWorld } from '../physics/PhysicsWorld';
import { buildTrack } from '../tracks/TrackBuilder';
import { getTrackById } from '../tracks/TrackConfig';
import type { Track } from '../tracks/Track';
import { RaceManager } from '../racing/RaceManager';
import { CameraManager } from '../camera/CameraManager';
import { InputManager } from '../input/InputManager';
import { audioManager } from '../audio/AudioManager';
import { gameEvents } from '../core/EventBus';
import { gameStore } from '../store/GameStore';
import { GameLoop } from './GameLoop';
import { clamp } from '../utils/MathUtils';

export interface RaceOptions {
  trackId: string;
  carId: string;
  difficulty: Difficulty;
  graphics: GraphicsPreset;
}

export type GameMode = 'idle' | 'showroom' | 'race';

/**
 * The non-React game core. React owns menus/HUD; this class owns the WebGL
 * canvas, the fixed-step simulation, scene lifecycle and audio.
 */
class Game {
  readonly input = new InputManager();
  private renderer: Renderer | null = null;
  private environment: EnvironmentMap | null = null;
  private showroom: Showroom | null = null;
  private physics: PhysicsWorld | null = null;
  private track: Track | null = null;
  private sky: Sky | null = null;
  private lighting: Lighting | null = null;
  private race: RaceManager | null = null;
  private cameraManager: CameraManager | null = null;
  private loop = new GameLoop();
  private unsubscribers: Array<() => void> = [];
  private mode: GameMode = 'idle';
  private mounted = false;
  private mounting = false;
  private paused = false;
  private accumulator = 0;
  private lastRaceOptions: RaceOptions | null = null;

  get isMounted(): boolean {
    return this.mounted;
  }

  get currentMode(): GameMode {
    return this.mode;
  }

  async mount(container: HTMLElement): Promise<void> {
    if (this.mounted || this.mounting) return;
    this.mounting = true;

    try {
      gameStore.setLoading(6, 'Initialising physics engine');
      await initPhysics();

      gameStore.setLoading(34, 'Creating WebGL renderer');
      const renderer = new Renderer(container);
      this.renderer = renderer;

      gameStore.setLoading(52, 'Generating studio lighting');
      this.environment = new EnvironmentMap(renderer.renderer);
      this.environment.apply(renderer.scene, 1.0);
      renderer.scene.background = new THREE.Color(0x06070a);

      this.input.attach();
      this.bindActions();
      this.applyAudioSettings();

      const save = gameStore.getState().save;
      const settings = GRAPHICS_PRESETS[save.graphics];
      renderer.applyPreset(settings);

      gameStore.setLoading(74, 'Preparing the showroom');
      this.showroom = new Showroom(renderer.scene, save.carId, settings);
      this.mode = 'showroom';

      gameStore.setLoading(94, 'Warming up the grid');
      this.loop.start(this.tick);

      gameStore.setLoading(100, 'Ready');
      gameStore.setReady(true);
      this.mounted = true;
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      gameStore.setError(`Failed to start the game: ${message}`);
      gameStore.setLoading(0, 'Startup failed');
    } finally {
      this.mounting = false;
    }
  }

  /** Called from the first user gesture so the AudioContext is unlocked. */
  async enter(): Promise<void> {
    try {
      await audioManager.ensureStarted();
      this.applyAudioSettings();
    } catch {
      // Audio is optional; the game is fully playable without it.
    }
  }

  showShowroom(carId: string): void {
    if (!this.renderer) return;
    if (this.race) this.disposeRace();

    const save = gameStore.getState().save;
    const settings = GRAPHICS_PRESETS[save.graphics];
    this.renderer.applyPreset(settings);
    this.renderer.scene.fog = null;
    this.renderer.scene.background = new THREE.Color(0x06070a);
    this.environment?.apply(this.renderer.scene, 1.0);

    if (this.showroom) {
      this.showroom.setCar(carId);
    } else {
      this.showroom = new Showroom(this.renderer.scene, carId, settings);
    }
    this.mode = 'showroom';
    this.paused = false;
    this.accumulator = 0;
    gameStore.setPaused(false);
    gameStore.resetHud();
  }

  startRace(options: RaceOptions): void {
    if (!this.renderer) return;
    this.lastRaceOptions = options;
    this.disposeRace();

    if (this.showroom) {
      this.showroom.dispose();
      this.showroom = null;
    }

    const settings = GRAPHICS_PRESETS[options.graphics];
    const trackConfig = getTrackById(options.trackId);
    const renderer = this.renderer;
    const scene = renderer.scene;

    renderer.applyPreset(settings);
    scene.background = new THREE.Color(trackConfig.theme.skyBottom);
    scene.fog = new THREE.Fog(
      trackConfig.theme.fog,
      trackConfig.theme.fogNear,
      trackConfig.theme.fogFar,
    );
    this.environment?.apply(scene, 0.42);

    const physics = new PhysicsWorld();
    this.physics = physics;
    const track = buildTrack(trackConfig, physics, settings);
    this.track = track;
    scene.add(track.group);

    this.sky = new Sky(trackConfig.theme);
    scene.add(this.sky.group);

    this.lighting = new Lighting(scene, trackConfig.theme);
    this.lighting.applySettings(settings);

    const cameraManager = new CameraManager(renderer.camera);
    this.cameraManager = cameraManager;

    this.race = new RaceManager({
      scene,
      physics,
      track,
      camera: cameraManager,
      input: this.input,
      playerCarId: options.carId,
      difficulty: options.difficulty,
      settings,
    });

    this.mode = 'race';
    this.paused = false;
    this.accumulator = 0;
    this.input.setEnabled(true);
    this.input.clearTouch();
    audioManager.setEngineActive(false);
    gameStore.resetHud();
    gameStore.setResults(null);
    gameStore.setPaused(false);
    gameStore.incrementRaces();
  }

  restartRace(): void {
    if (!this.lastRaceOptions) return;
    const save = gameStore.getState().save;
    this.startRace({
      ...this.lastRaceOptions,
      carId: save.carId,
      difficulty: save.difficulty,
      graphics: save.graphics,
    });
  }

  exitRace(carId: string): void {
    this.disposeRace();
    gameStore.setResults(null);
    this.showShowroom(carId);
  }

  togglePause(): void {
    if (this.mode !== 'race' || !this.race || this.race.isFinished) return;
    this.paused = !this.paused;
    this.accumulator = 0;
    this.input.clearTouch();
    gameStore.setPaused(this.paused);
    audioManager.playClick();
  }

  setPaused(paused: boolean): void {
    if (this.mode !== 'race' || !this.race || this.race.isFinished) return;
    this.paused = paused;
    this.accumulator = 0;
    gameStore.setPaused(paused);
  }

  cycleCamera(): CameraMode | null {
    if (this.mode !== 'race' || !this.cameraManager) return null;
    const mode = this.cameraManager.cycle();
    gameStore.setCamera(mode);
    gameStore.toast(`Camera: ${mode.toUpperCase()}`, 'info');
    audioManager.playClick();
    return mode;
  }

  setCameraMode(mode: CameraMode): void {
    gameStore.setCamera(mode);
    this.cameraManager?.setMode(mode);
    audioManager.playClick();
  }

  resetCar(): void {
    if (this.mode !== 'race' || !this.race) return;
    this.race.resetPlayer();
    audioManager.playClick();
  }

  setGraphics(preset: GraphicsPreset): void {
    gameStore.setGraphics(preset);
    const settings = GRAPHICS_PRESETS[preset];
    this.renderer?.applyPreset(settings);
    this.lighting?.applySettings(settings);
    this.race?.setGraphics(settings);

    if (this.mode === 'showroom' && this.renderer) {
      const carId = gameStore.getState().save.carId;
      this.showroom?.dispose();
      this.showroom = new Showroom(this.renderer.scene, carId, settings);
    }
  }

  setDifficulty(difficulty: Difficulty): void {
    gameStore.setDifficulty(difficulty);
    audioManager.playClick();
  }

  setVolume(volume: number): void {
    const clamped = clamp(volume, 0, 1);
    gameStore.setVolume(clamped);
    audioManager.setVolume(clamped);
  }

  setMuted(muted: boolean): void {
    gameStore.setMuted(muted);
    audioManager.setMuted(muted);
    gameStore.toast(muted ? 'Audio muted' : 'Audio enabled', 'info');
  }

  toggleMuted(): void {
    this.setMuted(!gameStore.getState().save.muted);
  }

  applyAudioSettings(): void {
    const save = gameStore.getState().save;
    audioManager.setVolume(save.volume);
    audioManager.setMuted(save.muted);
  }

  /** Called from a settings toggle; the next race picks up tree/shadow detail. */
  getGraphicsPreset(): GraphicsPreset {
    return gameStore.getState().save.graphics;
  }

  private bindActions(): void {
    this.unsubscribers.push(
      this.input.onAction('pause', () => this.togglePause()),
      this.input.onAction('camera', () => {
        if (this.mode === 'race') this.cycleCamera();
      }),
      this.input.onAction('reset', () => this.resetCar()),
      this.input.onAction('mute', () => this.toggleMuted()),
    );

    this.unsubscribers.push(
      gameEvents.on('race:finished', (results) => {
        gameStore.setResults(results);
        gameStore.setScreen('results');
        this.paused = false;
        gameStore.setPaused(false);
        this.input.clearTouch();
        gameStore.toast('Chequered flag — results are in', 'success');
      }),
      gameEvents.on('race:warning', ({ text, tone }) => {
        gameStore.toast(text, tone);
      }),
      gameEvents.on('vehicle:collision', ({ intensity }) => {
        audioManager.playCollision(intensity);
        this.cameraManager?.addShake(clamp(intensity * 0.65, 0.05, 0.7));
      }),
      gameEvents.on('ui:sound', ({ kind }) => {
        if (kind === 'click') audioManager.playClick();
        else audioManager.playBack();
      }),
      gameEvents.on('race:lap', () => {
        this.cameraManager?.addShake(0.04);
      }),
    );
  }

  private disposeRace(): void {
    if (this.race) {
      this.race.dispose();
      this.race = null;
    }
    if (this.track) {
      this.renderer?.scene.remove(this.track.group);
      this.track.dispose();
      this.track = null;
    }
    if (this.sky) {
      this.renderer?.scene.remove(this.sky.group);
      this.sky.dispose();
      this.sky = null;
    }
    this.lighting?.dispose();
    this.lighting = null;
    this.physics?.dispose();
    this.physics = null;
    this.cameraManager = null;
    if (this.renderer) this.renderer.scene.fog = null;
    audioManager.setEngineActive(false);
    gameStore.setPaused(false);
    if (this.mode === 'race') this.mode = 'idle';
  }

  private tick = (dt: number): void => {
    const renderer = this.renderer;
    if (!renderer) return;

    if (this.mode === 'showroom' && this.showroom) {
      this.showroom.update(renderer.camera, dt);
    } else if (this.mode === 'race' && this.race) {
      if (!this.paused && !this.race.isFinished) {
        this.accumulator = Math.min(
          this.accumulator + dt,
          PHYSICS.fixedStep * PHYSICS.maxSubSteps,
        );
        let steps = 0;
        while (
          this.accumulator >= PHYSICS.fixedStep &&
          steps < PHYSICS.maxSubSteps
        ) {
          this.race.fixedUpdate(PHYSICS.fixedStep);
          this.accumulator -= PHYSICS.fixedStep;
          steps++;
        }
      }

      if (!this.paused) {
        this.race.frameUpdate(dt);
      }

      this.sky?.update(renderer.camera.position);
      this.lighting?.update(this.race.playerVehicle.position);
    }

    renderer.render();
  };
}

export const game = new Game();

// Dev-only handle for profiling and automated browser checks.
if (import.meta.env.DEV) {
  (window as unknown as { __apex?: Game }).__apex = game;
}
