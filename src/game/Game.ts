/**
 * A running game session: owns the 3D scene, the world, the player and all
 * gameplay systems. Created by the App when a game is started or loaded and
 * disposed when returning to the menu.
 */
import * as THREE from 'three';
import type { Renderer } from '../render/Renderer';
import { Environment } from '../render/Environment';
import { Water, waveHeight } from '../render/Water';
import { CollisionWorld } from './physics';
import { PlayerController } from './PlayerController';
import type { Input } from '../input/Input';
import type { GameStateData } from '../state/GameState';
import type { Settings } from '../core/Settings';
import { tideLevel, gameSecondsPerRealSecond } from './time';
import { buildTestArena } from './testArena';
import { Hud } from '../ui/Hud';
import { EventBus } from '../core/EventBus';

export interface GameEvents {
  saveRequested: { slot: string; label: string };
  zoneChanged: { zone: string };
}

export class Game {
  readonly scene = new THREE.Scene();
  readonly camera: THREE.PerspectiveCamera;
  readonly env: Environment;
  readonly water: Water;
  readonly collision = new CollisionWorld();
  readonly player: PlayerController;
  readonly events = new EventBus<GameEvents>();
  hud: Hud | null = null;
  /** Real seconds since session start (drives shaders). */
  realTime = 0;
  /** Attract mode = main-menu background: no player control, orbiting camera. */
  attract = false;
  waterLevel = 0;

  constructor(
    private renderer: Renderer,
    private input: Input,
    public state: GameStateData,
    private settings: Settings,
    uiRoot: HTMLElement | null,
  ) {
    this.camera = new THREE.PerspectiveCamera(settings.fov, renderer.aspect, 0.08, renderer.preset.drawDistance + 300);
    this.env = new Environment(this.scene);
    this.env.setShadowMapSize(renderer.preset.shadowMapSize);
    this.water = new Water(renderer.preset.waterSegments);
    this.scene.add(this.water.mesh);
    buildTestArena(this.scene, this.collision);
    this.player = new PlayerController(this.collision);
    const p = state.player;
    this.player.setPosition(p.pos[0], p.pos[1], p.pos[2]);
    this.player.yaw = p.yaw;
    this.player.pitch = p.pitch;
    if (uiRoot) this.hud = new Hud(uiRoot);
  }

  /** Fixed-step simulation. */
  update(dt: number): void {
    const s = this.state;
    s.world.time += dt * gameSecondsPerRealSecond(this.settings.dayLengthMin);
    s.stats.playtime += dt;
    this.waterLevel = tideLevel(s.world.time);
    const b = this.player.body;
    const surf = this.waterLevel + waveHeight(b.x, b.z, this.realTime, 1 + this.env.storm * 1.6);
    if (!this.attract) this.player.update(this.input, dt, surf);
    // Mirror into serialisable state.
    s.player.pos = [b.x, b.y, b.z];
    s.player.yaw = this.player.yaw;
    s.player.pitch = this.player.pitch;
  }

  render(frameDt: number): void {
    this.realTime += frameDt;
    const cam = this.camera;
    if (this.attract) {
      const a = this.realTime * 0.03;
      cam.position.set(Math.cos(a) * 70, 22 + Math.sin(a * 0.7) * 3, Math.sin(a) * 70);
      cam.lookAt(0, 8, 0);
    } else {
      const p = this.player;
      const bob = Math.sin(p.bobPhase * 2) * 0.045 * p.bobAmp;
      const sway = Math.cos(p.bobPhase) * 0.03 * p.bobAmp;
      cam.position.set(p.body.x, p.eyeY + bob - p.landDip, p.body.z);
      cam.rotation.set(p.pitch, p.yaw, sway * 0.3, 'YXZ');
      const targetFov = this.settings.fov * (p.sprinting ? 1.08 : 1) * (p.aiming ? 0.8 : 1);
      cam.fov += (targetFov - cam.fov) * Math.min(1, frameDt * 10);
      cam.updateProjectionMatrix();
    }
    this.env.underwater = cam.position.y < this.waterLevel + waveHeight(cam.position.x, cam.position.z, this.realTime, 1) - 0.02;
    this.env.update(this.state.world.time, cam, this.water, this.realTime);
    this.water.follow(cam.position.x, cam.position.z, this.waterLevel);
    const b = this.player.body;
    this.water.setFoamPoint(0, b.x, b.z, this.player.mode === 'swim' ? 1.6 : 0);
    this.renderer.render(this.scene, cam);
  }

  resize(aspect: number): void {
    this.camera.aspect = aspect;
    this.camera.updateProjectionMatrix();
  }

  applySettings(s: Settings): void {
    this.settings = s;
    this.camera.far = this.renderer.preset.drawDistance + 300;
    this.env.setShadowMapSize(this.renderer.preset.shadowMapSize);
    this.camera.updateProjectionMatrix();
  }

  dispose(): void {
    this.hud?.remove();
    this.events.clear();
    this.scene.traverse((o) => {
      const m = o as THREE.Mesh;
      m.geometry?.dispose();
      const mat = m.material as THREE.Material | THREE.Material[] | undefined;
      if (Array.isArray(mat)) mat.forEach((x) => x.dispose());
      else mat?.dispose();
    });
  }
}
