import Phaser from 'phaser';
import { computeBgmTier, getTrackForLevel, synth8Bit } from '../audio/synth8bit.ts';
import {
  cartToIso,
  computeIsoDepth,
  directionToScreenAngle,
  gridDeltaToDirection,
  screenToTile,
  type GridPoint,
  type IsoDirection,
} from '../core/isometric.ts';
import { findIsoPath } from '../core/pathfinding.ts';
import {
  pickTouristPrompt,
  resolveTouristDialogue,
  type DialogueChoice,
  type TouristPrompt,
} from '../dialogue/encounters.ts';
import { i18n } from '../i18n/translations.ts';
import { getLevelById, saveLevelCompletion } from '../levels/index.ts';
import { TERM_01 } from '../levels/term01.ts';
import { PROP_FRAME_MAP, type TerminalLevelDef } from '../levels/types.ts';
import { evaluateVisionCone, hasLineOfSight } from '../stealth/vision.ts';
import type { HudScene } from './HudScene.ts';

interface NpcEntity {
  id: string;
  archetype: 'tourist' | 'tourist_family' | 'supervisor';
  sprite: Phaser.GameObjects.Sprite;
  statusIcon: Phaser.GameObjects.Image;
  col: number;
  row: number;
  dir: IsoDirection;
  waypoints: GridPoint[];
  waypointIndex: number;
  pauseTimer: number;
  speed: number;
  rangeTiles: number;
  halfAngleRad: number;
  pauseDuration: number;
  stunTimer: number;
  catchCooldown: number;
  walkPhase: number;
}

interface MovingCartEntity {
  id: string;
  sprite: Phaser.GameObjects.Image;
  col: number;
  row: number;
  waypoints: GridPoint[];
  waypointIndex: number;
  pauseTimer: number;
  speed: number;
  pauseDuration: number;
}

export class TerminalScene extends Phaser.Scene {
  private level: TerminalLevelDef = TERM_01;
  private originX = 480;
  private originY = 148;

  private solidSet = new Set<string>();
  private visionBlockSet = new Set<string>();
  private coffeeCooldowns = new Map<string, number>();

  // Player state
  private oscarSprite!: Phaser.GameObjects.Sprite;
  private oscarIcon!: Phaser.GameObjects.Image;
  private playerCol = 1;
  private playerRow = 1;
  private playerDir: IsoDirection = 7;
  private playerWalkPhase = 0;
  private playerPath: GridPoint[] = [];
  private pathMarker!: Phaser.GameObjects.Graphics;
  private isFakeBusy = false;
  private isPanicState = false;
  private heroAnimTimer = 0;
  private postCatchGraceTimer = 0;

  // Rideable Cleaning Machine with wheels
  private hasMachine = false;
  private machineSprite: Phaser.GameObjects.Sprite | null = null;
  private machineHintText: Phaser.GameObjects.Text | null = null;
  private machineCol = 0;
  private machineRow = 0;
  private machineDir: IsoDirection = 6;
  private machineBattery = 0;
  private machineBatteryMax = 16;
  private isRidingMachine = false;

  // Game state
  private shiftTimeLeft = 60;
  private marronPct = 0;
  private gromenaguerWins = 0;
  private exitUnlocked = false;
  private exitFloorTile!: Phaser.GameObjects.Image;
  private exitArrowIcon!: Phaser.GameObjects.Image;
  private gameEnded = false;

  // NPCs, Moving Carts & Vision cones
  private npcs: NpcEntity[] = [];
  private movingCarts: MovingCartEntity[] = [];
  private visionGraphics!: Phaser.GameObjects.Graphics;

  // Dialogue state
  private activeDialogueNpc: NpcEntity | null = null;
  private activePrompt: TouristPrompt | null = null;
  private dialogueTimer = 0;
  private readonly dialogueMaxSec = 5.0;
  private dialogueResolving = false;

  // Input keys
  private keys!: {
    w: Phaser.Input.Keyboard.Key;
    a: Phaser.Input.Keyboard.Key;
    s: Phaser.Input.Keyboard.Key;
    d: Phaser.Input.Keyboard.Key;
    up: Phaser.Input.Keyboard.Key;
    down: Phaser.Input.Keyboard.Key;
    left: Phaser.Input.Keyboard.Key;
    right: Phaser.Input.Keyboard.Key;
    shift: Phaser.Input.Keyboard.Key;
    space: Phaser.Input.Keyboard.Key;
  };

  constructor() {
    super('TerminalScene');
  }

  public getCurrentLevelId(): string {
    return this.level.id;
  }

