import Phaser from 'phaser';
import { synth8Bit } from '../audio/synth8bit.ts';
import { cartToIso } from '../core/isometric.ts';
import { i18n } from '../i18n/translations.ts';
import { LEVELS, loadProgress } from '../levels/index.ts';

interface LevelCardUi {
  levelId: string;
  bg: Phaser.GameObjects.Rectangle;
  codeText: Phaser.GameObjects.Text;
  statusText: Phaser.GameObjects.Text;
}

export class TitleScene extends Phaser.Scene {
  private selectedLevelId = 'TERM-01';
  private taglineText!: Phaser.GameObjects.Text;
  private subtitleText!: Phaser.GameObjects.Text;
  private selectLabelText!: Phaser.GameObjects.Text;
  private selectedDescText!: Phaser.GameObjects.Text;
  private startLabel!: Phaser.GameObjects.Text;
  private controlsHeader!: Phaser.GameObjects.Text;
  private controlsDesktopText!: Phaser.GameObjects.Text;
  private controlsTouchText!: Phaser.GameObjects.Text;
  private goalText!: Phaser.GameObjects.Text;
  private langBtnText!: Phaser.GameObjects.Text;
  private muteBtnText!: Phaser.GameObjects.Text;
  private musicHintText!: Phaser.GameObjects.Text;
  private levelCards: LevelCardUi[] = [];

  constructor() {
    super('TitleScene');
  }

  init(data?: { selectedLevelId?: string }): void {
    if (data?.selectedLevelId) {
      this.selectedLevelId = data.selectedLevelId;
    }
  }

