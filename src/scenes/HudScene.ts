import Phaser from 'phaser';
import { getTrackForLevel, synth8Bit } from '../audio/synth8bit.ts';
import type { DialogueChoice, EncounterOutcome, TouristPrompt } from '../dialogue/encounters.ts';
import { i18n } from '../i18n/translations.ts';
import { getNextLevelId } from '../levels/index.ts';
import type { WinConditionMode } from '../levels/types.ts';

export interface HudStateSnapshot {
  levelId: string;
  winMode: WinConditionMode;
  timeRemainingSec: number;
  marronPct: number;
  isFakeBusy: boolean;
  exitUnlocked: boolean;
  gromenaguerWins: number;
  hasMachine?: boolean;
  isRidingMachine?: boolean;
  canMountMachine?: boolean;
  machineBatteryPct?: number;
  exitAngleRad?: number;
}

export interface EndResultPayload {
  levelId: string;
  won: boolean;
  lossReason?: 'marron' | 'timeout';
  marronPct: number;
  gromenaguerWins: number;
  timeRemainingSec: number;
}

export class HudScene extends Phaser.Scene {
  private levelText!: Phaser.GameObjects.Text;
  private exitStatusText!: Phaser.GameObjects.Text;
  private exitCompassArrow!: Phaser.GameObjects.Text;
  private clockText!: Phaser.GameObjects.Text;
  private marronText!: Phaser.GameObjects.Text;
  private marronBarFill!: Phaser.GameObjects.Rectangle;
  private marronBarWidth = 178;
  private busyBadgeBg!: Phaser.GameObjects.Rectangle;
  private busyBadgeText!: Phaser.GameObjects.Text;
  private langBtnText!: Phaser.GameObjects.Text;
  private muteBtnText!: Phaser.GameObjects.Text;
  private padBtnText!: Phaser.GameObjects.Text;
  private toastContainer!: Phaser.GameObjects.Container;
  private toastText!: Phaser.GameObjects.Text;

  // Dialogue Overlay
  private dialogueContainer!: Phaser.GameObjects.Container;
  private dialogueTitle!: Phaser.GameObjects.Text;
  private dialogueTimerText!: Phaser.GameObjects.Text;
  private dialogueTimerBar!: Phaser.GameObjects.Rectangle;
  private dialogueTimerMaxW = 620;
  private dialogueQuestionText!: Phaser.GameObjects.Text;
  private dialogueFeedbackText!: Phaser.GameObjects.Text;
  private btnYesText!: Phaser.GameObjects.Text;
  private btnNoText!: Phaser.GameObjects.Text;
  private btnGromText!: Phaser.GameObjects.Text;
  private dialogueButtonsActive = false;

  // Virtual Multi-Touch Analog Thumbstick Pad + Fake-Busy Button
  private touchContainer!: Phaser.GameObjects.Container;
  private dpadEnabled = false;
  private stickOrigin = { x: 106, y: 538 };
  private stickMaxRadius = 50;
  private stickKnob!: Phaser.GameObjects.Arc;
  private stickVector = { x: 0, y: 0 };
  private activeStickPointerId: number | null = null;

  private busyBtnPos = { x: 916, y: 538 };
  private busyCircle!: Phaser.GameObjects.Arc;
  private touchBusyHeld = false;
  private activeBusyPointerId: number | null = null;

  // End-of-Shift Overlay
  private resultContainer!: Phaser.GameObjects.Container;
  private resultVisible = false;

  // Cleaning Machine HUD Widget (TERM-03)
  private machineContainer!: Phaser.GameObjects.Container;
  private machineBg!: Phaser.GameObjects.Rectangle;
  private machineLabel!: Phaser.GameObjects.Text;
  private machineBatteryFill!: Phaser.GameObjects.Rectangle;
  private machineBarW = 210;

  private topBarHeight = 60;
  private isPortrait = false;
  private isMobileLayout = false;

  private lastHud: HudStateSnapshot = {
    levelId: 'TERM-01',
    winMode: 'survive_then_exit',
    timeRemainingSec: 60,
    marronPct: 0,
    isFakeBusy: false,
    exitUnlocked: false,
    gromenaguerWins: 0,
  };

  constructor() {
    super('HudScene');
  }

