import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { soundEngine } from './audio';
import {
  createGrubRig,
  createKaiRig,
  createShopBoyRig,
  HumanoidRig,
  setRigFlash,
  updateCrowdAnimation,
  updateGrubAnimation,
  updateKaiAnimation,
  updateShopBoyAnimation,
} from './characters';
import {
  BEAT2_LAYOUT,
  BEAT3_LAYOUT,
  BEAT4_LAYOUT,
  BEAT5_LAYOUT,
  BEAT6_LAYOUT,
  BEAT7_LAYOUT,
  BEAT_TITLES,
  CrowdZoneDef,
  ObstacleDef,
} from './levelData';
import {
  CheckpointBeat,
  EngineCallbacks,
  GrubAnimState,
  HudSnapshot,
  KaiAnimState,
  MissionTuning,
  PlayBeat,
  ShopBoyAnimState,
  SpeechBanner,
} from './types';
import { buildBeatWorld, disposeBeatWorld, ParticlePool, WorldRefs } from './worldBuilder';

interface ShopBoyEntity {
  id: number;
  rig: HumanoidRig;
  x: number;
  vx: number;
  hp: number;
  state: ShopBoyAnimState;
  stateTimer: number;
  attackCooldown: number;
  active: boolean;
  spawnDelay: number;
  hasHitThisSwing: boolean;
  flashTimer: number;
}

export interface InputState {
  left: boolean;
  right: boolean;
  up: boolean;
  down: boolean;
  interact: boolean;
  jumpBuffered: number;
  slideBuffered: number;
  attackBuffered: number;
  interactJustPressed: boolean;
}

export class BhookGameEngine {
  private container: HTMLElement;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private isSoftwareGl: boolean;
  private maxAnisotropy: number;

  private keyLight: THREE.DirectionalLight;
  private hemiLight: THREE.HemisphereLight;
  private rimLight: THREE.DirectionalLight;

  private kaiRig: HumanoidRig;
  private grubRig: HumanoidRig;
  private shopBoys: ShopBoyEntity[] = [];
  private worldRefs: WorldRefs | null = null;
  private particles: ParticlePool;

  private callbacks: EngineCallbacks;
  private tuning: MissionTuning;

  private mode: 'showcase' | 'playing' | 'paused' = 'showcase';
  private beat: PlayBeat = 2;
  private checkpointBeat: CheckpointBeat = 2;

  // Player state
  private kaiX = 0.6;
  private kaiY = 0;
  private kaiVx = 0;
  private kaiVy = 0;
  private kaiFacingRight = true;
  private kaiGrounded = true;
  private coyoteTimer = 0;
  private slideTimer = 0;
  private dodgeTimer = 0;
  private invulnTimer = 0;
  private hitFlashTimer = 0;
  private kaiAnim: KaiAnimState = 'idle';
  private kaiAnimTime = 0;
  private hasRotis = false;
  private stepTimer = 0;

  // Combat combo state (Beat 4)
  private comboStep = 0;
  private attackTimer = 0;
  private attackHitDealt = false;
  private comboResetTimer = 0;

  // Ladder / Roof state (Beat 5)
  private climbingLadder = false;
  private onRoof = false;

  // Beat 2 stealth state
  private grubWatching = false;
  private grubCycleTimer = 3.2;
  private grubTurnTelegraph = 0;
  private beat2CaughtTransition = 0;
  private beat2Spotted = false;

  // Beat 6 puzzle state
  private crateX = BEAT6_LAYOUT.crateStartX;
  private puzzleTimeLeft = 40;
  private ropePulled = false;
  private cratePushSoundTimer = 0;

  // Chase / stats state
  private hearts = 3;
  private heartsLost = 0;
  private nazar = 20;
  private peakNazar = 0;
  private grubGap = 110;
  private grubAnim: GrubAnimState = 'idle_talk';
  private hitObstacles = new Set<string>();
  private inCrowd = false;
  private isHidden = false;
  private endingLocked = false;

  // Camera & feel
  private camX = 5;
  private camY = 3.0;
  private camZ = 12.2;
  private shakeTime = 0;
  private shakeMag = 0;
  private hitStopTimer = 0;
  private elapsed = 0;
  private hudEmitTimer = 0;

  // Narrative speech banner
  private speech: SpeechBanner | null = null;
  private speechTimer = 0;

  // Loop management
  private frameId = 0;
  private lastTs = 0;
  private disposed = false;

  public input: InputState = {
    left: false,
    right: false,
    up: false,
    down: false,
    interact: false,
    jumpBuffered: 0,
    slideBuffered: 0,
    attackBuffered: 0,
    interactJustPressed: false,
  };

  constructor(container: HTMLElement, tuning: MissionTuning, callbacks: EngineCallbacks) {
    this.container = container;
    this.tuning = { ...tuning };
    this.callbacks = callbacks;

    this.isSoftwareGl = (() => {
      const gl = document.createElement('canvas').getContext('webgl2');
      if (!gl) return true;
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
      const gpu = String(gl.getParameter(param));
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    })();

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    this.maxAnisotropy = this.renderer.capabilities.getMaxAnisotropy();

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;
    this.renderer.setSize(width, height);
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x281c17);
    this.scene.fog = new THREE.Fog(0xd8a87b, 26, 76);

    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    this.camera = new THREE.PerspectiveCamera(42, width / height, 0.2, 120);
    this.camera.position.set(6, 3.0, 12.2);

    // 3-point warm Ashpur sunrise rig
    this.hemiLight = new THREE.HemisphereLight(0xa3c9e8, 0x5c3e2b, 0.95);
    this.scene.add(this.hemiLight);

    this.keyLight = new THREE.DirectionalLight(0xffe1b0, 1.55);
    this.keyLight.position.set(14, 22, 14);
    this.keyLight.castShadow = !this.isSoftwareGl;
    this.keyLight.shadow.mapSize.set(1024, 1024);
    this.keyLight.shadow.camera.near = 2;
    this.keyLight.shadow.camera.far = 65;
    this.keyLight.shadow.camera.left = -22;
    this.keyLight.shadow.camera.right = 22;
    this.keyLight.shadow.camera.top = 18;
    this.keyLight.shadow.camera.bottom = -10;
    this.keyLight.shadow.bias = -0.0005;
    this.keyLight.shadow.normalBias = 0.02;
    this.scene.add(this.keyLight);
    this.scene.add(this.keyLight.target);

    this.rimLight = new THREE.DirectionalLight(0xffb470, 0.72);
    this.rimLight.position.set(-10, 8, -12);
    this.scene.add(this.rimLight);

    // Core hero rigs
    this.kaiRig = createKaiRig();
    this.grubRig = createGrubRig();
    this.scene.add(this.kaiRig.root);
    this.scene.add(this.grubRig.root);

    this.particles = new ParticlePool(this.scene, 56);

    // Load Beat 2 world immediately as live atmospheric Title Screen backdrop!
    this.loadBeat(2, true);

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    window.addEventListener('resize', this.handleResize);
    this.renderer.domElement.addEventListener('webglcontextlost', this.handleContextLost, false);