  create(data?: { levelId?: string }): void {
    const levelDef = getLevelById(data?.levelId ?? 'TERM-01');
    this.resetState(levelDef);
    this.cameras.main.setBackgroundColor('#0c1b2e');

    this.originX = 512 - (this.level.cols - this.level.rows) * 16;
    this.originY = this.level.rows >= 13 ? 132 : 146;

    this.buildGridMaps();
    this.renderRoomDiorama();
    this.spawnOscar();
    this.spawnRideableMachine();
    this.spawnMovingCarts();
    this.spawnNpcs();
    this.setupInputs();

    const { width, height } = this.scale;
    const isMobileView = height > width || height < 580;
    if (isMobileView) {
      const zoom = height > width ? 0.96 : 1.02;
      this.cameras.main.setZoom(zoom);
      this.cameras.main.setBounds(-80, 0, 1180, 760);
      this.cameras.main.startFollow(this.oscarSprite, true, 0.16, 0.16);
      this.cameras.main.setFollowOffset(0, height > width ? 65 : 20);
    } else {
      this.cameras.main.setZoom(1);
      this.cameras.main.centerOn(width / 2, height / 2);
    }

    const track = getTrackForLevel(this.level.id);
    synth8Bit.setUrgencyTier('calm');
    synth8Bit.startBgm(track.id);
    this.time.delayedCall(200, () => {
      if (!this.gameEnded) {
        this.events.emit('hud:toast', `♪ ${track.title}`, '#7ae7ff');
      }
    });

    this.scene.launch('HudScene');
    this.time.delayedCall(50, () => this.emitHudSnapshot());

    this.events.on('dialogue:choose', (choice: DialogueChoice) => {
      this.handleDialogueChoice(choice);
    });
    this.events.on('machine:toggle', () => {
      this.tryToggleMachine();
    });
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.events.off('dialogue:choose');
      this.events.off('machine:toggle');
    });
  }

  private resetState(levelDef: TerminalLevelDef): void {
    this.level = levelDef;
    this.solidSet.clear();
    this.visionBlockSet.clear();
    this.coffeeCooldowns.clear();
    this.npcs = [];
    this.movingCarts = [];
    this.playerCol = this.level.playerStart.col;
    this.playerRow = this.level.playerStart.row;
    this.playerDir = 7;
    this.playerPath = [];
    this.isFakeBusy = false;
    this.isPanicState = false;
    this.heroAnimTimer = 0;
    this.postCatchGraceTimer = 0;
    this.hasMachine = Boolean(this.level.rideableMachine);
    this.machineSprite = null;
    this.machineHintText = null;
    this.machineCol = this.level.rideableMachine?.col ?? 0;
    this.machineRow = this.level.rideableMachine?.row ?? 0;
    this.machineDir = 6;
    this.machineBatteryMax = this.level.rideableMachine?.batteryMaxSec ?? 16;
    this.machineBattery = this.machineBatteryMax;
    this.isRidingMachine = false;
    this.shiftTimeLeft = this.level.shiftDurationSec;
    this.marronPct = 0;
    this.gromenaguerWins = 0;
    this.exitUnlocked = this.level.winMode === 'reach_exit';
    this.gameEnded = false;
    this.activeDialogueNpc = null;
    this.activePrompt = null;
    this.dialogueTimer = 0;
    this.dialogueResolving = false;
  }

  private tileKey(col: number, row: number): string {
    return `${col},${row}`;
  }

  private isFloorTile(col: number, row: number): boolean {
    if (col < 0 || row < 0 || col >= this.level.cols || row >= this.level.rows) return false;
    return this.level.floorGrid[row][col] !== -1;
  }

  private buildGridMaps(): void {
    for (const prop of this.level.props) {
      const k = this.tileKey(prop.col, prop.row);
      if (prop.solid) this.solidSet.add(k);
      if (prop.blocksVision) this.visionBlockSet.add(k);
    }
  }

  private isWalkable = (col: number, row: number): boolean => {
    if (!this.isFloorTile(col, row)) return false;
    if (this.solidSet.has(this.tileKey(col, row))) return false;
    for (const cart of this.movingCarts) {
      if (Math.round(cart.col) === col && Math.round(cart.row) === row) return false;
    }
    return true;
  };

  private blocksVision = (col: number, row: number): boolean => {
    if (!this.isFloorTile(col, row)) return true;
    if (this.visionBlockSet.has(this.tileKey(col, row))) return true;
    for (const cart of this.movingCarts) {
      if (Math.round(cart.col) === col && Math.round(cart.row) === row) return true;
    }
    return false;
  };

  private renderRoomDiorama(): void {
    // 1. Floor tiles + automatic silhouette-driven NW & NE airport exterior walls
    for (let r = 0; r < this.level.rows; r++) {
      for (let c = 0; c < this.level.cols; c++) {
        const kind = this.level.floorGrid[r][c];
        if (kind === -1) continue;

        const iso = cartToIso(c, r, this.originX, this.originY);
        const tileImg = this.add
          .image(iso.x, iso.y, 'airport-tiles', kind)
          .setOrigin(0.5, 16 / 40)
          .setDepth(-1000 + iso.y * 0.01);

        if (c === this.level.exitTile.col && r === this.level.exitTile.row) {
          this.exitFloorTile = tileImg;
          if (this.exitUnlocked) {
            this.exitFloorTile.setTint(0x9bff94);
          }
        }

        const hasVoidNW = !this.isFloorTile(c - 1, r);
        const hasVoidNE = !this.isFloorTile(c, r - 1);

        if (hasVoidNW) {
          const nwFrame = (c + r) % 3 === 1 ? 2 : 0;
          this.add
            .image(iso.x, iso.y, 'airport-walls', nwFrame)
            .setOrigin(0.5, 92 / 96)
            .setDepth(-900 + iso.y * 0.01);
        }

        if (hasVoidNE) {
          const isExit = c === this.level.exitTile.col && r === this.level.exitTile.row;
          const neFrame = isExit ? 3 : (c + r) % 4 === 1 ? 1 : 5;
          this.add
            .image(iso.x, iso.y, 'airport-walls', neFrame)
            .setOrigin(0.5, 92 / 96)
            .setDepth(-900 + iso.y * 0.01);
        }

        if (hasVoidNW && hasVoidNE) {
          this.add
            .image(iso.x, iso.y - 16, 'airport-walls', 4)
            .setOrigin(0.5, 92 / 96)
            .setDepth(-890 + iso.y * 0.01);
        }
      }
    }

    // 2. Static Props (Y-sorted)
    for (const prop of this.level.props) {
      const iso = cartToIso(prop.col, prop.row, this.originX, this.originY);
      const frame = PROP_FRAME_MAP[prop.kind];
      this.add
        .image(iso.x, iso.y, 'airport-props', frame)
        .setOrigin(0.5, 72 / 80)
        .setDepth(computeIsoDepth(iso.y, 2));

      if (prop.checkpoint === 'coffee') {
        const badge = this.add
          .image(iso.x, iso.y - 52, 'ui-icons', 2)
          .setScale(0.75)
          .setDepth(computeIsoDepth(iso.y, 12));
        this.tweens.add({
          targets: badge,
          y: iso.y - 57,
          duration: 900,
          yoyo: true,
          repeat: -1,
        });
      }
    }

    // 3. Exit indicator arrow
    const exitIso = cartToIso(this.level.exitTile.col, this.level.exitTile.row, this.originX, this.originY);
    this.exitArrowIcon = this.add
      .image(exitIso.x, exitIso.y - 56, 'ui-icons', 2)
      .setVisible(this.exitUnlocked)
      .setDepth(2000);
    this.tweens.add({
      targets: this.exitArrowIcon,
      y: exitIso.y - 64,
      duration: 450,
      yoyo: true,
      repeat: -1,
    });

    this.pathMarker = this.add.graphics().setDepth(-600);
    this.visionGraphics = this.add.graphics().setDepth(-500);
  }

  private spawnOscar(): void {
    const iso = cartToIso(this.playerCol, this.playerRow, this.originX, this.originY);
    this.oscarSprite = this.add
      .sprite(iso.x, iso.y, 'oscar', this.playerDir * 8)
      .setOrigin(0.5, 58 / 64)
      .setDepth(computeIsoDepth(iso.y, 4));

    this.oscarIcon = this.add
      .image(iso.x, iso.y - 58, 'ui-icons', 3)
      .setScale(0.7)
      .setVisible(false)
      .setDepth(2500);
  }

  private spawnRideableMachine(): void {
    if (!this.hasMachine) return;
    const iso = cartToIso(this.machineCol, this.machineRow, this.originX, this.originY);
    this.machineSprite = this.add
      .sprite(iso.x, iso.y, 'cleaning-machine', this.machineDir * 2)
      .setOrigin(0.5, 58 / 64)
      .setDepth(computeIsoDepth(iso.y, 3));

    this.machineHintText = this.add
      .text(iso.x, iso.y - 58, '[E]', {
        fontFamily: '"Courier New", monospace',
        fontSize: '12px',
        color: '#7ae7ff',
        backgroundColor: '#0b1623',
        padding: { x: 4, y: 2 },
        fontStyle: 'bold',
      })
      .setOrigin(0.5)
      .setDepth(2500);
  }

  private spawnMovingCarts(): void {
    for (const def of this.level.movingCarts ?? []) {
      const start = def.waypoints[0];
      const iso = cartToIso(start.col, start.row, this.originX, this.originY);
      const sprite = this.add
        .image(iso.x, iso.y, 'airport-props', PROP_FRAME_MAP.cleaning_cart)
        .setOrigin(0.5, 72 / 80)
        .setDepth(computeIsoDepth(iso.y, 3));

      this.movingCarts.push({
        id: def.id,
        sprite,
        col: start.col,
        row: start.row,
        waypoints: def.waypoints,
        waypointIndex: 1 % def.waypoints.length,
        pauseTimer: 0,
        speed: def.speedTilesPerSec,
        pauseDuration: def.pauseAtWaypointSec,
      });
    }
  }

  private spawnNpcs(): void {
    for (const def of this.level.npcs) {
      const start = def.waypoints[0];
      const iso = cartToIso(start.col, start.row, this.originX, this.originY);
      const texture =
        def.archetype === 'supervisor'
          ? 'supervisor'
          : def.archetype === 'tourist_family'
            ? 'tourist-family'
            : 'tourist';

      const sprite = this.add
        .sprite(iso.x, iso.y, texture, def.initialDir * 6)
        .setOrigin(0.5, 58 / 64)
        .setDepth(computeIsoDepth(iso.y, 4));

      const statusIcon = this.add
        .image(iso.x, iso.y - 58, 'ui-icons', 0)
        .setScale(0.75)
        .setVisible(false)
        .setDepth(2500);

      this.npcs.push({
        id: def.id,
        archetype: def.archetype,
        sprite,
        statusIcon,
        col: start.col,
        row: start.row,
        dir: def.initialDir,
        waypoints: def.waypoints,
        waypointIndex: 1 % def.waypoints.length,
        pauseTimer: 0,
        speed: def.speedTilesPerSec,
        rangeTiles: def.visionRangeTiles,
        halfAngleRad: Phaser.Math.DegToRad(def.visionHalfAngleDeg),
        pauseDuration: def.pauseAtWaypointSec,
        stunTimer: 0,
        catchCooldown: 0,
        walkPhase: 0,
      });
    }
  }

  private setupInputs(): void {
    const kb = this.input.keyboard;
    if (kb) {
      this.keys = {
        w: kb.addKey(Phaser.Input.Keyboard.KeyCodes.W),
        a: kb.addKey(Phaser.Input.Keyboard.KeyCodes.A),
        s: kb.addKey(Phaser.Input.Keyboard.KeyCodes.S),
        d: kb.addKey(Phaser.Input.Keyboard.KeyCodes.D),
        up: kb.addKey(Phaser.Input.Keyboard.KeyCodes.UP),
        down: kb.addKey(Phaser.Input.Keyboard.KeyCodes.DOWN),
        left: kb.addKey(Phaser.Input.Keyboard.KeyCodes.LEFT),
        right: kb.addKey(Phaser.Input.Keyboard.KeyCodes.RIGHT),
        shift: kb.addKey(Phaser.Input.Keyboard.KeyCodes.SHIFT),
        space: kb.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE),
      };
      kb.on('keydown-E', () => this.tryToggleMachine());
    }

    this.input.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      if (this.gameEnded || this.activeDialogueNpc) return;
      const hud = this.scene.get('HudScene') as HudScene | undefined;
      if (hud?.isPointerOverHud(pointer.x, pointer.y)) return;

      const target = screenToTile(pointer.worldX, pointer.worldY, this.originX, this.originY);
      // Clicking directly on the parked cleaning machine when nearby mounts it!
      if (
        this.hasMachine &&
        !this.isRidingMachine &&
        Math.hypot(target.col - this.machineCol, target.row - this.machineRow) <= 0.8 &&
        Math.hypot(this.playerCol - this.machineCol, this.playerRow - this.machineRow) <= 1.75
      ) {
        this.tryToggleMachine();
        return;
      }

      if (!this.isWalkable(target.col, target.row)) return;

      const startTile = {
        col: Math.round(this.playerCol),
        row: Math.round(this.playerRow),
      };
      const path = findIsoPath(
        { cols: this.level.cols, rows: this.level.rows, isWalkable: this.isWalkable },
        startTile,
        target
      );
      if (path.length > 0) {
        this.playerPath = path;
        this.drawPathMarker(target);
        synth8Bit.unlock();
      }
    });
  }

  private tryToggleMachine(): void {
    if (!this.hasMachine || this.gameEnded || this.activeDialogueNpc) return;

    if (this.isRidingMachine) {
      this.dismountMachine();
      return;
    }

    const dist = Math.hypot(this.playerCol - this.machineCol, this.playerRow - this.machineRow);
    if (dist <= 1.75 && this.machineBattery > 0.6) {
      this.isRidingMachine = true;
      this.isFakeBusy = false;
      this.playerCol = this.machineCol;
      this.playerRow = this.machineRow;
      this.playerDir = this.machineDir;
      this.playerPath = [];
      this.pathMarker.clear();
      this.oscarSprite.setVisible(false);
      synth8Bit.playCoffeeSip();
      this.events.emit('hud:toast', i18n.t().statusMachineMounted, '#7ae7ff');
    }
  }

  private dismountMachine(): void {
    if (!this.isRidingMachine) return;
    this.isRidingMachine = false;
    this.machineCol = this.playerCol;
    this.machineRow = this.playerRow;
    this.machineDir = this.playerDir;
    this.oscarSprite.setVisible(true);
    synth8Bit.playUiClick();
  }

  private drawPathMarker(target: GridPoint): void {
    const p = cartToIso(target.col, target.row, this.originX, this.originY);
    this.pathMarker.clear();
    this.pathMarker.lineStyle(2, 0x7ad46e, 0.95);
    this.pathMarker.beginPath();
    this.pathMarker.moveTo(p.x, p.y - 14);
    this.pathMarker.lineTo(p.x + 28, p.y);
    this.pathMarker.lineTo(p.x, p.y + 14);
    this.pathMarker.lineTo(p.x - 28, p.y);
    this.pathMarker.closePath();
    this.pathMarker.strokePath();
  }

  update(_time: number, deltaMs: number): void {
    if (this.gameEnded) return;
    const dt = Math.min(0.05, deltaMs / 1000);

    if (this.postCatchGraceTimer > 0) this.postCatchGraceTimer -= dt;
    if (this.heroAnimTimer > 0) this.heroAnimTimer -= dt;

    for (const [k, cd] of this.coffeeCooldowns) {
      if (cd > 0) this.coffeeCooldowns.set(k, Math.max(0, cd - dt));
    }

    if (this.activeDialogueNpc) {
      if (!this.dialogueResolving) {
        this.dialogueTimer -= dt;
        this.events.emit('dialogue:timer', this.dialogueTimer, this.dialogueMaxSec);
        if (this.dialogueTimer <= 0) {
          this.handleDialogueChoice('TIMEOUT');
        }
      }
      this.updateAudioUrgency(true);
      this.updateOscarVisuals(false);
      this.renderVisionCones();
      return;
    }

    // Shift clock countdown (60s across all stages)
    if (this.shiftTimeLeft > 0) {
      this.shiftTimeLeft = Math.max(0, this.shiftTimeLeft - dt);
      if (this.shiftTimeLeft === 0) {
        if (this.level.winMode === 'survive_then_exit' && !this.exitUnlocked) {
          this.exitUnlocked = true;
          this.exitArrowIcon.setVisible(true);
          this.exitFloorTile.setTint(0x9bff94);
          synth8Bit.playPaChime();
          this.events.emit('hud:toast', i18n.t().statusExitUnlocked, '#7ad46e');
        } else if (this.level.winMode === 'reach_exit') {
          this.finishLevel(false, 'timeout');
          return;
        }
      }
    }

    // Machine battery drain/recharge
    if (this.hasMachine) {
      if (this.isRidingMachine) {
        this.machineBattery = Math.max(0, this.machineBattery - dt);
        if (this.machineBattery <= 0) {
          this.dismountMachine();
          this.events.emit('hud:toast', i18n.t().statusMachineEmpty, '#f5b82e');
        }
      } else {
        this.machineBattery = Math.min(this.machineBatteryMax, this.machineBattery + dt * 1.4);
      }
    }

    this.updateMovingCarts(dt);
    this.updatePlayer(dt);
    const anyDanger = this.updateNpcs(dt);
    this.updateAudioUrgency(anyDanger);
    this.checkCheckpoints();
    this.checkExitReached();
    this.renderVisionCones();
    this.emitHudSnapshot();
  }

  private updateAudioUrgency(anyDanger: boolean): void {
    if (this.level.winMode === 'survive_then_exit' && this.exitUnlocked) {
      synth8Bit.setUrgencyTier('hurry');
      return;
    }
    const tier = computeBgmTier(this.shiftTimeLeft, anyDanger, true);
    synth8Bit.setUrgencyTier(tier);
  }

  private updateMovingCarts(dt: number): void {
    for (const cart of this.movingCarts) {
      if (cart.pauseTimer > 0) {
        cart.pauseTimer -= dt;
      } else {
        const target = cart.waypoints[cart.waypointIndex];
        const dCol = target.col - cart.col;
        const dRow = target.row - cart.row;
        const dist = Math.hypot(dCol, dRow);
        if (dist < 0.08) {
          cart.col = target.col;
          cart.row = target.row;
          cart.waypointIndex = (cart.waypointIndex + 1) % cart.waypoints.length;
          cart.pauseTimer = cart.pauseDuration;
        } else {
          const step = Math.min(dist, cart.speed * dt);
          cart.col += (dCol / dist) * step;
          cart.row += (dRow / dist) * step;
        }
      }
      const iso = cartToIso(cart.col, cart.row, this.originX, this.originY);
      cart.sprite.setPosition(iso.x, iso.y);
      cart.sprite.setDepth(computeIsoDepth(iso.y, 3));
    }
  }

  private updatePlayer(dt: number): void {
    const hud = this.scene.get('HudScene') as HudScene | undefined;
    const touch = hud?.getTouchInput() ?? { x: 0, y: 0, busyHeld: false };

    let screenDx = 0;
    let screenDy = 0;
    if (this.keys) {
      if (this.keys.a.isDown || this.keys.left.isDown) screenDx -= 1;
      if (this.keys.d.isDown || this.keys.right.isDown) screenDx += 1;
      if (this.keys.w.isDown || this.keys.up.isDown) screenDy -= 1;
      if (this.keys.s.isDown || this.keys.down.isDown) screenDy += 1;
    }
    if (touch.x !== 0 || touch.y !== 0) {
      screenDx = touch.x;
      screenDy = touch.y;
    }

    const manualMoving = screenDx !== 0 || screenDy !== 0;
    const busyHeld =
      !this.isRidingMachine &&
      (Boolean(this.keys?.shift.isDown || this.keys?.space.isDown) || touch.busyHeld);

    if (manualMoving) {
      this.playerPath = [];
      this.pathMarker.clear();
      this.isFakeBusy = false;
    } else if (busyHeld) {
      if (this.playerPath.length > 0) {
        this.playerPath = [];
        this.pathMarker.clear();
      }
      this.isFakeBusy = true;
    } else {
      this.isFakeBusy = false;
    }

    const playerSpeed = this.isRidingMachine ? 4.6 : 3.2;
    let isMoving = false;

    if (manualMoving) {
      const rawDCol = screenDx * 0.5 + screenDy;
      const rawDRow = screenDy - screenDx * 0.5;
      const len = Math.hypot(rawDCol, rawDRow) || 1;
      const stepCol = (rawDCol / len) * playerSpeed * dt;
      const stepRow = (rawDRow / len) * playerSpeed * dt;
      isMoving = this.tryMovePlayer(stepCol, stepRow);
      this.playerDir = gridDeltaToDirection(rawDCol, rawDRow);
    } else if (!this.isFakeBusy && this.playerPath.length > 0) {
      const next = this.playerPath[0];
      const dCol = next.col - this.playerCol;
      const dRow = next.row - this.playerRow;
      const dist = Math.hypot(dCol, dRow);
      if (dist < 0.08) {
        this.playerCol = next.col;
        this.playerRow = next.row;
        this.playerPath.shift();
        if (this.playerPath.length === 0) this.pathMarker.clear();
      } else {
        const move = Math.min(dist, playerSpeed * dt);
        this.playerCol += (dCol / dist) * move;
        this.playerRow += (dRow / dist) * move;
        this.playerDir = gridDeltaToDirection(dCol, dRow);
        isMoving = true;
      }
    }

    if (this.isRidingMachine) {
      this.machineCol = this.playerCol;
      this.machineRow = this.playerRow;
      this.machineDir = this.playerDir;
    }

    if (isMoving) {
      this.playerWalkPhase += dt * 10;
    }
    this.updateOscarVisuals(isMoving);
  }

  private tryMovePlayer(dCol: number, dRow: number): boolean {
    const canOccupy = (c: number, r: number): boolean => {
      const offsets = [-0.26, 0.26];
      for (const oc of offsets) {
        for (const or of offsets) {
          if (!this.isWalkable(Math.round(c + oc), Math.round(r + or))) {
            return false;
          }
        }
      }
      return true;
    };

    let moved = false;
    if (canOccupy(this.playerCol + dCol, this.playerRow)) {
      this.playerCol += dCol;
      moved = true;
    }
    if (canOccupy(this.playerCol, this.playerRow + dRow)) {
      this.playerRow += dRow;
      moved = true;
    }
    return moved;
  }

  private updateOscarVisuals(isMoving: boolean): void {
    const iso = cartToIso(this.playerCol, this.playerRow, this.originX, this.originY);
    this.oscarSprite.setPosition(iso.x, iso.y);
    this.oscarSprite.setDepth(computeIsoDepth(iso.y, 4));

    if (this.hasMachine && this.machineSprite) {
      const mIso = cartToIso(this.machineCol, this.machineRow, this.originX, this.originY);
      const bob = this.isRidingMachine && isMoving ? (Math.floor(this.time.now / 90) % 2 === 0 ? 0 : -1) : 0;
      this.machineSprite.setPosition(mIso.x, mIso.y + bob);
      this.machineSprite.setDepth(computeIsoDepth(mIso.y, this.isRidingMachine ? 4 : 3));
      this.machineSprite.setFrame(this.machineDir * 2 + (this.isRidingMachine ? 1 : 0));

      if (this.machineHintText) {
        const near = Math.hypot(this.playerCol - this.machineCol, this.playerRow - this.machineRow) <= 1.75;
        this.machineHintText
          .setPosition(mIso.x, mIso.y - 56)
          .setVisible(!this.isRidingMachine && near && this.machineBattery > 0.6);
      }
    }

    let colFrame = 0;
    if (this.heroAnimTimer > 0) {
      colFrame = 7;
    } else if (this.isPanicState) {
      colFrame = 6;
    } else if (this.isFakeBusy) {
      colFrame = 5;
    } else if (isMoving) {
      const seq = [2, 3, 4, 3];
      colFrame = seq[Math.floor(this.playerWalkPhase) % seq.length];
    } else {
      colFrame = Math.floor(this.time.now / 500) % 2;
    }

    this.oscarSprite.setFrame(this.playerDir * 8 + colFrame);

    if (this.isFakeBusy) {
      this.oscarIcon.setPosition(iso.x, iso.y - 60).setFrame(3).setVisible(true);
    } else if (this.isPanicState) {
      this.oscarIcon.setPosition(iso.x, iso.y - 60).setFrame(0).setVisible(true);
    } else {
      this.oscarIcon.setVisible(false);
    }
  }

  private updateNpcs(dt: number): boolean {
    let anyDanger = false;

    for (const npc of this.npcs) {
      if (npc.catchCooldown > 0) npc.catchCooldown -= dt;

      if (npc.stunTimer > 0) {
        npc.stunTimer = Math.max(0, npc.stunTimer - dt);
        const iso = cartToIso(npc.col, npc.row, this.originX, this.originY);
        npc.sprite.setPosition(iso.x, iso.y).setFrame(npc.dir * 6 + 5);
        npc.statusIcon.setPosition(iso.x, iso.y - 60).setFrame(1).setVisible(true);
        continue;
      }

      npc.statusIcon.setVisible(false);

      let moving = false;
      if (npc.pauseTimer > 0) {
        npc.pauseTimer -= dt;
      } else {
        const target = npc.waypoints[npc.waypointIndex];
        const dCol = target.col - npc.col;
        const dRow = target.row - npc.row;
        const dist = Math.hypot(dCol, dRow);
        if (dist < 0.08) {
          npc.col = target.col;
          npc.row = target.row;
          npc.waypointIndex = (npc.waypointIndex + 1) % npc.waypoints.length;
          npc.pauseTimer = npc.pauseDuration;
        } else {
          const step = Math.min(dist, npc.speed * dt);
          npc.col += (dCol / dist) * step;
          npc.row += (dRow / dist) * step;
          npc.dir = gridDeltaToDirection(dCol, dRow);
          npc.walkPhase += dt * 8;
          moving = true;
        }
      }

      const iso = cartToIso(npc.col, npc.row, this.originX, this.originY);
      npc.sprite.setPosition(iso.x, iso.y);
      npc.sprite.setDepth(computeIsoDepth(iso.y, 4));
      const walkCols = [1, 2, 3, 2];
      const frameCol = moving ? walkCols[Math.floor(npc.walkPhase) % 4] : 0;
      npc.sprite.setFrame(npc.dir * 6 + frameCol);

      if (npc.catchCooldown <= 0 && this.postCatchGraceTimer <= 0) {
        // While riding the Cleaning Machine, Tourists ignore Óscar and Supervisors only notice at close range
        const effectiveBusy = this.isFakeBusy || this.isRidingMachine;
        if (this.isRidingMachine && npc.archetype !== 'supervisor') {
          continue;
        }

        const result = evaluateVisionCone(
          { col: npc.col, row: npc.row },
          npc.dir,
          { col: this.playerCol, row: this.playerRow },
          {
            rangeTiles: npc.rangeTiles,
            halfAngleRad: npc.halfAngleRad,
            isSupervisor: npc.archetype === 'supervisor',
          },
          effectiveBusy,
          this.blocksVision
        );

        if (result.distanceTiles < npc.rangeTiles * 0.9) {
          anyDanger = true;
        }

        if (result.detected) {
          if (npc.archetype === 'supervisor') {
            this.triggerSupervisorCatch(npc);
          } else {
            this.triggerTouristDialogue(npc);
            return true;
          }
        }
      }
    }

    return anyDanger;
  }

  private triggerSupervisorCatch(npc: NpcEntity): void {
    npc.catchCooldown = 4.2;
    this.postCatchGraceTimer = 2.4;
    this.isPanicState = true;
    this.time.delayedCall(900, () => {
      this.isPanicState = false;
    });

    npc.sprite.setFrame(npc.dir * 6 + 4);
    npc.statusIcon.setPosition(npc.sprite.x, npc.sprite.y - 60).setFrame(0).setVisible(true);

    this.addMarron(45);
    synth8Bit.playSupervisorPenalty();
    this.cameras.main.shake(180, 0.008);
    this.events.emit('hud:toast', i18n.t().statusSupervisorCatch, '#ff7676');
  }

  private triggerTouristDialogue(npc: NpcEntity): void {
    this.activeDialogueNpc = npc;
    this.activePrompt = pickTouristPrompt();
    this.dialogueTimer = this.dialogueMaxSec;
    this.dialogueResolving = false;
    this.isPanicState = true;
    this.playerPath = [];
    this.pathMarker.clear();

    npc.dir = gridDeltaToDirection(this.playerCol - npc.col, this.playerRow - npc.row);
    npc.sprite.setFrame(npc.dir * 6 + 4);
    npc.statusIcon.setPosition(npc.sprite.x, npc.sprite.y - 60).setFrame(0).setVisible(true);

    synth8Bit.playAlertSting();
    synth8Bit.playTouristGibberish();

    this.events.emit('dialogue:open', this.activePrompt);
    this.events.emit('dialogue:timer', this.dialogueTimer, this.dialogueMaxSec);
  }

  private handleDialogueChoice(choice: DialogueChoice): void {
    if (!this.activeDialogueNpc || !this.activePrompt || this.dialogueResolving) return;
    this.dialogueResolving = true;

    const supervisorNear = this.npcs.some(
      (n) =>
        n.archetype === 'supervisor' &&
        Math.hypot(n.col - this.playerCol, n.row - this.playerRow) <= 4.8
    );

    const outcome = resolveTouristDialogue(
      this.activePrompt,
      choice,
      supervisorNear,
      i18n.getLang()
    );

    this.isPanicState = false;
    if (outcome.isGromenaguerWin) {
      this.gromenaguerWins += 1;
      this.heroAnimTimer = 1.4;
      synth8Bit.playGromenaguerFanfare();
    } else if (!outcome.success) {
      synth8Bit.playSupervisorPenalty();
    }

    this.addMarron(outcome.marronDelta);
    this.activeDialogueNpc.stunTimer = outcome.stunSeconds;
    this.activeDialogueNpc.catchCooldown = outcome.stunSeconds + 1.5;

    this.events.emit('dialogue:outcome', outcome);
    this.emitHudSnapshot();

    this.time.delayedCall(1500, () => {
      this.activeDialogueNpc = null;
      this.activePrompt = null;
      this.dialogueResolving = false;
      this.events.emit('dialogue:close');
    });
  }

  private checkCheckpoints(): void {
    if (!this.isFakeBusy) return;
    for (const prop of this.level.props) {
      if (prop.checkpoint !== 'coffee') continue;
      const dist = Math.hypot(this.playerCol - prop.col, this.playerRow - prop.row);
      if (dist <= 1.45) {
        const key = this.tileKey(prop.col, prop.row);
        const cd = this.coffeeCooldowns.get(key) ?? 0;
        if (cd <= 0 && this.marronPct > 0) {
          this.coffeeCooldowns.set(key, 20);
          this.marronPct = Math.max(0, this.marronPct - 10);
          synth8Bit.playCoffeeSip();
          this.events.emit('hud:toast', i18n.t().statusCoffeeHeal, '#7ad46e');
        }
      }
    }
  }

  private checkExitReached(): void {
    if (!this.exitUnlocked) return;
    const dist = Math.hypot(
      this.playerCol - this.level.exitTile.col,
      this.playerRow - this.level.exitTile.row
    );
    if (dist <= 0.85) {
      this.finishLevel(true);
    }
  }

  private addMarron(delta: number): void {
    if (delta === 0) return;
    this.marronPct = Phaser.Math.Clamp(this.marronPct + delta, 0, 100);
    if (this.marronPct >= 100) {
      this.finishLevel(false, 'marron');
    }
  }

  private finishLevel(won: boolean, lossReason?: 'marron' | 'timeout'): void {
    if (this.gameEnded) return;
    this.gameEnded = true;
    synth8Bit.setUrgencyTier('calm');
    if (won) {
      saveLevelCompletion(this.level.id, this.marronPct, this.gromenaguerWins);
      synth8Bit.playShiftVictory();
    } else {
      synth8Bit.playSupervisorPenalty();
    }
    this.emitHudSnapshot();
    this.events.emit('game:over', {
      levelId: this.level.id,
      won,
      lossReason,
      marronPct: this.marronPct,
      gromenaguerWins: this.gromenaguerWins,
      timeRemainingSec: this.shiftTimeLeft,
    });
  }

  private renderVisionCones(): void {
    this.visionGraphics.clear();

    for (const npc of this.npcs) {
      if (npc.stunTimer > 0) continue;

      const obsIso = cartToIso(npc.col, npc.row, this.originX, this.originY);
      const effectiveBusy = this.isFakeBusy || this.isRidingMachine;
      const effectiveRange =
        this.isRidingMachine && npc.archetype !== 'supervisor'
          ? 0.4
          : effectiveBusy
            ? npc.archetype === 'supervisor'
              ? Math.min(1.25, npc.rangeTiles * 0.25)
              : npc.rangeTiles * 0.45
            : npc.rangeTiles;

      const facingAngle = directionToScreenAngle(npc.dir);
      const rays = 14;
      const startAngle = facingAngle - npc.halfAngleRad;
      const endAngle = facingAngle + npc.halfAngleRad;

      const color = npc.archetype === 'supervisor' ? 0xe64545 : 0xf5b82e;
      const alpha = npc.archetype === 'supervisor' ? 0.28 : 0.22;

      this.visionGraphics.fillStyle(color, alpha);
      this.visionGraphics.lineStyle(1, color, 0.48);
      this.visionGraphics.beginPath();
      this.visionGraphics.moveTo(obsIso.x, obsIso.y);

      for (let i = 0; i <= rays; i++) {
        const ang = startAngle + ((endAngle - startAngle) * i) / rays;
        const cosA = Math.cos(ang);
        const sinA = Math.sin(ang);
        const gColDir = cosA / 32 + sinA / 16;
        const gRowDir = sinA / 16 - cosA / 32;
        const gLen = Math.hypot(gColDir, gRowDir) || 1;
        const stepC = gColDir / gLen;
        const stepR = gRowDir / gLen;

        let hitDist = effectiveRange;
        const samples = 12;
        for (let s = 1; s <= samples; s++) {
          const d = (effectiveRange * s) / samples;
          const tc = npc.col + stepC * d;
          const tr = npc.row + stepR * d;
          if (!hasLineOfSight({ col: npc.col, row: npc.row }, { col: tc, row: tr }, this.blocksVision)) {
            hitDist = d;
            break;
          }
        }

        const endIso = cartToIso(
          npc.col + stepC * hitDist,
          npc.row + stepR * hitDist,
          this.originX,
          this.originY
        );
        this.visionGraphics.lineTo(endIso.x, endIso.y);
      }

      this.visionGraphics.closePath();
      this.visionGraphics.fillPath();
      this.visionGraphics.strokePath();
    }
  }

  private emitHudSnapshot(): void {
    const canMountMachine =
      this.hasMachine &&
      !this.isRidingMachine &&
      this.machineBattery > 0.6 &&
      Math.hypot(this.playerCol - this.machineCol, this.playerRow - this.machineRow) <= 1.75;

    const playerIso = cartToIso(this.playerCol, this.playerRow, this.originX, this.originY);
    const exitIso = cartToIso(
      this.level.exitTile.col,
      this.level.exitTile.row,
      this.originX,
      this.originY
    );
    const exitAngleRad = Math.atan2(exitIso.y - playerIso.y, exitIso.x - playerIso.x);

    this.events.emit('hud:update', {
      levelId: this.level.id,
      winMode: this.level.winMode,
      timeRemainingSec: this.shiftTimeLeft,
      marronPct: this.marronPct,
      isFakeBusy: this.isFakeBusy,
      exitUnlocked: this.exitUnlocked,
      gromenaguerWins: this.gromenaguerWins,
      hasMachine: this.hasMachine,
      isRidingMachine: this.isRidingMachine,
      canMountMachine,
      machineBatteryPct: this.hasMachine ? (this.machineBattery / this.machineBatteryMax) * 100 : 0,
      exitAngleRad,
    });
  }
}