  create(): void {
    const { width, height } = this.scale;
    this.isPortrait = height > width;
    this.isMobileLayout = this.isPortrait || height < 580;
    this.topBarHeight = this.isPortrait ? 116 : 62;
    this.resultVisible = false;
    this.activeStickPointerId = null;
    this.activeBusyPointerId = null;
    this.stickVector = { x: 0, y: 0 };
    this.touchBusyHeld = false;

    const isTouchDevice =
      typeof window !== 'undefined' &&
      Boolean(
        navigator.maxTouchPoints > 0 ||
          'ontouchstart' in window ||
          window.matchMedia?.('(pointer: coarse)').matches ||
          this.isMobileLayout
      );
    this.dpadEnabled = isTouchDevice;

    this.buildTopBar(width);

    // Toast Notification
    this.toastContainer = this.add
      .container(width / 2, this.topBarHeight + 26)
      .setVisible(false)
      .setDepth(80);
    const toastW = this.isPortrait ? width - 24 : 560;
    const toastBg = this.add.rectangle(0, 0, toastW, 38, 0x0b1623, 0.94).setStrokeStyle(2, 0xf5b82e);
    this.toastText = this.add
      .text(0, 0, '', {
        fontFamily: '"Courier New", monospace',
        fontSize: this.isMobileLayout ? '15px' : '14px',
        color: '#f5b82e',
        fontStyle: 'bold',
        align: 'center',
        wordWrap: { width: toastW - 20 },
      })
      .setOrigin(0.5);
    this.toastContainer.add([toastBg, this.toastText]);

    this.buildDialogueOverlay();
    this.buildAnalogTouchPad();
    this.buildMachineWidget();
    this.resultContainer = this.add
      .container(width / 2, this.isPortrait ? height * 0.45 : height / 2)
      .setVisible(false);

    // Keyboard shortcuts 1, 2, 3 for dialogue
    this.input.keyboard?.on('keydown-ONE', () => this.emitChoice('YES'));
    this.input.keyboard?.on('keydown-TWO', () => this.emitChoice('NO'));
    this.input.keyboard?.on('keydown-THREE', () => this.emitChoice('GROMENAGUER'));

    // Defensive browser-level touch/focus resets so thumbstick never gets stuck
    const onGlobalTouchEnd = (ev: TouchEvent) => {
      if (ev.touches.length === 0) {
        this.resetTouchControls();
      }
    };
    const onGlobalCancel = () => this.resetTouchControls();
    if (typeof window !== 'undefined') {
      window.addEventListener('touchend', onGlobalTouchEnd, { passive: true });
      window.addEventListener('touchcancel', onGlobalCancel, { passive: true });
      window.addEventListener('blur', onGlobalCancel);
    }

    // Subscribe to TerminalScene events
    const terminal = this.scene.get('TerminalScene');
    terminal.events.on('hud:update', (snap: HudStateSnapshot) => this.applyHudSnapshot(snap));
    terminal.events.on('hud:toast', (msg: string, color?: string) => this.showToast(msg, color));
    terminal.events.on('dialogue:open', (prompt: TouristPrompt) => this.openDialogue(prompt));
    terminal.events.on('dialogue:timer', (remainingSec: number, maxSec: number) =>
      this.updateDialogueTimer(remainingSec, maxSec)
    );
    terminal.events.on('dialogue:outcome', (outcome: EncounterOutcome) =>
      this.showDialogueOutcome(outcome)
    );
    terminal.events.on('dialogue:close', () => this.closeDialogue());
    terminal.events.on('game:over', (payload: EndResultPayload) => this.showEndModal(payload));

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      if (typeof window !== 'undefined') {
        window.removeEventListener('touchend', onGlobalTouchEnd);
        window.removeEventListener('touchcancel', onGlobalCancel);
        window.removeEventListener('blur', onGlobalCancel);
      }
      terminal.events.off('hud:update');
      terminal.events.off('hud:toast');
      terminal.events.off('dialogue:open');
      terminal.events.off('dialogue:timer');
      terminal.events.off('dialogue:outcome');
      terminal.events.off('dialogue:close');
      terminal.events.off('game:over');
    });

    this.refreshStaticTexts();
  }

  private buildTopBar(width: number): void {
    this.add
      .rectangle(width / 2, this.topBarHeight / 2, width, this.topBarHeight, 0x0b1623, 0.95)
      .setStrokeStyle(2, 0x005596);

    if (this.isPortrait) {
      // Row 1: Level title + quick toggles (460px width)
      this.levelText = this.add.text(12, 16, '', {
        fontFamily: '"Courier New", monospace',
        fontSize: '15px',
        color: '#f6f8fc',
        fontStyle: 'bold',
      });

      this.addHudButton(286, 26, 56, 36, 0x54b948, (txt) => (this.langBtnText = txt), () => {
        synth8Bit.playUiClick();
        i18n.cycleLang();
        this.refreshStaticTexts();
      });
      this.addHudButton(352, 26, 66, 36, 0x1e78be, (txt) => (this.muteBtnText = txt), () => {
        synth8Bit.unlock();
        synth8Bit.toggleMute();
        if (!synth8Bit.isMuted()) synth8Bit.startBgm(getTrackForLevel(this.lastHud.levelId).id);
        synth8Bit.playUiClick();
        this.refreshStaticTexts();
      });
      this.addHudButton(422, 26, 60, 36, 0xf5b82e, (txt) => (this.padBtnText = txt), () => {
        synth8Bit.playUiClick();
        this.dpadEnabled = !this.dpadEnabled;
        this.touchContainer.setVisible(this.dpadEnabled);
        this.resetTouchControls();
        this.refreshStaticTexts();
      });

      // Row 2: Exit status + Clock + Marrón meter + Busy badge
      this.exitStatusText = this.add.text(12, 72, '', {
        fontFamily: '"Courier New", monospace',
        fontSize: '13px',
        color: '#f5b82e',
        fontStyle: 'bold',
        wordWrap: { width: 120 },
      });

      this.exitCompassArrow = this.add
        .text(142, 84, '➤', {
          fontFamily: '"Courier New", monospace',
          fontSize: '20px',
          color: '#7ad46e',
          fontStyle: 'bold',
        })
        .setOrigin(0.5)
        .setVisible(false);

      this.add.rectangle(208, 84, 90, 44, 0x132740).setStrokeStyle(2, 0x1e78be);
      this.clockText = this.add
        .text(208, 84, '01:00', {
          fontFamily: '"Courier New", monospace',
          fontSize: '21px',
          color: '#7ae7ff',
          fontStyle: 'bold',
        })
        .setOrigin(0.5);

      this.marronBarWidth = 114;
      this.add.rectangle(324, 84, 130, 44, 0x132740).setStrokeStyle(2, 0x1e78be);
      this.marronText = this.add.text(266, 66, '', {
        fontFamily: '"Courier New", monospace',
        fontSize: '13px',
        color: '#e8edf2',
        fontStyle: 'bold',
      });
      this.add.rectangle(266, 94, this.marronBarWidth, 12, 0x1b2230).setOrigin(0, 0.5);
      this.marronBarFill = this.add.rectangle(266, 94, 2, 12, 0x54b948).setOrigin(0, 0.5);

      this.busyBadgeBg = this.add.rectangle(423, 84, 60, 44, 0x1a2c44).setStrokeStyle(2, 0x45556c);
      this.busyBadgeText = this.add
        .text(423, 84, '', {
          fontFamily: '"Courier New", monospace',
          fontSize: '11px',
          color: '#cfd8e3',
          fontStyle: 'bold',
          align: 'center',
        })
        .setOrigin(0.5);
      return;
    }

    // Landscape (1024x640 desktop OR dynamic mobile landscape)
    const compact = this.isMobileLayout;
    const btnPad = 12;
    const padX = width - 41 - btnPad;
    const muteX = padX - 86;
    const langX = muteX - 84;

    this.levelText = this.add.text(14, 10, '', {
      fontFamily: '"Courier New", monospace',
      fontSize: compact ? '16px' : '15px',
      color: '#f6f8fc',
      fontStyle: 'bold',
    });

    this.exitStatusText = this.add.text(14, 34, '', {
      fontFamily: '"Courier New", monospace',
      fontSize: compact ? '14px' : '13px',
      color: '#f5b82e',
      fontStyle: 'bold',
    });

    const centerAnchor = Math.min(width * 0.52, langX - 245);
    this.exitCompassArrow = this.add
      .text(centerAnchor - 180, 31, '➤', {
        fontFamily: '"Courier New", monospace',
        fontSize: '20px',
        color: '#7ad46e',
        fontStyle: 'bold',
      })
      .setOrigin(0.5)
      .setVisible(false);

    this.add.rectangle(centerAnchor - 100, 31, 118, 44, 0x132740).setStrokeStyle(2, 0x1e78be);
    this.clockText = this.add
      .text(centerAnchor - 100, 31, '01:00', {
        fontFamily: '"Courier New", monospace',
        fontSize: compact ? '21px' : '19px',
        color: '#7ae7ff',
        fontStyle: 'bold',
      })
      .setOrigin(0.5);

    this.marronBarWidth = 156;
    this.add.rectangle(centerAnchor + 58, 31, 178, 44, 0x132740).setStrokeStyle(2, 0x1e78be);
    this.marronText = this.add.text(centerAnchor - 20, 13, '', {
      fontFamily: '"Courier New", monospace',
      fontSize: compact ? '13px' : '12px',
      color: '#e8edf2',
      fontStyle: 'bold',
    });
    this.add.rectangle(centerAnchor - 20, 40, this.marronBarWidth, 11, 0x1b2230).setOrigin(0, 0.5);
    this.marronBarFill = this.add.rectangle(centerAnchor - 20, 40, 2, 11, 0x54b948).setOrigin(0, 0.5);

    this.busyBadgeBg = this.add.rectangle(centerAnchor + 206, 31, 98, 40, 0x1a2c44).setStrokeStyle(2, 0x45556c);
    this.busyBadgeText = this.add
      .text(centerAnchor + 206, 31, '', {
        fontFamily: '"Courier New", monospace',
        fontSize: '12px',
        color: '#cfd8e3',
        fontStyle: 'bold',
        align: 'center',
      })
      .setOrigin(0.5);

    this.addHudButton(langX, 31, 74, 36, 0x54b948, (txt) => (this.langBtnText = txt), () => {
      synth8Bit.playUiClick();
      i18n.cycleLang();
      this.refreshStaticTexts();
    });
    this.addHudButton(muteX, 31, 78, 36, 0x1e78be, (txt) => (this.muteBtnText = txt), () => {
      synth8Bit.unlock();
      synth8Bit.toggleMute();
      if (!synth8Bit.isMuted()) synth8Bit.startBgm(getTrackForLevel(this.lastHud.levelId).id);
      synth8Bit.playUiClick();
      this.refreshStaticTexts();
    });
    this.addHudButton(padX, 31, 76, 36, 0xf5b82e, (txt) => (this.padBtnText = txt), () => {
      synth8Bit.playUiClick();
      this.dpadEnabled = !this.dpadEnabled;
      this.touchContainer.setVisible(this.dpadEnabled);
      this.resetTouchControls();
      this.refreshStaticTexts();
    });
  }

  private addHudButton(
    x: number,
    y: number,
    w: number,
    h: number,
    stroke: number,
    assignText: (txt: Phaser.GameObjects.Text) => void,
    onDown: () => void
  ): void {
    const btn = this.add
      .rectangle(x, y, w, h, 0x16324f)
      .setStrokeStyle(2, stroke)
      .setInteractive({ useHandCursor: true });
    const txt = this.add
      .text(x, y, '', {
        fontFamily: '"Courier New", monospace',
        fontSize: this.isMobileLayout ? '12px' : '11px',
        color: '#f6f8fc',
        fontStyle: 'bold',
      })
      .setOrigin(0.5);
    assignText(txt);
    btn.on('pointerdown', onDown);
  }

  public getTouchInput(): { x: number; y: number; busyHeld: boolean } {
    return {
      x: this.stickVector.x,
      y: this.stickVector.y,
      busyHeld: this.touchBusyHeld,
    };
  }

  public isPointerOverHud(screenX: number, screenY: number): boolean {
    if (screenY <= this.topBarHeight + 4) return true;
    if (this.resultVisible || this.dialogueContainer.visible) return true;

    if (this.machineContainer.visible) {
      const mx = this.machineContainer.x;
      const my = this.machineContainer.y;
      if (Math.abs(screenX - mx) <= 130 && Math.abs(screenY - my) <= 28) return true;
    }

    if (this.dpadEnabled) {
      if (Math.hypot(screenX - this.stickOrigin.x, screenY - this.stickOrigin.y) <= 102) {
        return true;
      }
      if (Math.hypot(screenX - this.busyBtnPos.x, screenY - this.busyBtnPos.y) <= 78) {
        return true;
      }
    }
    return false;
  }

  private buildDialogueOverlay(): void {
    const { width, height } = this.scale;
    const panelW = this.isPortrait ? width - 22 : Math.min(720, width - 80);
    const panelH = this.isPortrait ? 304 : this.isMobileLayout ? 228 : 210;
    // Always place dialogue ABOVE the bottom touch control zone so the pad remains visible & unobstructed
    const cy = this.isPortrait
      ? Math.max(this.topBarHeight + panelH / 2 + 16, Math.min(height - 200 - panelH / 2, height * 0.42))
      : this.isMobileLayout
        ? height * 0.44
        : 468;

    this.dialogueContainer = this.add.container(width / 2, cy).setVisible(false).setDepth(100);

    const panel = this.add.rectangle(0, 0, panelW, panelH, 0x0b1623, 0.97).setStrokeStyle(3, 0xf5b82e);
    const portraitX = -panelW / 2 + 48;
    const portraitY = -panelH / 2 + 60;
    const portraitBg = this.add
      .rectangle(portraitX, portraitY, 68, 68, 0x16324f)
      .setStrokeStyle(2, 0xe64545);
    const portrait = this.add.sprite(portraitX, portraitY, 'tourist', 4).setScale(1.0);

    const textLeft = portraitX + 46;
    this.dialogueTitle = this.add.text(textLeft, -panelH / 2 + 16, '', {
      fontFamily: '"Courier New", monospace',
      fontSize: this.isMobileLayout ? '15px' : '14px',
      color: '#e64545',
      fontStyle: 'bold',
    });

    this.dialogueTimerText = this.add.text(panelW / 2 - 70, -panelH / 2 + 15, '5.0s', {
      fontFamily: '"Courier New", monospace',
      fontSize: this.isMobileLayout ? '18px' : '16px',
      color: '#f5b82e',
      fontStyle: 'bold',
    });

    this.dialogueTimerMaxW = panelW - 124;
    const timerBg = this.add
      .rectangle(textLeft, -panelH / 2 + 44, this.dialogueTimerMaxW, 9, 0x1b2230)
      .setOrigin(0, 0.5);
    this.dialogueTimerBar = this.add
      .rectangle(textLeft, -panelH / 2 + 44, this.dialogueTimerMaxW, 9, 0xf5b82e)
      .setOrigin(0, 0.5);

    this.dialogueQuestionText = this.add.text(textLeft, -panelH / 2 + 58, '', {
      fontFamily: '"Courier New", monospace',
      fontSize: this.isMobileLayout ? '17px' : '17px',
      color: '#ffffff',
      wordWrap: { width: this.dialogueTimerMaxW },
    });

    this.dialogueFeedbackText = this.add
      .text(0, this.isPortrait ? 4 : 10, '', {
        fontFamily: '"Courier New", monospace',
        fontSize: this.isMobileLayout ? '15px' : '15px',
        color: '#7ad46e',
        fontStyle: 'bold',
        align: 'center',
        wordWrap: { width: panelW - 30 },
      })
      .setOrigin(0.5);

    const makeChoiceBtn = (
      x: number,
      y: number,
      w: number,
      h: number,
      fill: number,
      hoverFill: number,
      choice: DialogueChoice
    ) => {
      const rect = this.add
        .rectangle(x, y, w, h, fill)
        .setStrokeStyle(2, 0xf6f8fc)
        .setInteractive({ useHandCursor: true });
      const label = this.add
        .text(x, y, '', {
          fontFamily: '"Courier New", monospace',
          fontSize: this.isMobileLayout ? '17px' : '15px',
          color: '#0b1623',
          fontStyle: 'bold',
        })
        .setOrigin(0.5);

      rect.on('pointerover', () => rect.setFillStyle(hoverFill));
      rect.on('pointerout', () => rect.setFillStyle(fill));
      rect.on('pointerdown', () => this.emitChoice(choice));
      return { rect, label };
    };

    const yesBtn = this.isPortrait
      ? makeChoiceBtn(-panelW * 0.24, 56, panelW * 0.44, 52, 0x4992e8, 0x7ae7ff, 'YES')
      : makeChoiceBtn(-panelW * 0.31, 66, panelW * 0.26, 48, 0x4992e8, 0x7ae7ff, 'YES');
    const noBtn = this.isPortrait
      ? makeChoiceBtn(panelW * 0.24, 56, panelW * 0.44, 52, 0xe64545, 0xff7676, 'NO')
      : makeChoiceBtn(-panelW * 0.02, 66, panelW * 0.26, 48, 0xe64545, 0xff7676, 'NO');
    const gromBtn = this.isPortrait
      ? makeChoiceBtn(0, 118, panelW - 28, 52, 0x54b948, 0x7ad46e, 'GROMENAGUER')
      : makeChoiceBtn(panelW * 0.30, 66, panelW * 0.32, 48, 0x54b948, 0x7ad46e, 'GROMENAGUER');

    this.btnYesText = yesBtn.label;
    this.btnNoText = noBtn.label;
    this.btnGromText = gromBtn.label;

    this.dialogueContainer.add([
      panel,
      portraitBg,
      portrait,
      this.dialogueTitle,
      this.dialogueTimerText,
      timerBg,
      this.dialogueTimerBar,
      this.dialogueQuestionText,
      this.dialogueFeedbackText,
      yesBtn.rect,
      yesBtn.label,
      noBtn.rect,
      noBtn.label,
      gromBtn.rect,
      gromBtn.label,
    ]);
  }

  private buildAnalogTouchPad(): void {
    const { width, height } = this.scale;
    this.touchContainer = this.add.container(0, 0).setVisible(this.dpadEnabled).setDepth(55);

    this.stickOrigin = this.isPortrait
      ? { x: 96, y: height - 96 }
      : { x: 98, y: height - 92 };
    this.stickMaxRadius = this.isPortrait ? 46 : 44;

    const outerRadius = this.isPortrait ? 64 : 60;
    const baseRing = this.add
      .circle(this.stickOrigin.x, this.stickOrigin.y, outerRadius, 0x0b1623, 0.78)
      .setStrokeStyle(3, 0x7ae7ff, 0.92);
    const innerGuide = this.add
      .circle(this.stickOrigin.x, this.stickOrigin.y, outerRadius * 0.5, 0x16324f, 0.5)
      .setStrokeStyle(1, 0x1e78be, 0.75);

    const guideGfx = this.add.graphics();
    guideGfx.lineStyle(2, 0x7ae7ff, 0.4);
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4;
      guideGfx.beginPath();
      guideGfx.moveTo(
        this.stickOrigin.x + Math.cos(a) * (outerRadius - 12),
        this.stickOrigin.y + Math.sin(a) * (outerRadius - 12)
      );
      guideGfx.lineTo(
        this.stickOrigin.x + Math.cos(a) * (outerRadius - 3),
        this.stickOrigin.y + Math.sin(a) * (outerRadius - 3)
      );
      guideGfx.strokePath();
    }

    this.stickKnob = this.add
      .circle(this.stickOrigin.x, this.stickOrigin.y, this.isPortrait ? 28 : 26, 0x1e78be, 0.96)
      .setStrokeStyle(3, 0xf6f8fc);

    // Large circular Fake-Busy Hold Button on bottom-right
    this.busyBtnPos = this.isPortrait
      ? { x: width - 84, y: height - 96 }
      : { x: width - 92, y: height - 92 };
    const busyRadius = this.isPortrait ? 50 : 46;

    this.busyCircle = this.add
      .circle(this.busyBtnPos.x, this.busyBtnPos.y, busyRadius, 0x184d8c, 0.9)
      .setStrokeStyle(3, 0x54b948);
    const busyLbl = this.add
      .text(this.busyBtnPos.x, this.busyBtnPos.y, 'FAKE\nBUSY', {
        fontFamily: '"Courier New", monospace',
        fontSize: this.isMobileLayout ? '15px' : '14px',
        color: '#f6f8fc',
        fontStyle: 'bold',
        align: 'center',
      })
      .setOrigin(0.5);

    this.touchContainer.add([baseRing, innerGuide, guideGfx, this.stickKnob, this.busyCircle, busyLbl]);

    const updateStickFromPointer = (pointer: Phaser.Input.Pointer) => {
      const dx = pointer.x - this.stickOrigin.x;
      const dy = pointer.y - this.stickOrigin.y;
      const dist = Math.hypot(dx, dy);
      const clamped = Math.min(dist, this.stickMaxRadius);
      const nx = dist > 0 ? dx / dist : 0;
      const ny = dist > 0 ? dy / dist : 0;

      this.stickKnob.setPosition(
        this.stickOrigin.x + nx * clamped,
        this.stickOrigin.y + ny * clamped
      );

      this.stickVector = dist < 8 ? { x: 0, y: 0 } : { x: nx, y: ny };
    };

    this.input.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      if (!this.dpadEnabled || this.resultVisible || this.dialogueContainer.visible) return;
      if (pointer.y <= this.topBarHeight + 4) return;

      const distStick = Math.hypot(pointer.x - this.stickOrigin.x, pointer.y - this.stickOrigin.y);
      if (this.activeStickPointerId === null && distStick <= 102) {
        this.activeStickPointerId = pointer.id;
        updateStickFromPointer(pointer);
        return;
      }

      const distBusy = Math.hypot(pointer.x - this.busyBtnPos.x, pointer.y - this.busyBtnPos.y);
      if (this.activeBusyPointerId === null && distBusy <= 78) {
        this.activeBusyPointerId = pointer.id;
        this.touchBusyHeld = true;
        this.busyCircle.setFillStyle(0x54b948, 0.95);
      }
    });

    this.input.on('pointermove', (pointer: Phaser.Input.Pointer) => {
      if (pointer.id === this.activeStickPointerId) {
        updateStickFromPointer(pointer);
      }
    });

    const onPointerRelease = (pointer: Phaser.Input.Pointer) => {
      if (pointer.id === this.activeStickPointerId) {
        this.activeStickPointerId = null;
        this.stickKnob.setPosition(this.stickOrigin.x, this.stickOrigin.y);
        this.stickVector = { x: 0, y: 0 };
      }
      if (pointer.id === this.activeBusyPointerId) {
        this.activeBusyPointerId = null;
        this.touchBusyHeld = false;
        this.busyCircle.setFillStyle(0x184d8c, 0.9);
      }
    };
    this.input.on('pointerup', onPointerRelease);
    this.input.on('pointerupoutside', onPointerRelease);
  }

  private resetTouchControls(): void {
    this.activeStickPointerId = null;
    this.stickVector = { x: 0, y: 0 };
    if (this.stickKnob) {
      this.stickKnob.setPosition(this.stickOrigin.x, this.stickOrigin.y);
    }
    this.activeBusyPointerId = null;
    this.touchBusyHeld = false;
    if (this.busyCircle) {
      this.busyCircle.setFillStyle(0x184d8c, 0.9);
    }
    if (this.touchContainer) {
      this.touchContainer.setVisible(this.dpadEnabled);
      this.touchContainer.setAlpha(this.dialogueContainer?.visible ? 0.35 : 1);
    }
  }

  private buildMachineWidget(): void {
    const { width, height } = this.scale;
    const wy = this.isPortrait ? height - 188 : height - 34;
    const boxW = this.isPortrait ? 240 : 260;
    this.machineBarW = boxW - 44;
    this.machineContainer = this.add.container(width / 2, wy).setVisible(false).setDepth(60);

    this.machineBg = this.add
      .rectangle(0, 0, boxW, 46, 0x132740, 0.94)
      .setStrokeStyle(2, 0xf5b82e)
      .setInteractive({ useHandCursor: true });

    this.machineLabel = this.add
      .text(0, -7, '', {
        fontFamily: '"Courier New", monospace',
        fontSize: this.isMobileLayout ? '14px' : '13px',
        color: '#f5b82e',
        fontStyle: 'bold',
      })
      .setOrigin(0.5);

    const battTrack = this.add
      .rectangle(-this.machineBarW / 2, 11, this.machineBarW, 8, 0x1b2230)
      .setOrigin(0, 0.5);
    this.machineBatteryFill = this.add
      .rectangle(-this.machineBarW / 2, 11, this.machineBarW, 8, 0x7ae7ff)
      .setOrigin(0, 0.5);

    this.machineBg.on('pointerdown', () => {
      this.scene.get('TerminalScene').events.emit('machine:toggle');
    });

    this.machineContainer.add([this.machineBg, this.machineLabel, battTrack, this.machineBatteryFill]);
  }

  private emitChoice(choice: DialogueChoice): void {
    if (!this.dialogueButtonsActive) return;
    this.dialogueButtonsActive = false;
    synth8Bit.playUiClick();
    this.scene.get('TerminalScene').events.emit('dialogue:choose', choice);
  }

  private openDialogue(prompt: TouristPrompt): void {
    const t = i18n.t();
    this.dialogueButtonsActive = true;
    this.dialogueTitle.setText(`${t.touristLabel} · ${t.dialoguePromptHint}`);
    this.dialogueQuestionText.setText(`"${prompt.englishLine}"`);
    this.dialogueFeedbackText.setText('');
    this.dialogueContainer.setVisible(true);
    this.resetTouchControls();
    this.refreshStaticTexts();
  }

  private updateDialogueTimer(remainingSec: number, maxSec: number): void {
    const ratio = Phaser.Math.Clamp(remainingSec / maxSec, 0, 1);
    this.dialogueTimerText.setText(`${Math.max(0, remainingSec).toFixed(1)}s`);
    this.dialogueTimerBar.width = this.dialogueTimerMaxW * ratio;
    this.dialogueTimerBar.setFillStyle(ratio < 0.3 ? 0xe64545 : 0xf5b82e);
  }

  private showDialogueOutcome(outcome: EncounterOutcome): void {
    this.dialogueButtonsActive = false;
    this.dialogueFeedbackText.setColor(outcome.success ? '#7ad46e' : '#ff7676');
    this.dialogueFeedbackText.setText(
      `Óscar: "${outcome.oscarLine}"\nTourist: "${outcome.touristReaction}"`
    );
  }

  private closeDialogue(): void {
    this.dialogueButtonsActive = false;
    this.dialogueContainer.setVisible(false);
    this.resetTouchControls();
  }

  private applyHudSnapshot(snap: HudStateSnapshot): void {
    this.lastHud = snap;
    const t = i18n.t();

    this.levelText.setText(t.levelNames[snap.levelId] ?? snap.levelId);

    const sec = Math.max(0, Math.ceil(snap.timeRemainingSec));
    const mins = Math.floor(sec / 60);
    const rem = sec % 60;
    this.clockText.setText(`${String(mins).padStart(2, '0')}:${String(rem).padStart(2, '0')}`);

    if (sec <= 7 && sec > 0) {
      this.clockText.setColor('#ff7676');
    } else if (sec <= 15 && sec > 0) {
      this.clockText.setColor('#f5b82e');
    } else {
      this.clockText.setColor(
        snap.exitUnlocked && snap.winMode === 'survive_then_exit' ? '#7ad46e' : '#7ae7ff'
      );
    }

    if (snap.winMode === 'reach_exit') {
      this.exitStatusText.setText(t.hudReachExitBefore00).setColor('#7ad46e');
    } else {
      this.exitStatusText.setText(snap.exitUnlocked ? t.hudExitOpen : t.hudExitWait);
      this.exitStatusText.setColor(snap.exitUnlocked ? '#7ad46e' : '#f5b82e');
    }

    if (snap.exitUnlocked && typeof snap.exitAngleRad === 'number') {
      this.exitCompassArrow.setVisible(true).setRotation(snap.exitAngleRad);
    } else {
      this.exitCompassArrow.setVisible(false);
    }

    const pct = Math.round(Phaser.Math.Clamp(snap.marronPct, 0, 100));
    this.marronText.setText(`${t.hudMarronMeter}: ${pct}%`);
    this.marronBarFill.width = Math.max(2, (this.marronBarWidth * pct) / 100);
    const barCol = pct >= 75 ? 0xe64545 : pct >= 45 ? 0xf5b82e : 0x54b948;
    this.marronBarFill.setFillStyle(barCol);

    if (snap.isFakeBusy) {
      this.busyBadgeBg.setFillStyle(0x2e6f40).setStrokeStyle(2, 0x7ad46e);
      this.busyBadgeText.setText(t.hudFakeBusy).setColor('#ffffff');
    } else {
      this.busyBadgeBg.setFillStyle(0x1a2c44).setStrokeStyle(2, 0x45556c);
      this.busyBadgeText.setText(this.isPortrait ? 'BUSY' : t.hudFakeBusyReady).setColor('#cfd8e3');
    }

    if (snap.hasMachine) {
      this.machineContainer.setVisible(true);
      const batt = Phaser.Math.Clamp(snap.machineBatteryPct ?? 0, 0, 100);
      this.machineBatteryFill.width = Math.max(2, (this.machineBarW * batt) / 100);
      this.machineBatteryFill.setFillStyle(batt < 25 ? 0xe64545 : 0x7ae7ff);
      if (snap.isRidingMachine) {
        this.machineBg.setFillStyle(0x1b456e, 0.95).setStrokeStyle(2, 0x7ae7ff);
        this.machineLabel.setText(t.hudDismountMachine).setColor('#7ae7ff');
      } else if (snap.canMountMachine) {
        this.machineBg.setFillStyle(0x2e6f40, 0.95).setStrokeStyle(2, 0x7ad46e);
        this.machineLabel.setText(t.hudRideMachine).setColor('#ffffff');
      } else {
        this.machineBg.setFillStyle(0x132740, 0.88).setStrokeStyle(2, 0x45556c);
        this.machineLabel.setText(`${t.hudRideMachine} (${Math.round(batt)}%)`).setColor('#9ab0c7');
      }
    } else {
      this.machineContainer.setVisible(false);
    }
  }

  private showToast(msg: string, color = '#f5b82e'): void {
    this.toastText.setText(msg).setColor(color);
    this.toastContainer.setVisible(true).setAlpha(1);
    this.tweens.killTweensOf(this.toastContainer);
    this.tweens.add({
      targets: this.toastContainer,
      alpha: 0,
      delay: 1900,
      duration: 500,
      onComplete: () => this.toastContainer.setVisible(false),
    });
  }

  private showEndModal(payload: EndResultPayload): void {
    const t = i18n.t();
    this.resultVisible = true;
    this.dialogueContainer.setVisible(false);
    this.resetTouchControls();
    this.resultContainer.removeAll(true);
    this.resultContainer.setVisible(true).setDepth(200);

    const accent = payload.won ? 0x54b948 : 0xe64545;
    const nextLevelId = payload.won ? getNextLevelId(payload.levelId) : null;
    const modalWidth = this.isPortrait ? this.scale.width - 24 : nextLevelId ? 650 : 560;
    const modalHeight = this.isPortrait ? 400 : 310;
    const bg = this.add.rectangle(0, 0, modalWidth, modalHeight, 0x0b1623, 0.97).setStrokeStyle(4, accent);

    const headline = payload.won
      ? t.winTitle
      : payload.lossReason === 'timeout'
        ? t.loseTimeoutTitle
        : t.loseTitle;
    const subtitle = payload.won
      ? t.winSubtitle
      : payload.lossReason === 'timeout'
        ? t.loseTimeoutSubtitle
        : t.loseSubtitle;

    const title = this.add
      .text(0, -modalHeight / 2 + 44, headline, {
        fontFamily: '"Courier New", monospace',
        fontSize: this.isMobileLayout ? '22px' : '24px',
        color: payload.won ? '#7ad46e' : '#ff7676',
        fontStyle: 'bold',
        align: 'center',
        wordWrap: { width: modalWidth - 36 },
      })
      .setOrigin(0.5);

    const sub = this.add
      .text(0, -modalHeight / 2 + 96, subtitle, {
        fontFamily: '"Courier New", monospace',
        fontSize: this.isMobileLayout ? '15px' : '14px',
        color: '#e8edf2',
        align: 'center',
        wordWrap: { width: modalWidth - 40 },
      })
      .setOrigin(0.5);

    const stats = this.add
      .text(
        0,
        this.isPortrait ? -16 : 4,
        `${t.statMarron}: ${Math.round(payload.marronPct)}%\n${t.statGromenaguers}: ${payload.gromenaguerWins}\n${t.statTimeLeft}: ${Math.max(0, Math.ceil(payload.timeRemainingSec))}s`,
        {
          fontFamily: '"Courier New", monospace',
          fontSize: this.isMobileLayout ? '17px' : '16px',
          color: '#7ae7ff',
          align: 'center',
          lineSpacing: 8,
        }
      )
      .setOrigin(0.5);

    const makeModalBtn = (
      bx: number,
      by: number,
      bw: number,
      bh: number,
      fill: number,
      label: string,
      textColor: string,
      onClick: () => void
    ) => {
      const rect = this.add
        .rectangle(bx, by, bw, bh, fill)
        .setStrokeStyle(2, 0xf6f8fc)
        .setInteractive({ useHandCursor: true });
      const txt = this.add
        .text(bx, by, label, {
          fontFamily: '"Courier New", monospace',
          fontSize: this.isMobileLayout ? '15px' : '14px',
          color: textColor,
          fontStyle: 'bold',
        })
        .setOrigin(0.5);
      rect.on('pointerdown', onClick);
      return [rect, txt];
    };

    const buttons: Phaser.GameObjects.GameObject[] = [];
    if (this.isPortrait) {
      const halfW = (modalWidth - 48) / 2;
      if (nextLevelId) {
        buttons.push(
          ...makeModalBtn(0, 76, modalWidth - 36, 52, 0x54b948, t.btnNextShift, '#0b1623', () => {
            synth8Bit.playPaChime();
            this.scene.stop('TerminalScene');
            this.scene.start('TerminalScene', { levelId: nextLevelId });
          }),
          ...makeModalBtn(-halfW / 2 - 6, 140, halfW, 52, 0x1e78be, t.btnRetry, '#f6f8fc', () => {
            synth8Bit.playPaChime();
            this.scene.stop('TerminalScene');
            this.scene.start('TerminalScene', { levelId: payload.levelId });
          }),
          ...makeModalBtn(halfW / 2 + 6, 140, halfW, 52, 0x2e3a4d, t.btnBackTitle, '#f6f8fc', () => {
            synth8Bit.playUiClick();
            this.scene.stop('HudScene');
            this.scene.stop('TerminalScene');
            this.scene.start('TitleScene', { selectedLevelId: nextLevelId });
          })
        );
      } else {
        buttons.push(
          ...makeModalBtn(-halfW / 2 - 6, 118, halfW, 54, 0x54b948, t.btnRetry, '#0b1623', () => {
            synth8Bit.playPaChime();
            this.scene.stop('TerminalScene');
            this.scene.start('TerminalScene', { levelId: payload.levelId });
          }),
          ...makeModalBtn(halfW / 2 + 6, 118, halfW, 54, 0x1e78be, t.btnBackTitle, '#f6f8fc', () => {
            synth8Bit.playUiClick();
            this.scene.stop('HudScene');
            this.scene.stop('TerminalScene');
            this.scene.start('TitleScene', { selectedLevelId: payload.levelId });
          })
        );
      }
    } else if (nextLevelId) {
      buttons.push(
        ...makeModalBtn(-205, 98, 185, 46, 0x54b948, t.btnNextShift, '#0b1623', () => {
          synth8Bit.playPaChime();
          this.scene.stop('TerminalScene');
          this.scene.start('TerminalScene', { levelId: nextLevelId });
        }),
        ...makeModalBtn(0, 98, 185, 46, 0x1e78be, t.btnRetry, '#f6f8fc', () => {
          synth8Bit.playPaChime();
          this.scene.stop('TerminalScene');
          this.scene.start('TerminalScene', { levelId: payload.levelId });
        }),
        ...makeModalBtn(205, 98, 185, 46, 0x2e3a4d, t.btnBackTitle, '#f6f8fc', () => {
          synth8Bit.playUiClick();
          this.scene.stop('HudScene');
          this.scene.stop('TerminalScene');
          this.scene.start('TitleScene', { selectedLevelId: nextLevelId });
        })
      );
    } else {
      buttons.push(
        ...makeModalBtn(-120, 98, 200, 46, 0x54b948, t.btnRetry, '#0b1623', () => {
          synth8Bit.playPaChime();
          this.scene.stop('TerminalScene');
          this.scene.start('TerminalScene', { levelId: payload.levelId });
        }),
        ...makeModalBtn(120, 98, 200, 46, 0x1e78be, t.btnBackTitle, '#f6f8fc', () => {
          synth8Bit.playUiClick();
          this.scene.stop('HudScene');
          this.scene.stop('TerminalScene');
          this.scene.start('TitleScene', { selectedLevelId: payload.levelId });
        })
      );
    }

    this.resultContainer.add([bg, title, sub, stats, ...buttons]);
  }

  private refreshStaticTexts(): void {
    const t = i18n.t();
    this.langBtnText.setText(i18n.getLang() === 'GROMENAGUER' ? 'GROM' : i18n.getLang());
    this.muteBtnText.setText(synth8Bit.isMuted() ? (this.isPortrait ? 'OFF' : t.hudUnmute) : (this.isPortrait ? 'ON' : t.hudMute));
    this.padBtnText.setText(this.dpadEnabled ? (this.isPortrait ? 'PAD✓' : t.hudDpadOn) : (this.isPortrait ? 'PAD✕' : t.hudDpadOff));
    this.btnYesText.setText(t.btnYes);
    this.btnNoText.setText(t.btnNo);
    this.btnGromText.setText(t.btnGromenaguer);
    this.applyHudSnapshot(this.lastHud);
  }
}