    this.lastTs = performance.now();
    this.startLoop();
  }

  private handleContextLost = (e: Event): void => {
    e.preventDefault();
  };

  private handleResize = (): void => {
    if (this.disposed) return;
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  };

  setTuning(tuning: MissionTuning): void {
    this.tuning = { ...tuning };
  }

  setPaused(paused: boolean): void {
    if (this.mode === 'showcase') return;
    this.mode = paused ? 'paused' : 'playing';
  }

  enterShowcaseMode(): void {
    this.mode = 'showcase';
    this.clearInput();
    this.loadBeat(2, true);
  }

  startNewMission(): void {
    this.hearts = this.tuning.maxHearts;
    this.heartsLost = 0;
    this.nazar = this.tuning.nazarStealthStart;
    this.peakNazar = 0;
    this.grubGap = this.tuning.grubGapStart;
    this.hasRotis = false;
    this.checkpointBeat = 2;
    this.endingLocked = false;
    this.mode = 'playing';
    this.loadBeat(2, false);
  }

  restartFromCheckpoint(beatOverride?: CheckpointBeat): void {
    const target = beatOverride ?? this.checkpointBeat;
    this.hearts = this.tuning.maxHearts;
    this.endingLocked = false;
    this.mode = 'playing';
    if (target === 2) {
      this.hasRotis = false;
      this.nazar = this.tuning.nazarStealthStart;
      this.grubGap = this.tuning.grubGapStart;
    } else {
      this.hasRotis = true;
      if (target === 7 && this.nazar >= 50) {
        // Give player a fair shot to duck into the tea stall crowd in Beat 7!
        this.nazar = 48;
      } else if (this.nazar > 65) {
        this.nazar = 45;
      }
      this.grubGap = Math.max(85, this.tuning.grubGapStart - 15);
    }
    this.checkpointBeat = target;
    this.loadBeat(target, false);
  }

  clearInput(): void {
    this.input.left = false;
    this.input.right = false;
    this.input.up = false;
    this.input.down = false;
    this.input.interact = false;
    this.input.jumpBuffered = 0;
    this.input.slideBuffered = 0;
    this.input.attackBuffered = 0;
    this.input.interactJustPressed = false;
  }

  triggerJump(): void {
    this.input.jumpBuffered = 0.16;
  }

  triggerSlideOrDodge(): void {
    this.input.slideBuffered = 0.16;
  }

  triggerAttack(): void {
    this.input.attackBuffered = 0.22;
  }

  triggerInteract(): void {
    this.input.interactJustPressed = true;
  }

  private clearShopBoys(): void {
    for (const sb of this.shopBoys) {
      this.scene.remove(sb.rig.root);
    }
    this.shopBoys = [];
  }

  private loadBeat(beat: PlayBeat, isShowcase: boolean): void {
    this.beat = beat;
    this.clearShopBoys();
    disposeBeatWorld(this.scene, this.worldRefs);
    this.worldRefs = buildBeatWorld(this.scene, beat, this.maxAnisotropy);

    // Update lighting & fog atmosphere per beat
    this.hemiLight.intensity = beat === 4 || beat === 6 ? 1.6 : 0.95;
    if (beat === 4 || beat === 6) {
      this.scene.fog = new THREE.Fog(0x4c4246, 18, 56);
      this.keyLight.color.setHex(0xebd2b5);
      this.keyLight.intensity = 2.0;
      this.hemiLight.color.setHex(0x9fb0c8);
    } else if (beat === 7) {
      this.scene.fog = new THREE.Fog(0xc48266, 22, 68);
      this.keyLight.color.setHex(0xffbe7d);
      this.keyLight.intensity = 1.45;
      this.hemiLight.color.setHex(0x8c7ca8);
    } else {
      this.scene.fog = new THREE.Fog(0xd8a87b, 26, 76);
      this.keyLight.color.setHex(0xffe1b0);
      this.keyLight.intensity = 1.55;
      this.hemiLight.color.setHex(0xa3c9e8);
    }

    this.hitObstacles.clear();
    this.kaiY = 0;
    this.kaiVx = 0;
    this.kaiVy = 0;
    this.kaiGrounded = true;
    this.kaiFacingRight = true;
    this.slideTimer = 0;
    this.dodgeTimer = 0;
    this.invulnTimer = 0;
    this.hitFlashTimer = 0;
    this.climbingLadder = false;
    this.onRoof = false;
    this.comboStep = 0;
    this.attackTimer = 0;
    this.inCrowd = false;
    this.isHidden = false;
    this.speech = null;
    this.speechTimer = 0;

    if (beat === 2) {
      this.kaiX = isShowcase ? 4.0 : BEAT2_LAYOUT.startX;
      this.kaiAnim = isShowcase ? 'hide_crouch' : 'idle';
      this.hasRotis = false;
      this.grubWatching = false;
      this.grubCycleTimer = 4.2;
      this.grubTurnTelegraph = 0;
      this.beat2CaughtTransition = 0;
      this.beat2Spotted = false;
      this.grubRig.root.visible = true;
      this.grubRig.root.position.set(BEAT2_LAYOUT.stallX + 0.65, 0, -0.5);
      this.grubAnim = 'idle_talk';
      if (this.grubRig.eyeIndicator) this.grubRig.eyeIndicator.group.visible = !isShowcase;
      this.camX = isShowcase ? 7.6 : 4.6;
      this.camY = 2.85;
      this.camZ = 11.4;
      if (!isShowcase) {
        soundEngine.setMusic('none');
        soundEngine.setAmbience('bazaar_day');
      }
    } else if (beat === 3) {
      this.kaiX = 2.0;
      this.hasRotis = true;
      this.grubRig.root.visible = true;
      if (this.grubRig.eyeIndicator) this.grubRig.eyeIndicator.group.visible = false;
      this.grubAnim = 'run';
      this.camX = 6.2;
      this.camY = 3.0;
      this.camZ = 12.2;
      this.checkpointBeat = 3;
      this.callbacks.onCheckpointReached(3);
      soundEngine.setMusic('chase');
      soundEngine.setAmbience('bazaar_day');
    } else if (beat === 4) {
      this.kaiX = BEAT4_LAYOUT.kaiStartX;
      this.hasRotis = true;
      this.grubRig.root.visible = false;
      this.checkpointBeat = 4;
      this.callbacks.onCheckpointReached(4);

      const sb1 = createShopBoyRig(0);
      sb1.root.position.set(BEAT4_LAYOUT.shopBoy1X, 0, 0);
      this.scene.add(sb1.root);

      const sb2 = createShopBoyRig(1);
      sb2.root.position.set(-2.5, 0, 0);
      sb2.root.visible = false;
      this.scene.add(sb2.root);

      this.shopBoys = [
        {
          id: 1,
          rig: sb1,
          x: BEAT4_LAYOUT.shopBoy1X,
          vx: 0,
          hp: 3,
          state: 'walk',
          stateTimer: 0,
          attackCooldown: 1.0,
          active: true,
          spawnDelay: 0,
          hasHitThisSwing: false,
          flashTimer: 0,
        },
        {
          id: 2,
          rig: sb2,
          x: BEAT4_LAYOUT.shopBoy2X,
          vx: 0,
          hp: 3,
          state: 'idle',
          stateTimer: 0,
          attackCooldown: 1.1,
          active: false,
          spawnDelay: BEAT4_LAYOUT.shopBoy2Delay,
          hasHitThisSwing: false,
          flashTimer: 0,
        },
      ];
      this.showSpeech('Shop Boy', 'shopboy_smug', 'Where do you think you\'re going?', 2.8);
      soundEngine.playSfx('vo_shopboy_taunt');
      soundEngine.setMusic('fight');
      soundEngine.setAmbience('alley');
      this.camX = 6.5;
      this.camY = 2.75;
      this.camZ = 11.2;
    } else if (beat === 5) {
      this.kaiX = 2.0;
      this.hasRotis = true;
      this.grubRig.root.visible = true;
      if (this.grubRig.eyeIndicator) this.grubRig.eyeIndicator.group.visible = false;
      this.grubAnim = 'run';
      this.checkpointBeat = 5;
      this.callbacks.onCheckpointReached(5);
      soundEngine.setMusic('chase');
      soundEngine.setAmbience('bazaar_day');
      this.camX = 6.2;
      this.camY = 3.2;
      this.camZ = 12.6;
    } else if (beat === 6) {
      this.kaiX = BEAT6_LAYOUT.kaiStartX;
      this.crateX = BEAT6_LAYOUT.crateStartX;
      this.puzzleTimeLeft = this.tuning.puzzleTimerSeconds;
      this.ropePulled = false;
      this.hasRotis = true;
      this.grubRig.root.visible = false;
      this.checkpointBeat = 6;
      this.callbacks.onCheckpointReached(6);
      soundEngine.setMusic('chase');
      soundEngine.setAmbience('alley');
      this.camX = 6.8;
      this.camY = 3.1;
      this.camZ = 12.4;
    } else if (beat === 7) {
      this.kaiX = 2.0;
      this.hasRotis = true;
      this.grubRig.root.visible = true;
      if (this.grubRig.eyeIndicator) this.grubRig.eyeIndicator.group.visible = false;
      this.grubAnim = 'run';
      this.checkpointBeat = 7;
      this.callbacks.onCheckpointReached(7);
      soundEngine.setMusic('chase');
      soundEngine.setAmbience('bazaar_day');
      this.camX = 6.2;
      this.camY = 3.0;
      this.camZ = 12.2;
    }

    this.kaiRig.root.position.set(this.kaiX, this.kaiY, 0);
    this.emitHud();
  }

  private showSpeech(speaker: string, portrait: SpeechBanner['portrait'], text: string, duration = 2.6): void {
    this.speech = { speaker, portrait, text };
    this.speechTimer = duration;
  }

  private triggerShake(mag: number, duration: number): void {
    this.shakeMag = Math.max(this.shakeMag, mag);
    this.shakeTime = Math.max(this.shakeTime, duration);
  }

  private takeDamage(gapPenalty: number): void {
    if (this.invulnTimer > 0 || this.endingLocked) return;
    this.hearts = Math.max(0, this.hearts - 1);
    this.heartsLost += 1;
    this.grubGap = Math.max(0, this.grubGap - gapPenalty);
    this.invulnTimer = 1.05;
    this.hitFlashTimer = 0.28;
    this.hitStopTimer = this.tuning.hitStopSeconds;
    this.triggerShake(0.32, 0.25);
    soundEngine.playSfx('sfx_hit');
    soundEngine.playSfx('sfx_heart_lost');
    this.particles.burst(this.kaiX, this.kaiY + 0.9, 0.2, 10, 0xf2c078, 3.6, 3.8, 1.1);

    if (this.hearts <= 0 || this.grubGap <= 0) {
      this.triggerEnding('caught');
    }
  }

  private triggerEnding(ending: 'caught' | 'followed' | 'happy'): void {
    if (this.endingLocked) return;
    this.endingLocked = true;
    this.mode = 'paused';
    this.clearInput();
    this.callbacks.onEndingTriggered(ending, {
      heartsLost: this.heartsLost,
      peakNazar: Math.round(this.peakNazar),
      finalNazar: Math.round(this.nazar),
    });
  }

  private updateShowcase(dt: number): void {
    this.elapsed += dt;
    const t = this.elapsed;
    this.camX = 7.4 + Math.sin(t * 0.25) * 1.8;
    this.camY = 2.85 + Math.sin(t * 0.4) * 0.14;
    this.camZ = 11.2;

    this.kaiRig.root.position.set(4.0, 0, 0);
    updateKaiAnimation(this.kaiRig, 'hide_crouch', 0, t, dt, true, false);

    this.grubRig.root.position.set(BEAT2_LAYOUT.stallX + 0.65, 0, -0.5);
    updateGrubAnimation(this.grubRig, 'idle_talk', 0, t, dt, false);

    this.updateAmbientProps(dt);
    this.applyCameraAndLights(dt);
  }

  private updateAmbientProps(dt: number): void {
    if (!this.worldRefs) return;
    const t = this.elapsed;
    for (const c of this.worldRefs.crowds) {
      updateCrowdAnimation(c.rig, t, c.phase);
    }
    for (const cl of this.worldRefs.cloths) {
      cl.mesh.rotation.z = Math.sin(t * 3.1 + cl.phase) * 0.14;
      cl.mesh.rotation.x = Math.cos(t * 2.2 + cl.phase) * 0.06;
    }
    for (const ch of this.worldRefs.chickens) {
      if (ch.flutterTimer > 0) {
        ch.flutterTimer -= dt;
        ch.chickenGroup.position.y = Math.abs(Math.sin(t * 28)) * 0.34;
        ch.chickenGroup.rotation.y = Math.sin(t * 18) * 0.5;
      } else {
        ch.chickenGroup.position.y = Math.abs(Math.sin(t * 4.5)) * 0.04;
      }
    }
    if (this.worldRefs.catTail) {
      this.worldRefs.catTail.rotation.z = Math.sin(t * 3.8) * 0.32;
    }
    if (this.worldRefs.homeDoorGlow) {
      this.worldRefs.homeDoorGlow.intensity = 7.5 + Math.sin(t * 5.2) * 1.2;
    }
  }

  private updateBeat2Stealth(dt: number): void {
    if (this.beat2CaughtTransition > 0) {
      this.beat2CaughtTransition -= dt;
      updateGrubAnimation(this.grubRig, 'shout', 0, this.elapsed, dt, false);
      updateKaiAnimation(this.kaiRig, 'stumble', 0, this.elapsed, dt, true, this.hasRotis);
      if (this.beat2CaughtTransition <= 0) {
        this.nazar = this.beat2Spotted
          ? this.tuning.nazarSpottedStart
          : this.tuning.nazarStealthStart;
        this.peakNazar = Math.max(this.peakNazar, this.nazar);
        this.loadBeat(3, false);
      }
      return;
    }

    // Free walking left/right
    const moveDir = (this.input.right ? 1 : 0) - (this.input.left ? 1 : 0);
    const sneaking = this.input.down;
    const speed = sneaking ? this.tuning.walkSpeed * 0.58 : this.tuning.walkSpeed;
    this.kaiVx = moveDir * speed;
    this.kaiX = THREE.MathUtils.clamp(this.kaiX + this.kaiVx * dt, 0.2, BEAT2_LAYOUT.stallX - 0.5);
    if (moveDir !== 0) this.kaiFacingRight = moveDir > 0;

    // Check hiding behind sack pile (x=4) or hand cart (x=8)
    let nearHideSpot = false;
    for (const hs of BEAT2_LAYOUT.hideSpots) {
      if (Math.abs(this.kaiX - hs.x) < hs.width * 0.62) {
        nearHideSpot = true;
        break;
      }
    }
    this.isHidden = nearHideSpot && (Math.abs(moveDir) === 0 || sneaking);

    // Footsteps
    if (Math.abs(this.kaiVx) > 0.3) {
      this.stepTimer -= dt;
      if (this.stepTimer <= 0) {
        this.stepTimer = sneaking ? 0.44 : 0.3;
        soundEngine.playSfx('sfx_step_ground');
      }
    }

    // Grub look cycle (turns around every 4–6 s random)
    this.grubCycleTimer -= dt;
    if (this.grubCycleTimer <= 0.7 && this.grubCycleTimer > 0 && !this.grubWatching) {
      this.grubTurnTelegraph = 1;
    } else {
      this.grubTurnTelegraph = 0;
    }
    if (this.grubCycleTimer <= 0) {
      this.grubWatching = !this.grubWatching;
      this.grubCycleTimer = this.grubWatching
        ? 2.4 + Math.random() * 1.4
        : 3.8 + Math.random() * 2.2;
    }

    if (this.grubRig.eyeIndicator) {
      this.grubRig.eyeIndicator.group.visible = true;
      this.grubRig.eyeIndicator.openMesh.visible = this.grubWatching;
      this.grubRig.eyeIndicator.closedMesh.visible = !this.grubWatching;
      const pulse = this.grubTurnTelegraph > 0 ? 1 + Math.sin(this.elapsed * 26) * 0.22 : 1;
      this.grubRig.eyeIndicator.group.scale.setScalar(pulse);
    }

    this.grubAnim = this.grubWatching ? 'turn_look' : 'idle_talk';
    updateGrubAnimation(this.grubRig, this.grubAnim, 0, this.elapsed, dt, !this.grubWatching);

    // Spotted check when Grub is watching and Kai is out in the open past x > 1.8
    if (this.grubWatching && !this.isHidden && this.kaiX > 1.8) {
      this.beat2Spotted = true;
      this.hasRotis = true;
      if (this.worldRefs?.breadStack) this.worldRefs.breadStack.visible = false;
      this.triggerBeat2ChaseStart(true);
      return;
    }

    // Grab rotis at stall (x near 12)
    const nearStall = Math.abs(this.kaiX - (BEAT2_LAYOUT.stallX - 1.1)) < 1.6;
    if (nearStall && this.input.interactJustPressed) {
      this.hasRotis = true;
      if (this.worldRefs?.breadStack) this.worldRefs.breadStack.visible = false;
      soundEngine.playSfx('sfx_grab');
      this.particles.burst(BEAT2_LAYOUT.stallX - 0.6, 1.25, -0.4, 8, 0xf2c968, 2.2, 2.4, 0.9);
      this.beat2Spotted = this.grubWatching;
      this.triggerBeat2ChaseStart(this.grubWatching);
      return;
    }

    // Kai animation
    this.kaiAnim = this.isHidden
      ? 'hide_crouch'
      : Math.abs(this.kaiVx) > 0.2
        ? sneaking
          ? 'sneak'
          : 'walk'
        : 'idle';
    this.kaiRig.root.position.set(this.kaiX, 0, this.isHidden ? -0.35 : 0);
    updateKaiAnimation(this.kaiRig, this.kaiAnim, Math.abs(this.kaiVx), this.kaiAnimTime, dt, this.kaiFacingRight, this.hasRotis);
  }

  private triggerBeat2ChaseStart(spotted: boolean): void {
    this.beat2CaughtTransition = 1.45;
    this.grubWatching = true;
    this.triggerShake(0.36, 0.35);
    this.showSpeech('Grub', 'grub_angry', 'THIEF! Stop that boy!', 2.2);
    soundEngine.playSfx('vo_grub_thief');
    soundEngine.setMusic('chase');
    if (spotted) {
      this.nazar = this.tuning.nazarSpottedStart;
    } else {
      this.nazar = this.tuning.nazarStealthStart;
    }
  }

  private updateRunnerBeat(
    dt: number,
    length: number,
    obstacles: ObstacleDef[],
    crowds: CrowdZoneDef[],
    hasRoofs: boolean,
  ): void {
    // Check if inside crowd zone (street level only)
    this.inCrowd = false;
    if (!this.onRoof && !this.climbingLadder) {
      for (const c of crowds) {
        if (this.kaiX >= c.startX && this.kaiX <= c.endX) {
          this.inCrowd = true;
          break;
        }
      }
    }
    this.isHidden = this.inCrowd;
    soundEngine.setCrowdIntensity(this.inCrowd ? 1 : 0);

    // Beat 5 Ladder climb trigger
    if (hasRoofs && !this.onRoof && !this.climbingLadder) {
      if (Math.abs(this.kaiX - BEAT5_LAYOUT.ladderX) < 1.85 && (this.input.up || this.input.jumpBuffered > 0)) {
        this.climbingLadder = true;
        this.kaiX = BEAT5_LAYOUT.ladderX;
        this.kaiVy = 0;
        this.input.jumpBuffered = 0;
        soundEngine.playSfx('sfx_climb');
      }
    }

    if (this.climbingLadder) {
      this.kaiY += 5.4 * dt;
      this.stepTimer -= dt;
      if (this.stepTimer <= 0) {
        this.stepTimer = 0.2;
        soundEngine.playSfx('sfx_climb');
      }
      if (this.kaiY >= BEAT5_LAYOUT.roofY) {
        this.kaiY = BEAT5_LAYOUT.roofY;
        this.climbingLadder = false;
        this.onRoof = true;
        this.kaiGrounded = true;
        this.kaiX += 0.6;
        soundEngine.setAmbience('wind_roof');
        this.particles.burst(this.kaiX, this.kaiY + 0.1, 0, 8, 0xd8c3a5, 2.2, 2.0, 0.85);
      }
      this.kaiRig.root.position.set(this.kaiX, this.kaiY, -0.22);
      updateKaiAnimation(this.kaiRig, 'climb_ladder', 0, this.kaiAnimTime, dt, true, true);
      return;
    }

    // Horizontal auto-run speed based on terrain
    const targetSpeed = this.onRoof
      ? this.tuning.roofSpeed
      : this.inCrowd
        ? this.tuning.crowdSpeed
        : this.tuning.groundSpeed;
    this.kaiVx = THREE.MathUtils.damp(this.kaiVx, targetSpeed, 10, dt);
    this.kaiX += this.kaiVx * dt;

    // Determine current support floor height (ground=0, or roof=3.8 if on roof segment)
    let floorY = 0;
    if (hasRoofs) {
      let overRoof = false;
      for (const seg of BEAT5_LAYOUT.roofs) {
        if (this.kaiX >= seg.startX - 0.3 && this.kaiX <= seg.endX + 0.35) {
          overRoof = true;
          break;
        }
      }
      if (overRoof && this.kaiY >= BEAT5_LAYOUT.roofY - 0.55 && this.kaiVy <= 0.1) {
        floorY = BEAT5_LAYOUT.roofY;
        if (!this.onRoof) {
          this.onRoof = true;
          soundEngine.setAmbience('wind_roof');
        }
      } else if (this.onRoof && this.kaiY < BEAT5_LAYOUT.roofY - 0.55) {
        // Too low to land on a roof any more
        this.leaveRoof();
      }
    }

    // Coyote time & buffered jump
    if (this.kaiGrounded) {
      this.coyoteTimer = 0.11;
    } else {
      this.coyoteTimer = Math.max(0, this.coyoteTimer - dt);
    }

    if (this.input.jumpBuffered > 0 && this.coyoteTimer > 0) {
      this.kaiVy = this.tuning.jumpVelocity;
      this.kaiGrounded = false;
      this.coyoteTimer = 0;
      this.slideTimer = 0;
      this.input.jumpBuffered = 0;
      soundEngine.playSfx('sfx_jump');
      this.particles.burst(this.kaiX, this.kaiY + 0.08, 0, 7, 0xd9b88c, 2.2, 1.8, 0.8);
    }

    // Buffered slide
    if (this.input.slideBuffered > 0 && this.kaiGrounded && this.slideTimer <= 0) {
      this.slideTimer = this.tuning.slideDuration;
      this.input.slideBuffered = 0;
      soundEngine.playSfx('sfx_slide');
      this.particles.burst(this.kaiX, this.kaiY + 0.12, 0, 6, 0xd4b287, 1.8, 1.2, 0.75);
    }
    if (this.slideTimer > 0) {
      this.slideTimer -= dt;
    }

    // Gravity & landing
    const prevY = this.kaiY;
    this.kaiVy -= this.tuning.gravity * dt;
    this.kaiY += this.kaiVy * dt;

    if (this.kaiY <= floorY) {
      if (!this.kaiGrounded && prevY - floorY > 0.25) {
        soundEngine.playSfx('sfx_land');
        this.particles.burst(this.kaiX, floorY + 0.08, 0, 7, 0xd9b88c, 2.4, 1.6, 0.85);
      }
      this.kaiY = floorY;
      this.kaiVy = 0;
      this.kaiGrounded = true;
      if (floorY === 0 && this.onRoof) this.leaveRoof();
    } else {
      this.kaiGrounded = false;
    }

    // Footstep cadence tied to movement
    if (this.kaiGrounded && this.slideTimer <= 0) {
      this.stepTimer -= dt * (this.kaiVx / 5.4);
      if (this.stepTimer <= 0) {
        this.stepTimer = 0.26;
        soundEngine.playSfx(this.onRoof ? 'sfx_step_roof' : 'sfx_step_ground');
      }
    }

    // Nazar meter update (scaled to 60fps reference rates from spec!)
    const frameScale = dt * 60;
    const nazarDelta = this.inCrowd
      ? this.tuning.nazarCrowdRate
      : this.onRoof
        ? this.tuning.nazarRoofRate
        : this.tuning.nazarGroundRate;
    this.nazar = THREE.MathUtils.clamp(this.nazar + nazarDelta * frameScale, 0, 100);
    this.peakNazar = Math.max(this.peakNazar, this.nazar);

    // Subtle Grub gap gain on fast roof, slight pressure in slow crowd
    if (this.onRoof) {
      this.grubGap = Math.min(140, this.grubGap + 2.4 * dt);
    } else if (this.inCrowd) {
      this.grubGap = Math.max(25, this.grubGap - 1.1 * dt);
    }

    // Obstacle collisions & chicken cage trigger
    const kaiBottom = this.kaiY;
    const kaiTop = this.kaiY + (this.slideTimer > 0 ? 0.72 : 1.68);
    for (const obs of obstacles) {
      const obsY = obs.y ?? 0;
      if (obs.kind === 'chicken_cage' && this.worldRefs) {
        for (const ch of this.worldRefs.chickens) {
          if (!ch.triggered && Math.abs(this.kaiX - ch.x) < 2.2) {
            ch.triggered = true;
            ch.flutterTimer = 1.6;
            soundEngine.playSfx('sfx_chicken');
            this.particles.burst(ch.x, 1.1, 0.2, 9, 0xfaf2e4, 2.8, 3.6, 0.85);
          }
        }
      }

      if (this.hitObstacles.has(obs.id)) continue;
      const dx = Math.abs(this.kaiX - obs.x);
      if (dx < obs.width * 0.44) {
        if (obs.kind === 'laundry') {
          // High obstacle: bottom at obsY + 1.02; safe if sliding!
          if (kaiTop > obsY + 1.05 && kaiBottom < obsY + 2.65) {
            this.hitObstacles.add(obs.id);
            this.takeDamage(this.tuning.grubGapHitPenalty);
          }
        } else {
          // Low obstacle: must jump over!
          if (kaiBottom < obsY + obs.height - 0.14 && kaiTop > obsY) {
            this.hitObstacles.add(obs.id);
            this.takeDamage(this.tuning.grubGapHitPenalty);
          }
        }
      }
    }

    // Visual Grub chaser trailing behind Kai proportional to grubGap
    const grubDist = THREE.MathUtils.clamp(this.grubGap * 0.085, 1.4, 10.5);
    this.grubRig.root.visible = true;
    this.grubRig.root.position.set(this.kaiX - grubDist, 0, 0.1);
    updateGrubAnimation(this.grubRig, 'run', this.kaiVx * 0.96, this.elapsed, dt, true);

    // Kai animation state selection
    if (this.hitFlashTimer > 0) this.kaiAnim = 'stumble';
    else if (this.slideTimer > 0) this.kaiAnim = 'slide';
    else if (!this.kaiGrounded) this.kaiAnim = this.kaiVy > 0 ? 'parkour_jump' : 'fall';
    else if (this.grubGap < 42) this.kaiAnim = 'look_back_run';
    else if (this.hearts === 1) this.kaiAnim = 'tired_run';
    else this.kaiAnim = 'sprint';

    this.kaiRig.root.position.set(this.kaiX, this.kaiY, 0);
    updateKaiAnimation(this.kaiRig, this.kaiAnim, this.kaiVx, this.kaiAnimTime, dt, true, true);

    // Beat completion check
    if (this.kaiX >= length) {
      if (this.beat === 3) {
        this.loadBeat(4, false);
      } else if (this.beat === 5) {
        this.loadBeat(6, false);
      } else if (this.beat === 7) {
        soundEngine.playSfx('sfx_mission_complete');
        this.triggerEnding(this.nazar < 50 ? 'happy' : 'followed');
      }
    }
  }

  // Back to the street: falling into a gap costs a heart, the end of the last roof is a safe drop
  private leaveRoof(): void {
    this.onRoof = false;
    soundEngine.setAmbience('bazaar_day');
    const lastRoofEnd = BEAT5_LAYOUT.roofs[BEAT5_LAYOUT.roofs.length - 1].endX;
    if (this.kaiX < lastRoofEnd) this.takeDamage(this.tuning.grubGapHitPenalty);
  }

  private updateBeat4Arena(dt: number): void {
    // Spawn Shop Boy 2 after delay
    for (const sb of this.shopBoys) {
      if (!sb.active && sb.hp > 0) {
        sb.spawnDelay -= dt;
        if (sb.spawnDelay <= 0) {
          sb.active = true;
          sb.rig.root.visible = true;
          sb.x = BEAT4_LAYOUT.shopBoy2X;
          sb.state = 'walk';
          soundEngine.playSfx('vo_shopboy_taunt');
        }
      }
    }

    // Dodge roll
    if (this.input.slideBuffered > 0 && this.dodgeTimer <= 0 && this.attackTimer <= 0) {
      this.dodgeTimer = 0.38;
      this.invulnTimer = Math.max(this.invulnTimer, 0.42);
      this.input.slideBuffered = 0;
      this.kaiAnimTime = 0;
      soundEngine.playSfx('sfx_roll');
      this.particles.burst(this.kaiX, 0.15, 0, 7, 0xb8a38d, 2.0, 1.5, 0.8);
    }

    // 3-hit push -> push -> kick combo with input buffering
    if (this.comboResetTimer > 0) {
      this.comboResetTimer -= dt;
      if (this.comboResetTimer <= 0) this.comboStep = 0;
    }

    if (this.input.attackBuffered > 0 && this.dodgeTimer <= 0 && this.attackTimer <= 0.06) {
      this.comboStep = (this.comboStep % 3) + 1;
      this.attackTimer = this.comboStep === 3 ? 0.34 : 0.24;
      this.comboResetTimer = 0.72;
      this.attackHitDealt = false;
      this.input.attackBuffered = 0;
      this.kaiAnimTime = 0;
      soundEngine.playSfx('sfx_whoosh');
    }

    // Movement
    const moveDir = (this.input.right ? 1 : 0) - (this.input.left ? 1 : 0);
    if (this.dodgeTimer > 0) {
      this.dodgeTimer -= dt;
      const rollDir = moveDir !== 0 ? moveDir : this.kaiFacingRight ? 1 : -1;
      this.kaiFacingRight = rollDir > 0;
      this.kaiVx = rollDir * 7.6;
    } else if (this.attackTimer > 0) {
      this.attackTimer -= dt;
      this.kaiVx = (this.kaiFacingRight ? 1 : -1) * (this.comboStep === 3 ? 2.4 : 1.1);
      // Active hit frame window
      if (!this.attackHitDealt && this.attackTimer < (this.comboStep === 3 ? 0.24 : 0.17)) {
        this.performKaiAttackHit();
      }
    } else {
      this.kaiVx = moveDir * 4.6;
      if (moveDir !== 0) this.kaiFacingRight = moveDir > 0;
    }

    this.kaiX = THREE.MathUtils.clamp(this.kaiX + this.kaiVx * dt, BEAT4_LAYOUT.minX, BEAT4_LAYOUT.maxX);

    // Update shop boy AI
    let aliveCount = 0;
    for (const sb of this.shopBoys) {
      if (!sb.active) continue;
      if (sb.hp > 0) aliveCount++;

      sb.stateTimer += dt;
      if (sb.flashTimer > 0) sb.flashTimer -= dt;

      const toKai = this.kaiX - sb.x;
      const dist = Math.abs(toKai);
      const faceRight = toKai >= 0;

      if (sb.state === 'knockdown') {
        sb.x = THREE.MathUtils.clamp(sb.x + sb.vx * dt, BEAT4_LAYOUT.minX, BEAT4_LAYOUT.maxX);
        sb.vx = THREE.MathUtils.damp(sb.vx, 0, 8, dt);
        setRigFlash(sb.rig, sb.flashTimer > 0 ? 1 : 0);
      } else if (sb.state === 'hit') {
        sb.x = THREE.MathUtils.clamp(sb.x + sb.vx * dt, BEAT4_LAYOUT.minX, BEAT4_LAYOUT.maxX);
        sb.vx = THREE.MathUtils.damp(sb.vx, 0, 9, dt);
        setRigFlash(sb.rig, sb.flashTimer > 0 ? 1 : 0);
        if (sb.stateTimer >= 0.3) {
          sb.state = 'idle';
          sb.stateTimer = 0;
          sb.attackCooldown = 0.55;
        }
      } else if (sb.state === 'windup') {
        // Flash bright white during 0.6s telegraph!
        const flashPulse = 0.55 + Math.sin(this.elapsed * 32) * 0.45;
        setRigFlash(sb.rig, flashPulse);
        if (sb.stateTimer >= this.tuning.enemyWindupSeconds) {
          sb.state = 'swing';
          sb.stateTimer = 0;
          sb.hasHitThisSwing = false;
          setRigFlash(sb.rig, 0);
          soundEngine.playSfx('sfx_stick_swing');
        }
      } else if (sb.state === 'swing') {
        setRigFlash(sb.rig, 0);
        if (!sb.hasHitThisSwing && sb.stateTimer > 0.06 && sb.stateTimer < 0.19) {
          if (dist < 1.85) {
            sb.hasHitThisSwing = true;
            this.takeDamage(10);
          }
        }
        if (sb.stateTimer >= 0.28) {
          sb.state = 'idle';
          sb.stateTimer = 0;
          sb.attackCooldown = 0.95 + Math.random() * 0.45;
        }
      } else {
        setRigFlash(sb.rig, 0);
        sb.attackCooldown = Math.max(0, sb.attackCooldown - dt);
        if (dist > 1.55) {
          sb.state = 'walk';
          sb.x += Math.sign(toKai) * 2.75 * dt;
        } else if (sb.attackCooldown <= 0) {
          sb.state = 'windup';
          sb.stateTimer = 0;
        } else {
          sb.state = 'idle';
        }
      }

      sb.rig.root.position.set(sb.x, 0, sb.id === 2 ? 0.14 : -0.1);
      updateShopBoyAnimation(sb.rig, sb.state, sb.stateTimer, dt, faceRight);
    }

    // Kai anim
    if (this.dodgeTimer > 0) this.kaiAnim = 'dodge_roll';
    else if (this.attackTimer > 0) {
      this.kaiAnim = this.comboStep === 1 ? 'push_1' : this.comboStep === 2 ? 'push_2' : 'kick';
    } else if (Math.abs(this.kaiVx) > 0.3) {
      this.kaiAnim = 'walk';
    } else {
      this.kaiAnim = 'fight_idle';
    }

    this.kaiRig.root.position.set(this.kaiX, 0, 0);
    updateKaiAnimation(this.kaiRig, this.kaiAnim, Math.abs(this.kaiVx), this.kaiAnimTime, dt, this.kaiFacingRight, true);

    // Check victory when both shop boys have spawned and been knocked down
    const allSpawned = this.shopBoys.every((s) => s.active);
    if (allSpawned && aliveCount === 0) {
      // Wait briefly for final knockdown settle
      const minDownTime = Math.min(...this.shopBoys.map((s) => s.stateTimer));
      if (minDownTime > 0.85) {
        this.grubGap = Math.min(145, this.grubGap + this.tuning.grubGapArenaBonus);
        soundEngine.playSfx('sfx_puzzle_solved');
        this.loadBeat(5, false);
      }
    }
  }

  private performKaiAttackHit(): void {
    const reach = this.comboStep === 3 ? 2.15 : 1.75;
    const dir = this.kaiFacingRight ? 1 : -1;
    let connected = false;

    for (const sb of this.shopBoys) {
      if (!sb.active || sb.hp <= 0) continue;
      const dx = sb.x - this.kaiX;
      if (dx * dir >= -0.35 && Math.abs(dx) <= reach) {
        connected = true;
        sb.hp -= 1;
        sb.flashTimer = 0.16;
        sb.stateTimer = 0;
        const knockDir = dx >= 0 ? 1 : -1;
        if (sb.hp <= 0) {
          sb.state = 'knockdown';
          sb.vx = knockDir * 6.5;
          soundEngine.playSfx('sfx_kick_hit');
          soundEngine.playSfx('sfx_body_fall');
        } else if (this.comboStep === 3) {
          sb.state = 'hit';
          sb.vx = knockDir * 7.2;
          soundEngine.playSfx('sfx_kick_hit');
        } else {
          sb.state = 'hit';
          sb.vx = knockDir * 4.2;
          soundEngine.playSfx('sfx_punch_hit');
        }
        this.particles.burst(sb.x, 1.05, 0.25, 11, 0xffe49e, 3.8, 3.4, 1.0);
      }
    }

    if (connected) {
      this.attackHitDealt = true;
      this.hitStopTimer = this.tuning.hitStopSeconds;
      this.triggerShake(this.comboStep === 3 ? 0.26 : 0.14, 0.18);
    }
  }

  private updateBeat6Puzzle(dt: number): void {
    // 40 s countdown timer
    this.puzzleTimeLeft = Math.max(0, this.puzzleTimeLeft - dt);
    if (this.puzzleTimeLeft <= 0) {
      this.triggerEnding('caught');
      return;
    }

    const moveDir = (this.input.right ? 1 : 0) - (this.input.left ? 1 : 0);
    const wallLeft = BEAT6_LAYOUT.wallX - BEAT6_LAYOUT.wallWidth * 0.5;
    const wallRight = BEAT6_LAYOUT.wallX + BEAT6_LAYOUT.wallWidth * 0.5;
    const crateHalf = BEAT6_LAYOUT.crateWidth * 0.5;
    const crateLeft = this.crateX - crateHalf;
    const crateRight = this.crateX + crateHalf;

    // Pushing the wooden crate: hold Interact (E) or push button while adjacent on ground
    const nearCrateSide =
      this.kaiY < 0.25 &&
      Math.abs(this.kaiX - this.crateX) < crateHalf + 0.72 &&
      Math.abs(this.kaiX - this.crateX) > crateHalf - 0.15;
    const pushingCrate = nearCrateSide && this.input.interact && moveDir !== 0;

    if (pushingCrate) {
      const pushSpeed = 2.65;
      const nextCrateX = THREE.MathUtils.clamp(
        this.crateX + moveDir * pushSpeed * dt,
        1.4,
        wallLeft - crateHalf - 0.04,
      );
      const moved = nextCrateX - this.crateX;
      this.crateX = nextCrateX;
      this.kaiX += moved;
      this.kaiVx = moveDir * pushSpeed;
      this.kaiFacingRight = this.crateX > this.kaiX;
      this.cratePushSoundTimer -= dt;
      if (this.cratePushSoundTimer <= 0) {
        this.cratePushSoundTimer = 0.26;
        soundEngine.playSfx('sfx_crate_push');
        this.particles.burst(this.crateX, 0.1, 0.3, 4, 0xbfa17e, 1.2, 1.0, 0.7);
      }
    } else {
      this.kaiVx = moveDir * 4.4;
      if (moveDir !== 0) this.kaiFacingRight = moveDir > 0;
      let nextX = this.kaiX + this.kaiVx * dt;

      // Horizontal solid blocking against crate (when below crate top)
      if (this.kaiY < BEAT6_LAYOUT.crateHeight - 0.15) {
        if (this.kaiX <= crateLeft && nextX > crateLeft - 0.32) nextX = crateLeft - 0.32;
        if (this.kaiX >= crateRight && nextX < crateRight + 0.32) nextX = crateRight + 0.32;
      }

      // Horizontal solid blocking against high wall (when below wall top)
      if (this.kaiY < BEAT6_LAYOUT.wallHeight - 0.15) {
        if (this.kaiX <= wallLeft && nextX > wallLeft - 0.32) nextX = wallLeft - 0.32;
        if (this.kaiX >= wallRight && nextX < wallRight + 0.32) nextX = wallRight + 0.32;
      }

      this.kaiX = THREE.MathUtils.clamp(nextX, BEAT6_LAYOUT.minX, BEAT6_LAYOUT.maxX);
    }

    if (this.worldRefs?.crateMesh) {
      this.worldRefs.crateMesh.position.x = this.crateX;
    }

    // Determine support height (ground, crate top, or high wall top)
    let supportY = 0;
    const onCrateX = this.kaiX >= crateLeft - 0.24 && this.kaiX <= crateRight + 0.24;
    const onWallX = this.kaiX >= wallLeft - 0.26 && this.kaiX <= wallRight + 0.26;

    if (onWallX && this.kaiY >= BEAT6_LAYOUT.wallHeight - 0.32 && this.kaiVy <= 0.1) {
      supportY = BEAT6_LAYOUT.wallHeight;
    } else if (onCrateX && this.kaiY >= BEAT6_LAYOUT.crateHeight - 0.28 && this.kaiVy <= 0.1) {
      supportY = BEAT6_LAYOUT.crateHeight;
    }

    // Jump (1.55–1.65u height: clears crate 1.15u, clears wall from crate 2.55 - 1.15 = 1.40u, cannot clear wall from ground!)
    if (this.kaiGrounded) this.coyoteTimer = 0.1;
    else this.coyoteTimer = Math.max(0, this.coyoteTimer - dt);

    if (this.input.jumpBuffered > 0 && this.coyoteTimer > 0 && !pushingCrate) {
      this.kaiVy = 10.6;
      this.kaiGrounded = false;
      this.coyoteTimer = 0;
      this.input.jumpBuffered = 0;
      soundEngine.playSfx('sfx_jump');
    }

    this.kaiVy -= this.tuning.gravity * dt;
    this.kaiY += this.kaiVy * dt;
    if (this.kaiY <= supportY) {
      if (!this.kaiGrounded && this.kaiVy < -2) soundEngine.playSfx('sfx_land');
      this.kaiY = supportY;
      this.kaiVy = 0;
      this.kaiGrounded = true;
    } else {
      this.kaiGrounded = false;
    }

    // Pull overhead rope while standing atop the high wall!
    const onWallTop = onWallX && this.kaiY >= BEAT6_LAYOUT.wallHeight - 0.15;
    if (onWallTop && !this.ropePulled && this.input.interactJustPressed) {
      this.ropePulled = true;
      this.grubGap = Math.min(150, this.grubGap + this.tuning.grubGapRopeBonus);
      if (this.worldRefs?.ropeHanging) this.worldRefs.ropeHanging.visible = false;
      if (this.worldRefs?.ropeDropped) this.worldRefs.ropeDropped.visible = true;
      soundEngine.playSfx('sfx_rope_pull');
      window.setTimeout(() => soundEngine.playSfx('sfx_cloth_drop'), 160);
      window.setTimeout(() => soundEngine.playSfx('sfx_puzzle_solved'), 320);
      this.triggerShake(0.24, 0.25);
      this.particles.burst(BEAT6_LAYOUT.wallX - 1.9, 1.2, 0.1, 16, 0xe8b23c, 3.4, 3.2, 1.15);
      this.showSpeech('Kai', 'kai_happy', 'That ought to slow Grub down!', 2.2);
    }

    // Update Kai animation
    if (pushingCrate) this.kaiAnim = 'push_crate';
    else if (!this.kaiGrounded) this.kaiAnim = this.kaiVy > 0 ? 'hop_jump' : 'fall';
    else if (Math.abs(this.kaiVx) > 0.25) this.kaiAnim = 'walk';
    else this.kaiAnim = 'idle';

    this.kaiRig.root.position.set(this.kaiX, this.kaiY, 0);
    updateKaiAnimation(this.kaiRig, this.kaiAnim, Math.abs(this.kaiVx), this.kaiAnimTime, dt, this.kaiFacingRight, true);

    // Exiting past the locked gate on the right side completes Beat 6!
    if (this.kaiX >= BEAT6_LAYOUT.exitX - 0.4) {
      this.loadBeat(7, false);
    }
  }

  private applyCameraAndLights(dt: number): void {
    let targetCamX = this.kaiX + 3.4;
    let targetCamY = 3.0 + this.kaiY * 0.55;
    let targetCamZ = 12.2;

    if (this.mode === 'showcase') {
      targetCamX = this.camX;
      targetCamY = this.camY;
      targetCamZ = this.camZ;
    } else if (this.beat === 2) {
      targetCamX = THREE.MathUtils.clamp(this.kaiX + 2.4, 4.5, 10.8);
      targetCamY = 2.75;
      targetCamZ = 11.4;
    } else if (this.beat === 4) {
      // Locked alley camera zoomed in 10%!
      targetCamX = 6.5;
      targetCamY = 2.65;
      targetCamZ = 10.6;
    } else if (this.beat === 6) {
      targetCamX = 6.8;
      targetCamY = 3.05;
      targetCamZ = 12.2;
    } else if (this.beat === 5 && this.onRoof) {
      targetCamX = this.kaiX + 4.0;
      targetCamY = 5.4;
      targetCamZ = 13.0;
    }

    if (this.mode !== 'showcase') {
      this.camX = THREE.MathUtils.damp(this.camX, targetCamX, 6.5, dt);
      this.camY = THREE.MathUtils.damp(this.camY, targetCamY, 6.5, dt);
      this.camZ = THREE.MathUtils.damp(this.camZ, targetCamZ, 5.5, dt);
    }

    let sx = 0;
    let sy = 0;
    if (this.shakeTime > 0) {
      this.shakeTime = Math.max(0, this.shakeTime - dt);
      const decay = this.shakeMag * (this.shakeTime / 0.35 + 0.25);
      sx = (Math.random() - 0.5) * decay * 2;
      sy = (Math.random() - 0.5) * decay * 2;
    } else {
      this.shakeMag = 0;
    }

    this.camera.position.set(this.camX + sx, this.camY + sy, this.camZ);
    this.camera.lookAt(this.camX + sx * 0.4, this.camY - 0.65 + sy * 0.4, 0);

    // Follow key light shadow frustum with camera
    this.keyLight.position.set(this.camX + 12, 22, 14);
    this.keyLight.target.position.set(this.camX, 0, 0);

    // Parallax scrolling on 2D backdrop layers
    if (this.worldRefs) {
      const { sky, far, mid } = this.worldRefs.parallaxLayers;
      sky.position.x = this.camX;
      far.position.x = this.camX;
      mid.position.x = this.camX;
      const farMap = (far.material as THREE.MeshBasicMaterial).map;
      const midMap = (mid.material as THREE.MeshBasicMaterial).map;
      if (farMap) farMap.offset.x = this.camX * 0.004;
      if (midMap) midMap.offset.x = this.camX * 0.011;
    }
  }

  private computeHint(): string | null {
    if (this.beat === 2) {
      if (this.kaiX < 3.2) return 'Walk with A / D · Hide behind sacks or cart when Grub looks (eye open)';
      if (this.kaiX > 9.5) return 'Press E near the bread stall when Grub looks away to grab 3 rotis';
      return 'Crouch with S / Down behind cover when Grub turns around';
    }
    if (this.beat === 3) {
      if (this.kaiX > 12 && this.kaiX < 36) return 'Space / ↑ / Swipe Up to Jump over carts';
      if (this.kaiX > 44 && this.kaiX < 68) return 'S / ↓ / Swipe Down to Slide under laundry';
      if (this.kaiX > 82 && this.kaiX < 126) return 'Crowds hide you and lower your Nazar meter';
    }
    if (this.beat === 4) {
      return 'J / Attack ×3 for Push → Push → Kick combo · S / ↓ to Dodge Roll when enemies flash white';
    }
    if (this.beat === 5) {
      if (this.kaiX > 5 && this.kaiX < 28) return 'Space / ↑ at the ladder to climb the roofs (fast, high Nazar) — or stay in the crowd';
      if (this.onRoof && this.kaiX > 106 && this.kaiX < 130) return 'Jump the rooftop gap!';
    }
    if (this.beat === 6) {
      if (!this.ropePulled && this.kaiY > 2.2) return 'Press E to pull the rope & tangle Grub, then drop down right!';
      if (this.crateX < 7.2) return 'Hold E + D to push the wooden crate right against the stone wall';
      return 'Jump onto the crate, then onto the wall top (pull rope for +25 gap bonus!)';
    }
    if (this.beat === 7) {
      if (this.kaiX > 48 && this.kaiX < 105) return 'Use the tea stall crowd to bring Nazar below 50 before reaching home!';
      if (this.kaiX > 155) return 'Home is right ahead!';
    }
    return null;
  }

  private computeInteractPrompt(): HudSnapshot['interactPrompt'] {
    if (this.beat === 2 && Math.abs(this.kaiX - (BEAT2_LAYOUT.stallX - 1.1)) < 1.8 && !this.hasRotis) {
      return { label: 'Grab 3 Rotis (E)', kind: 'bread' };
    }
    if (this.beat === 5 && !this.onRoof && !this.climbingLadder && Math.abs(this.kaiX - BEAT5_LAYOUT.ladderX) < 2.6) {
      return { label: 'Climb Ladder (↑)', kind: 'ladder' };
    }
    if (this.beat === 6) {
      const onWallTop =
        Math.abs(this.kaiX - BEAT6_LAYOUT.wallX) < BEAT6_LAYOUT.wallWidth * 0.7 &&
        this.kaiY >= BEAT6_LAYOUT.wallHeight - 0.15;
      if (onWallTop && !this.ropePulled) {
        return { label: 'Pull Rope (E)', kind: 'rope' };
      }
      if (this.kaiY < 0.25 && Math.abs(this.kaiX - this.crateX) < 1.55) {
        return { label: 'Hold E + D to Push Crate', kind: 'crate' };
      }
    }
    return null;
  }

  private emitHud(): void {
    const length =
      this.beat === 3
        ? BEAT3_LAYOUT.length
        : this.beat === 5
          ? BEAT5_LAYOUT.length
          : this.beat === 7
            ? BEAT7_LAYOUT.length
            : 1;

    const progressFraction =
      this.beat === 3 || this.beat === 5 || this.beat === 7
        ? THREE.MathUtils.clamp(this.kaiX / length, 0, 1)
        : 0;

    const aliveEnemies = this.shopBoys.filter((s) => s.hp > 0).length;

    this.callbacks.onHudUpdate({
      beat: this.beat,
      beatTitle: BEAT_TITLES[this.beat],
      hearts: this.hearts,
      maxHearts: this.tuning.maxHearts,
      nazar: Math.round(this.nazar),
      showNazar: this.beat >= 3,
      grubGap: Math.round(this.grubGap),
      showProgress: this.beat === 3 || this.beat === 5 || this.beat === 7,
      progressFraction,
      isHidden: this.isHidden,
      inCrowd: this.inCrowd,
      onRoof: this.onRoof,
      grubWatching: this.grubWatching,
      showGrubEye: this.beat === 2,
      puzzleTimeLeft: this.beat === 6 ? Math.ceil(this.puzzleTimeLeft) : null,
      puzzleRopePulled: this.ropePulled,
      hintText: this.computeHint(),
      interactPrompt: this.computeInteractPrompt(),
      showAttackButton: this.beat === 4,
      arenaEnemiesLeft: aliveEnemies,
      arenaTotalEnemies: this.shopBoys.length,
      speech: this.speech,
      hasRotis: this.hasRotis,
      peakNazar: Math.round(this.peakNazar),
      heartsLost: this.heartsLost,
      checkpointBeat: this.checkpointBeat,
    });
  }

  private stepSimulation(dt: number): void {
    this.elapsed += dt;
    this.kaiAnimTime += dt;

    // Input buffer decay
    this.input.jumpBuffered = Math.max(0, this.input.jumpBuffered - dt);
    this.input.slideBuffered = Math.max(0, this.input.slideBuffered - dt);
    this.input.attackBuffered = Math.max(0, this.input.attackBuffered - dt);

    if (this.speechTimer > 0) {
      this.speechTimer -= dt;
      if (this.speechTimer <= 0) this.speech = null;
    }

    if (this.invulnTimer > 0) this.invulnTimer = Math.max(0, this.invulnTimer - dt);
    if (this.hitFlashTimer > 0) {
      this.hitFlashTimer = Math.max(0, this.hitFlashTimer - dt);
      setRigFlash(this.kaiRig, this.hitFlashTimer > 0 ? 0.9 : 0);
    } else {
      setRigFlash(this.kaiRig, 0);
    }

    // Brief 50ms hitstop freeze for weighty impacts
    if (this.hitStopTimer > 0) {
      this.hitStopTimer -= dt;
      this.applyCameraAndLights(dt);
      this.input.interactJustPressed = false;
      return;
    }

    if (this.beat === 2) {
      this.updateBeat2Stealth(dt);
    } else if (this.beat === 3) {
      this.updateRunnerBeat(dt, BEAT3_LAYOUT.length, BEAT3_LAYOUT.obstacles, BEAT3_LAYOUT.crowds, false);
    } else if (this.beat === 4) {
      this.updateBeat4Arena(dt);
    } else if (this.beat === 5) {
      this.updateRunnerBeat(dt, BEAT5_LAYOUT.length, BEAT5_LAYOUT.obstacles, BEAT5_LAYOUT.crowds, true);
    } else if (this.beat === 6) {
      this.updateBeat6Puzzle(dt);
    } else if (this.beat === 7) {
      this.updateRunnerBeat(dt, BEAT7_LAYOUT.length, BEAT7_LAYOUT.obstacles, BEAT7_LAYOUT.crowds, false);
    }

    this.input.interactJustPressed = false;

    this.updateAmbientProps(dt);
    this.particles.update(dt);
    this.applyCameraAndLights(dt);

    this.hudEmitTimer += dt;
    if (this.hudEmitTimer >= 0.08) {
      this.hudEmitTimer = 0;
      this.emitHud();
    }
  }

  private afterDraw(cb: () => void): void {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    const sync = gl.fenceSync ? gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0) : null;
    gl.flush();
    const poll = () => {
      if (this.disposed) return;
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private startLoop(): void {
    const tick = () => {
      if (this.disposed) return;
      const now = performance.now();
      const rawDt = (now - this.lastTs) / 1000;
      this.lastTs = now;
      const dt = Math.min(Math.max(rawDt, 0.001), 0.05);

      if (this.mode === 'showcase') {
        this.updateShowcase(dt);
      } else if (this.mode === 'playing') {
        this.stepSimulation(dt);
      }

      this.renderer.render(this.scene, this.camera);

      if (this.isSoftwareGl) {
        this.afterDraw(tick);
      } else {
        this.frameId = requestAnimationFrame(tick);
      }
    };

    if (this.isSoftwareGl) {
      this.frameId = window.setTimeout(tick, 16);
    } else {
      this.frameId = requestAnimationFrame(tick);
    }
  }

  dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);
    window.removeEventListener('resize', this.handleResize);
    this.renderer.domElement.removeEventListener('webglcontextlost', this.handleContextLost);
    disposeBeatWorld(this.scene, this.worldRefs);
    this.particles.dispose();
    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