  create(): void {
    const { width, height } = this.scale;
    const isPortrait = height > width;
    this.cameras.main.setBackgroundColor('#0c1b2e');
    this.levelCards = [];

    synth8Bit.setUrgencyTier('calm');
    synth8Bit.startBgm();

    const unlockMenuAudio = () => {
      synth8Bit.unlock();
      synth8Bit.startBgm();
      this.refreshAudioHint();
    };
    this.input.once('pointerdown', unlockMenuAudio);
    this.input.keyboard?.once('keydown', unlockMenuAudio);

    // Decorative isometric floor diorama preview
    this.drawMiniDiorama(width / 2, isPortrait ? 248 : 212);

    // Top utility row
    this.musicHintText = this.add
      .text(16, 26, '', {
        fontFamily: '"Courier New", monospace',
        fontSize: isPortrait ? '13px' : '12px',
        color: '#f5b82e',
        fontStyle: 'bold',
      })
      .setOrigin(0, 0.5);

    const langX = isPortrait ? width - 178 : width - 190;
    const muteX = isPortrait ? width - 58 : width - 62;
    const btnH = isPortrait ? 40 : 34;

    const langBtn = this.add
      .rectangle(langX, 30, isPortrait ? 136 : 165, btnH, 0x16324f)
      .setStrokeStyle(2, 0x54b948)
      .setInteractive({ useHandCursor: true });
    this.langBtnText = this.add
      .text(langX, 30, '', {
        fontFamily: '"Courier New", monospace',
        fontSize: '14px',
        color: '#f6f8fc',
        fontStyle: 'bold',
      })
      .setOrigin(0.5);
    langBtn.on('pointerdown', () => {
      synth8Bit.playUiClick();
      i18n.cycleLang();
      this.refreshTexts();
    });

    const muteBtn = this.add
      .rectangle(muteX, 30, 84, btnH, 0x16324f)
      .setStrokeStyle(2, 0x1e78be)
      .setInteractive({ useHandCursor: true });
    this.muteBtnText = this.add
      .text(muteX, 30, '', {
        fontFamily: '"Courier New", monospace',
        fontSize: '13px',
        color: '#f6f8fc',
        fontStyle: 'bold',
      })
      .setOrigin(0.5);
    muteBtn.on('pointerdown', () => {
      synth8Bit.unlock();
      synth8Bit.toggleMute();
      if (!synth8Bit.isMuted()) synth8Bit.startBgm();
      synth8Bit.playUiClick();
      this.refreshTexts();
    });

    // Title Banner
    this.add
      .text(width / 2, isPortrait ? 86 : 62, 'AENAJOB', {
        fontFamily: '"Courier New", monospace',
        fontSize: isPortrait ? '56px' : '54px',
        color: '#f6f8fc',
        fontStyle: 'bold',
        stroke: '#005596',
        strokeThickness: 8,
      })
      .setOrigin(0.5);

    this.taglineText = this.add
      .text(width / 2, isPortrait ? 132 : 108, '', {
        fontFamily: '"Courier New", monospace',
        fontSize: isPortrait ? '17px' : '16px',
        color: '#7ad46e',
        fontStyle: 'bold',
        align: 'center',
        wordWrap: { width: width - 40 },
      })
      .setOrigin(0.5);

    this.subtitleText = this.add
      .text(width / 2, isPortrait ? 168 : 133, '', {
        fontFamily: '"Courier New", monospace',
        fontSize: isPortrait ? '15px' : '14px',
        color: '#d1dbe6',
        align: 'center',
        wordWrap: { width: width - 48 },
      })
      .setOrigin(0.5);

    // Terminal Level Selector
    const selectY = isPortrait ? 390 : 308;
    this.selectLabelText = this.add
      .text(width / 2, selectY, '', {
        fontFamily: '"Courier New", monospace',
        fontSize: isPortrait ? '15px' : '13px',
        color: '#7ae7ff',
        fontStyle: 'bold',
      })
      .setOrigin(0.5);

    if (isPortrait) {
      // 2x2 grid of large tap-friendly cards
      const cardW = 264;
      const cardH = 70;
      const gapX = 18;
      const gapY = 14;
      LEVELS.forEach((lvl, idx) => {
        const col = idx % 2;
        const row = Math.floor(idx / 2);
        const cx = width / 2 + (col === 0 ? -(cardW / 2 + gapX / 2) : cardW / 2 + gapX / 2);
        const cy = 446 + row * (cardH + gapY);
        this.createLevelCard(lvl.id, cx, cy, cardW, cardH, true);
      });
    } else {
      const cardWidth = 196;
      const gap = 16;
      const totalW = LEVELS.length * cardWidth + (LEVELS.length - 1) * gap;
      const startX = width / 2 - totalW / 2 + cardWidth / 2;
      LEVELS.forEach((lvl, idx) => {
        const cx = startX + idx * (cardWidth + gap);
        this.createLevelCard(lvl.id, cx, 350, cardWidth, 54, false);
      });
    }

    this.selectedDescText = this.add
      .text(width / 2, isPortrait ? 584 : 396, '', {
        fontFamily: '"Courier New", monospace',
        fontSize: isPortrait ? '15px' : '13px',
        color: '#e8edf2',
        align: 'center',
        wordWrap: { width: width - 48 },
      })
      .setOrigin(0.5);

    // Start Shift CTA Button
    const startY = isPortrait ? 656 : 444;
    const startW = isPortrait ? 460 : 340;
    const startH = isPortrait ? 64 : 48;
    const startBg = this.add
      .rectangle(width / 2, startY, startW, startH, 0x54b948)
      .setStrokeStyle(3, 0xf6f8fc)
      .setInteractive({ useHandCursor: true });
    this.startLabel = this.add
      .text(width / 2, startY, '', {
        fontFamily: '"Courier New", monospace',
        fontSize: isPortrait ? '22px' : '19px',
        color: '#0b1623',
        fontStyle: 'bold',
      })
      .setOrigin(0.5);

    startBg.on('pointerover', () => startBg.setFillStyle(0x7ad46e));
    startBg.on('pointerout', () => startBg.setFillStyle(0x54b948));
    startBg.on('pointerdown', () => this.startGame());

    this.input.keyboard?.on('keydown-ENTER', () => this.startGame());

    // Controls & Goal card
    const cardBoxY = isPortrait ? 820 : 550;
    const cardBoxW = isPortrait ? 556 : 860;
    const cardBoxH = isPortrait ? 210 : 118;
    this.add
      .rectangle(width / 2, cardBoxY, cardBoxW, cardBoxH, 0x10233a, 0.92)
      .setStrokeStyle(2, 0x1e78be);

    this.controlsHeader = this.add
      .text(width / 2, isPortrait ? 736 : 508, '', {
        fontFamily: '"Courier New", monospace',
        fontSize: isPortrait ? '16px' : '14px',
        color: '#f5b82e',
        fontStyle: 'bold',
      })
      .setOrigin(0.5);

    this.controlsDesktopText = this.add
      .text(width / 2, isPortrait ? 780 : 533, '', {
        fontFamily: '"Courier New", monospace',
        fontSize: isPortrait ? '14px' : '13px',
        color: '#e8edf2',
        align: 'center',
        wordWrap: { width: cardBoxW - 36 },
      })
      .setOrigin(0.5);

    this.controlsTouchText = this.add
      .text(width / 2, isPortrait ? 832 : 556, '', {
        fontFamily: '"Courier New", monospace',
        fontSize: isPortrait ? '14px' : '13px',
        color: '#cbd7e4',
        align: 'center',
        wordWrap: { width: cardBoxW - 36 },
      })
      .setOrigin(0.5);

    this.goalText = this.add
      .text(width / 2, isPortrait ? 884 : 585, '', {
        fontFamily: '"Courier New", monospace',
        fontSize: isPortrait ? '14px' : '13px',
        color: '#7ad46e',
        align: 'center',
        wordWrap: { width: cardBoxW - 36 },
      })
      .setOrigin(0.5);

    this.refreshTexts();
  }

