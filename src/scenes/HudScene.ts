import Phaser from 'phaser';
import { synth8Bit } from '../audio/synth8bit.ts';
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
  private clockText!: Phaser.GameObjects.Text;
  private marronText!: Phaser.GameObjects.Text;
  private marronBarFill!: Phaser.GameObjects.Rectangle;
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
  private dialogueQuestionText!: Phaser.GameObjects.Text;
  private dialogueFeedbackText!: Phaser.GameObjects.Text;
  private btnYesText!: Phaser.GameObjects.Text;
  private btnNoText!: Phaser.GameObjects.Text;
  private btnGromText!: Phaser.GameObjects.Text;
  private dialogueButtonsActive = false;

  // Virtual Touch D-Pad
  private touchContainer!: Phaser.GameObjects.Container;
  private dpadEnabled = false;
  private dpadVector = { x: 0, y: 0 };
  private touchBusyHeld = false;

  // End-of-Shift Overlay
  private resultContainer!: Phaser.GameObjects.Container;

  // Cleaning Machine HUD Widget (TERM-03)
  private machineContainer!: Phaser.GameObjects.Container;
  private machineBg!: Phaser.GameObjects.Rectangle;
  private machineLabel!: Phaser.GameObjects.Text;
  private machineBatteryFill!: Phaser.GameObjects.Rectangle;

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
    const { width } = this.scale;

    this.dpadEnabled =
      typeof window !== 'undefined' &&
      Boolean(
        window.matchMedia?.('(pointer: coarse)').matches ||
          ('ontouchstart' in window && window.innerWidth < 900)
      );

    // Top HUD Bar
    this.add.rectangle(width / 2, 30, width, 60, 0x0b1623, 0.94).setStrokeStyle(2, 0x005596);

    this.levelText = this.add.text(16, 10, '', {
      fontFamily: '"Courier New", monospace',
      fontSize: '15px',
      color: '#f6f8fc',
      fontStyle: 'bold',
    });

    this.exitStatusText = this.add.text(16, 32, '', {
      fontFamily: '"Courier New", monospace',
      fontSize: '13px',
      color: '#f5b82e',
      fontStyle: 'bold',
    });

    // Shift Clock
    this.add.rectangle(360, 30, 128, 42, 0x132740).setStrokeStyle(2, 0x1e78be);
    this.clockText = this.add
      .text(360, 30, '01:00', {
        fontFamily: '"Courier New", monospace',
        fontSize: '18px',
        color: '#7ae7ff',
        fontStyle: 'bold',
      })
      .setOrigin(0.5);

    // Marrón Meter
    this.add.rectangle(534, 30, 196, 42, 0x132740).setStrokeStyle(2, 0x1e78be);
    this.marronText = this.add.text(444, 12, '', {
      fontFamily: '"Courier New", monospace',
      fontSize: '12px',
      color: '#e8edf2',
      fontStyle: 'bold',
    });
    this.add.rectangle(444, 38, 178, 10, 0x1b2230).setOrigin(0, 0.5);
    this.marronBarFill = this.add.rectangle(444, 38, 2, 10, 0x54b948).setOrigin(0, 0.5);

    // Fake-Busy Badge
    this.busyBadgeBg = this.add.rectangle(692, 30, 104, 38, 0x1a2c44).setStrokeStyle(2, 0x45556c);
    this.busyBadgeText = this.add
      .text(692, 30, '', {
        fontFamily: '"Courier New", monospace',
        fontSize: '11px',
        color: '#cfd8e3',
        fontStyle: 'bold',
        align: 'center',
      })
      .setOrigin(0.5);

    // Quick HUD Buttons: Lang, Mute, D-Pad
    const langBtn = this.add
      .rectangle(790, 30, 78, 34, 0x16324f)
      .setStrokeStyle(2, 0x54b948)
      .setInteractive({ useHandCursor: true });
    this.langBtnText = this.add
      .text(790, 30, '', {
        fontFamily: '"Courier New", monospace',
        fontSize: '12px',
        color: '#f6f8fc',
        fontStyle: 'bold',
      })
      .setOrigin(0.5);
    langBtn.on('pointerdown', () => {
      synth8Bit.playUiClick();
      i18n.cycleLang();
      this.refreshStaticTexts();
    });

    const muteBtn = this.add
      .rectangle(878, 30, 82, 34, 0x16324f)
      .setStrokeStyle(2, 0x1e78be)
      .setInteractive({ useHandCursor: true });
    this.muteBtnText = this.add
      .text(878, 30, '', {
        fontFamily: '"Courier New", monospace',
        fontSize: '11px',
        color: '#f6f8fc',
        fontStyle: 'bold',
      })
      .setOrigin(0.5);
    muteBtn.on('pointerdown', () => {
      synth8Bit.unlock();
      synth8Bit.toggleMute();
      if (!synth8Bit.isMuted()) synth8Bit.startBgm();
      synth8Bit.playUiClick();
      this.refreshStaticTexts();
    });

    const padBtn = this.add
      .rectangle(968, 30, 82, 34, 0x16324f)
      .setStrokeStyle(2, 0xf5b82e)
      .setInteractive({ useHandCursor: true });
    this.padBtnText = this.add
      .text(968, 30, '', {
        fontFamily: '"Courier New", monospace',
        fontSize: '11px',
        color: '#f6f8fc',
        fontStyle: 'bold',
      })
      .setOrigin(0.5);
    padBtn.on('pointerdown', () => {
      synth8Bit.playUiClick();
      this.dpadEnabled = !this.dpadEnabled;
      this.touchContainer.setVisible(this.dpadEnabled);
      this.refreshStaticTexts();
    });

    // Toast Notification
    this.toastContainer = this.add.container(width / 2, 84).setVisible(false);
    const toastBg = this.add.rectangle(0, 0, 560, 32, 0x0b1623, 0.92).setStrokeStyle(2, 0xf5b82e);
    this.toastText = this.add
      .text(0, 0, '', {
        fontFamily: '"Courier New", monospace',
        fontSize: '14px',
        color: '#f5b82e',
        fontStyle: 'bold',
      })
      .setOrigin(0.5);
    this.toastContainer.add([toastBg, this.toastText]);

    this.buildDialogueOverlay();
    this.buildTouchControls();
    this.buildMachineWidget();
    this.resultContainer = this.add.container(width / 2, 320).setVisible(false);

    // Keyboard shortcuts 1, 2, 3 for dialogue
    this.input.keyboard?.on('keydown-ONE', () => this.emitChoice('YES'));
    this.input.keyboard?.on('keydown-TWO', () => this.emitChoice('NO'));
    this.input.keyboard?.on('keydown-THREE', () => this.emitChoice('GROMENAGUER'));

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

  public getTouchInput(): { x: number; y: number; busyHeld: boolean } {
    return {
      x: this.dpadVector.x,
      y: this.dpadVector.y,
      busyHeld: this.touchBusyHeld,
    };
  }

  private buildDialogueOverlay(): void {
    const { width } = this.scale;
    this.dialogueContainer = this.add.container(width / 2, 488).setVisible(false).setDepth(100);

    const panel = this.add.rectangle(0, 0, 760, 210, 0x0b1623, 0.96).setStrokeStyle(3, 0xf5b82e);
    const portraitBg = this.add.rectangle(-318, -32, 74, 74, 0x16324f).setStrokeStyle(2, 0xe64545);
    const portrait = this.add.sprite(-318, -32, 'tourist', 4).setScale(1.1);

    this.dialogueTitle = this.add.text(-264, -78, '', {
      fontFamily: '"Courier New", monospace',
      fontSize: '14px',
      color: '#e64545',
      fontStyle: 'bold',
    });

    this.dialogueTimerText = this.add.text(285, -78, '5.0s', {
      fontFamily: '"Courier New", monospace',
      fontSize: '16px',
      color: '#f5b82e',
      fontStyle: 'bold',
    });

    const timerBg = this.add.rectangle(-264, -54, 620, 8, 0x1b2230).setOrigin(0, 0.5);
    this.dialogueTimerBar = this.add.rectangle(-264, -54, 620, 8, 0xf5b82e).setOrigin(0, 0.5);

    this.dialogueQuestionText = this.add.text(-264, -36, '', {
      fontFamily: '"Courier New", monospace',
      fontSize: '17px',
      color: '#ffffff',
      wordWrap: { width: 615 },
    });

    this.dialogueFeedbackText = this.add
      .text(0, 12, '', {
        fontFamily: '"Courier New", monospace',
        fontSize: '15px',
        color: '#7ad46e',
        fontStyle: 'bold',
        align: 'center',
        wordWrap: { width: 710 },
      })
      .setOrigin(0.5);

    const makeChoiceBtn = (
      x: number,
      w: number,
      fill: number,
      hoverFill: number,
      choice: DialogueChoice
    ) => {
      const rect = this.add
        .rectangle(x, 66, w, 46, fill)
        .setStrokeStyle(2, 0xf6f8fc)
        .setInteractive({ useHandCursor: true });
      const label = this.add
        .text(x, 66, '', {
          fontFamily: '"Courier New", monospace',
          fontSize: '15px',
          color: '#0b1623',
          fontStyle: 'bold',
        })
        .setOrigin(0.5);

      rect.on('pointerover', () => rect.setFillStyle(hoverFill));
      rect.on('pointerout', () => rect.setFillStyle(fill));
      rect.on('pointerdown', () => this.emitChoice(choice));
      return { rect, label };
    };

    const yesBtn = makeChoiceBtn(-235, 195, 0x4992e8, 0x7ae7ff, 'YES');
    const noBtn = makeChoiceBtn(-15, 195, 0xe64545, 0xff7676, 'NO');
    const gromBtn = makeChoiceBtn(225, 240, 0x54b948, 0x7ad46e, 'GROMENAGUER');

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

  private buildTouchControls(): void {
    const { width, height } = this.scale;
    this.touchContainer = this.add.container(0, 0).setVisible(this.dpadEnabled).setDepth(50);

    const makeDirBtn = (x: number, y: number, label: string, vx: number, vy: number) => {
      const r = this.add
        .rectangle(x, y, 48, 44, 0x132740, 0.85)
        .setStrokeStyle(2, 0x7ae7ff)
        .setInteractive({ useHandCursor: true });
      const txt = this.add
        .text(x, y, label, {
          fontFamily: '"Courier New", monospace',
          fontSize: '18px',
          color: '#f6f8fc',
          fontStyle: 'bold',
        })
        .setOrigin(0.5);

      r.on('pointerdown', () => {
        this.dpadVector = { x: vx, y: vy };
        r.setFillStyle(0x1e78be, 0.95);
      });
      const release = () => {
        if (this.dpadVector.x === vx && this.dpadVector.y === vy) {
          this.dpadVector = { x: 0, y: 0 };
        }
        r.setFillStyle(0x132740, 0.85);
      };
      r.on('pointerup', release);
      r.on('pointerout', release);
      this.touchContainer.add([r, txt]);
    };

    const baseX = 96;
    const baseY = height - 88;
    makeDirBtn(baseX, baseY - 46, '▲', 0, -1);
    makeDirBtn(baseX, baseY + 46, '▼', 0, 1);
    makeDirBtn(baseX - 52, baseY, '◀', -1, 0);
    makeDirBtn(baseX + 52, baseY, '▶', 1, 0);

    const busyRect = this.add
      .rectangle(width - 96, height - 86, 120, 64, 0x184d8c, 0.88)
      .setStrokeStyle(3, 0x54b948)
      .setInteractive({ useHandCursor: true });
    const busyLbl = this.add
      .text(width - 96, height - 86, 'FAKE\nBUSY', {
        fontFamily: '"Courier New", monospace',
        fontSize: '15px',
        color: '#f6f8fc',
        fontStyle: 'bold',
        align: 'center',
      })
      .setOrigin(0.5);

    busyRect.on('pointerdown', () => {
      this.touchBusyHeld = true;
      busyRect.setFillStyle(0x54b948, 0.95);
    });
    const releaseBusy = () => {
      this.touchBusyHeld = false;
      busyRect.setFillStyle(0x184d8c, 0.88);
    };
    busyRect.on('pointerup', releaseBusy);
    busyRect.on('pointerout', releaseBusy);

    this.touchContainer.add([busyRect, busyLbl]);
  }

  private buildMachineWidget(): void {
    const { width, height } = this.scale;
    this.machineContainer = this.add.container(width / 2, height - 34).setVisible(false).setDepth(60);

    this.machineBg = this.add
      .rectangle(0, 0, 260, 44, 0x132740, 0.94)
      .setStrokeStyle(2, 0xf5b82e)
      .setInteractive({ useHandCursor: true });

    this.machineLabel = this.add
      .text(0, -6, '', {
        fontFamily: '"Courier New", monospace',
        fontSize: '13px',
        color: '#f5b82e',
        fontStyle: 'bold',
      })
      .setOrigin(0.5);

    const battTrack = this.add.rectangle(-105, 11, 210, 8, 0x1b2230).setOrigin(0, 0.5);
    this.machineBatteryFill = this.add.rectangle(-105, 11, 210, 8, 0x7ae7ff).setOrigin(0, 0.5);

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
    this.refreshStaticTexts();
  }

  private updateDialogueTimer(remainingSec: number, maxSec: number): void {
    const ratio = Phaser.Math.Clamp(remainingSec / maxSec, 0, 1);
    this.dialogueTimerText.setText(`${Math.max(0, remainingSec).toFixed(1)}s`);
    this.dialogueTimerBar.width = 620 * ratio;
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
      this.clockText.setColor(snap.exitUnlocked && snap.winMode === 'survive_then_exit' ? '#7ad46e' : '#7ae7ff');
    }

    if (snap.winMode === 'reach_exit') {
      this.exitStatusText.setText(t.hudReachExitBefore00).setColor('#7ad46e');
    } else {
      this.exitStatusText.setText(snap.exitUnlocked ? t.hudExitOpen : t.hudExitWait);
      this.exitStatusText.setColor(snap.exitUnlocked ? '#7ad46e' : '#f5b82e');
    }

    const pct = Math.round(Phaser.Math.Clamp(snap.marronPct, 0, 100));
    this.marronText.setText(`${t.hudMarronMeter}: ${pct}%`);
    this.marronBarFill.width = Math.max(2, (178 * pct) / 100);
    const barCol = pct >= 75 ? 0xe64545 : pct >= 45 ? 0xf5b82e : 0x54b948;
    this.marronBarFill.setFillStyle(barCol);

    if (snap.isFakeBusy) {
      this.busyBadgeBg.setFillStyle(0x2e6f40).setStrokeStyle(2, 0x7ad46e);
      this.busyBadgeText.setText(t.hudFakeBusy).setColor('#ffffff');
    } else {
      this.busyBadgeBg.setFillStyle(0x1a2c44).setStrokeStyle(2, 0x45556c);
      this.busyBadgeText.setText(t.hudFakeBusyReady).setColor('#cfd8e3');
    }

    if (snap.hasMachine) {
      this.machineContainer.setVisible(true);
      const batt = Phaser.Math.Clamp(snap.machineBatteryPct ?? 0, 0, 100);
      this.machineBatteryFill.width = Math.max(2, (210 * batt) / 100);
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
    this.resultContainer.removeAll(true);
    this.resultContainer.setVisible(true).setDepth(200);

    const accent = payload.won ? 0x54b948 : 0xe64545;
    const nextLevelId = payload.won ? getNextLevelId(payload.levelId) : null;
    const modalWidth = nextLevelId ? 650 : 560;
    const bg = this.add.rectangle(0, 0, modalWidth, 310, 0x0b1623, 0.96).setStrokeStyle(4, accent);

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
      .text(0, -108, headline, {
        fontFamily: '"Courier New", monospace',
        fontSize: '24px',
        color: payload.won ? '#7ad46e' : '#ff7676',
        fontStyle: 'bold',
      })
      .setOrigin(0.5);

    const sub = this.add
      .text(0, -68, subtitle, {
        fontFamily: '"Courier New", monospace',
        fontSize: '14px',
        color: '#e8edf2',
        align: 'center',
        wordWrap: { width: modalWidth - 50 },
      })
      .setOrigin(0.5);

    const stats = this.add
      .text(
        0,
        4,
        `${t.statMarron}: ${Math.round(payload.marronPct)}%\n${t.statGromenaguers}: ${payload.gromenaguerWins}\n${t.statTimeLeft}: ${Math.max(0, Math.ceil(payload.timeRemainingSec))}s`,
        {
          fontFamily: '"Courier New", monospace',
          fontSize: '16px',
          color: '#7ae7ff',
          align: 'center',
          lineSpacing: 8,
        }
      )
      .setOrigin(0.5);

    const makeModalBtn = (bx: number, bw: number, fill: number, label: string, textColor: string, onClick: () => void) => {
      const rect = this.add
        .rectangle(bx, 98, bw, 46, fill)
        .setStrokeStyle(2, 0xf6f8fc)
        .setInteractive({ useHandCursor: true });
      const txt = this.add
        .text(bx, 98, label, {
          fontFamily: '"Courier New", monospace',
          fontSize: '14px',
          color: textColor,
          fontStyle: 'bold',
        })
        .setOrigin(0.5);
      rect.on('pointerdown', onClick);
      return [rect, txt];
    };

    const buttons: Phaser.GameObjects.GameObject[] = [];
    if (nextLevelId) {
      buttons.push(
        ...makeModalBtn(-205, 185, 0x54b948, t.btnNextShift, '#0b1623', () => {
          synth8Bit.playPaChime();
          this.scene.stop('TerminalScene');
          this.scene.start('TerminalScene', { levelId: nextLevelId });
        }),
        ...makeModalBtn(0, 185, 0x1e78be, t.btnRetry, '#f6f8fc', () => {
          synth8Bit.playPaChime();
          this.scene.stop('TerminalScene');
          this.scene.start('TerminalScene', { levelId: payload.levelId });
        }),
        ...makeModalBtn(205, 185, 0x2e3a4d, t.btnBackTitle, '#f6f8fc', () => {
          synth8Bit.playUiClick();
          this.scene.stop('HudScene');
          this.scene.stop('TerminalScene');
          this.scene.start('TitleScene', { selectedLevelId: nextLevelId });
        })
      );
    } else {
      buttons.push(
        ...makeModalBtn(-120, 200, 0x54b948, t.btnRetry, '#0b1623', () => {
          synth8Bit.playPaChime();
          this.scene.stop('TerminalScene');
          this.scene.start('TerminalScene', { levelId: payload.levelId });
        }),
        ...makeModalBtn(120, 200, 0x1e78be, t.btnBackTitle, '#f6f8fc', () => {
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
    this.muteBtnText.setText(synth8Bit.isMuted() ? t.hudUnmute : t.hudMute);
    this.padBtnText.setText(this.dpadEnabled ? t.hudDpadOn : t.hudDpadOff);
    this.btnYesText.setText(t.btnYes);
    this.btnNoText.setText(t.btnNo);
    this.btnGromText.setText(t.btnGromenaguer);
    this.applyHudSnapshot(this.lastHud);
  }
}