  private createLevelCard(
    levelId: string,
    cx: number,
    cy: number,
    w: number,
    h: number,
    portrait: boolean
  ): void {
    const bg = this.add
      .rectangle(cx, cy, w, h, 0x132740, 0.94)
      .setStrokeStyle(2, 0x1e78be)
      .setInteractive({ useHandCursor: true });

    const codeText = this.add
      .text(cx, cy - (portrait ? 13 : 10), levelId, {
        fontFamily: '"Courier New", monospace',
        fontSize: portrait ? '18px' : '15px',
        color: '#f6f8fc',
        fontStyle: 'bold',
      })
      .setOrigin(0.5);

    const statusText = this.add
      .text(cx, cy + (portrait ? 13 : 12), '', {
        fontFamily: '"Courier New", monospace',
        fontSize: portrait ? '13px' : '11px',
        color: '#cbd7e4',
      })
      .setOrigin(0.5);

    bg.on('pointerdown', () => {
      synth8Bit.playUiClick();
      this.selectedLevelId = levelId;
      this.refreshTexts();
    });

    this.levelCards.push({ levelId, bg, codeText, statusText });
  }

  private drawMiniDiorama(originX: number, originY: number): void {
    const tiles = [0, 1, 2, 0];
    for (let r = 0; r < 4; r++) {
      for (let c = 0; c < 4; c++) {
        const p = cartToIso(c, r, originX, originY);
        const frame = r === 1 || c === 2 ? 1 : tiles[(c + r) % tiles.length];
        this.add.image(p.x, p.y, 'airport-tiles', frame).setDepth(p.y * 0.01);
      }
    }

    const coffeePos = cartToIso(0, 0, originX, originY);
    this.add.image(coffeePos.x, coffeePos.y, 'airport-props', 4).setOrigin(0.5, 72 / 80).setDepth(coffeePos.y);

    const deskPos = cartToIso(3, 0, originX, originY);
    this.add.image(deskPos.x, deskPos.y, 'airport-props', 0).setOrigin(0.5, 72 / 80).setDepth(deskPos.y);

    const oscarPos = cartToIso(1, 2, originX, originY);
    const oscarPreview = this.add
      .sprite(oscarPos.x, oscarPos.y, 'oscar', 7)
      .setOrigin(0.5, 58 / 64)
      .setDepth(oscarPos.y + 4);

    const touristPos = cartToIso(3, 2, originX, originY);
    const touristPreview = this.add
      .sprite(touristPos.x, touristPos.y, 'tourist', 2 * 6 + 4)
      .setOrigin(0.5, 58 / 64)
      .setDepth(touristPos.y + 4);

    this.tweens.add({
      targets: oscarPreview,
      y: oscarPos.y - 3,
      duration: 600,
      yoyo: true,
      repeat: -1,
    });
    this.tweens.add({
      targets: touristPreview,
      y: touristPos.y - 2,
      duration: 750,
      yoyo: true,
      repeat: -1,
    });
  }

  private refreshAudioHint(): void {
    const t = i18n.t();
    const showHint = !synth8Bit.isMuted() && !synth8Bit.isAudioUnlocked();
    this.musicHintText.setText(showHint ? t.musicClickHint : '');
  }

  private refreshTexts(): void {
    const t = i18n.t();
    const progress = loadProgress();

    this.taglineText.setText(t.titleTagline);
    this.subtitleText.setText(t.titleSubtitle);
    this.selectLabelText.setText(t.selectTerminalLabel);
    this.startLabel.setText(`${t.startShift} (${this.selectedLevelId})`);
    this.controlsHeader.setText(t.controlsTitle);
    this.controlsDesktopText.setText(t.controlsDesktop);
    this.controlsTouchText.setText(t.controlsTouch);
    this.goalText.setText(t.goalSummary);
    this.langBtnText.setText(
      i18n.getLang() === 'GROMENAGUER' ? 'GROM' : `LANG: ${i18n.getLang()}`
    );
    this.muteBtnText.setText(synth8Bit.isMuted() ? 'MUTE' : '8-BIT');
    this.refreshAudioHint();

    for (const card of this.levelCards) {
      const selected = card.levelId === this.selectedLevelId;
      const rec = progress[card.levelId];
      card.bg.setFillStyle(selected ? 0x1b456e : 0x132740, 0.95);
      card.bg.setStrokeStyle(selected ? 3 : 2, selected ? 0x54b948 : 0x1e78be);
      card.codeText.setColor(selected ? '#7ad46e' : '#f6f8fc');
      if (rec?.completed) {
        card.statusText.setText(`★ ${t.badgeCleared} (${Math.round(rec.bestMarronPct)}%)`).setColor('#f5b82e');
      } else {
        const lvl = LEVELS.find((l) => l.id === card.levelId)!;
        card.statusText.setText(`${lvl.shiftDurationSec}s`).setColor('#9ab0c7');
      }
    }

    const name = t.levelNames[this.selectedLevelId] ?? this.selectedLevelId;
    const desc = t.levelDescs[this.selectedLevelId] ?? '';
    this.selectedDescText.setText(`${name} — ${desc}`);
  }

  private startGame(): void {
    synth8Bit.unlock();
    synth8Bit.playPaChime();
    synth8Bit.startBgm();
    this.scene.start('TerminalScene', { levelId: this.selectedLevelId });
  }
}
