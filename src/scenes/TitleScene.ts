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
    const isCompactLand = !isPortrait && height < 580;
    this.cameras.main.setBackgroundColor('#0c1b2e');
    this.levelCards = [];

    synth8Bit.setUrgencyTier('calm');
    synth8Bit.startBgm('menu');

    const unlockMenuAudio = () => {
      synth8Bit.unlock();
      synth8Bit.startBgm('menu');
      this.refreshAudioHint();
    };
    this.input.once('pointerdown', unlockMenuAudio);
    this.input.keyboard?.once('keydown', unlockMenuAudio);

    // Decorative isometric floor diorama preview
    const dioramaY = isPortrait ? 216 : isCompactLand ? 168 : 212;
    this.drawMiniDiorama(width / 2, dioramaY, isPortrait || isCompactLand ? 0.88 : 1);

    // Top utility row
    this.musicHintText = this.add
      .text(14, 26, '', {
        fontFamily: '"Courier New", monospace',
        fontSize: isPortrait ? '13px' : '12px',
        color: '#f5b82e',
        fontStyle: 'bold',
      })
      .setOrigin(0, 0.5);

    const langW = isPortrait ? 112 : 160;
    const muteW = isPortrait ? 78 : 84;
    const muteX = width - muteW / 2 - 12;
    const langX = muteX - muteW / 2 - langW / 2 - 10;
    const btnH = isPortrait || isCompactLand ? 40 : 34;

    const langBtn = this.add
      .rectangle(langX, 28, langW, btnH, 0x16324f)
      .setStrokeStyle(2, 0x54b948)
      .setInteractive({ useHandCursor: true });
    this.langBtnText = this.add
      .text(langX, 28, '', {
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
      .rectangle(muteX, 28, muteW, btnH, 0x16324f)
      .setStrokeStyle(2, 0x1e78be)
      .setInteractive({ useHandCursor: true });
    this.muteBtnText = this.add
      .text(muteX, 28, '', {
        fontFamily: '"Courier New", monospace',
        fontSize: '13px',
        color: '#f6f8fc',
        fontStyle: 'bold',
      })
      .setOrigin(0.5);
    muteBtn.on('pointerdown', () => {
      synth8Bit.unlock();
      synth8Bit.toggleMute();
      if (!synth8Bit.isMuted()) synth8Bit.startBgm('menu');
      synth8Bit.playUiClick();
      this.refreshTexts();
    });

    // Title Banner
    const titleY = isPortrait ? 80 : isCompactLand ? 48 : 62;
    this.add
      .text(width / 2, titleY, 'AENAJOB', {
        fontFamily: '"Courier New", monospace',
        fontSize: isPortrait ? '50px' : isCompactLand ? '44px' : '54px',
        color: '#f6f8fc',
        fontStyle: 'bold',
        stroke: '#005596',
        strokeThickness: 8,
      })
      .setOrigin(0.5);

    this.taglineText = this.add
      .text(width / 2, titleY + (isCompactLand ? 34 : 44), '', {
        fontFamily: '"Courier New", monospace',
        fontSize: isPortrait ? '16px' : '15px',
        color: '#7ad46e',
        fontStyle: 'bold',
        align: 'center',
        wordWrap: { width: width - 28 },
      })
      .setOrigin(0.5);

    this.subtitleText = this.add
      .text(width / 2, titleY + (isCompactLand ? 56 : 74), '', {
        fontFamily: '"Courier New", monospace',
        fontSize: isPortrait ? '14px' : '14px',
        color: '#d1dbe6',
        align: 'center',
        wordWrap: { width: width - 32 },
      })
      .setOrigin(0.5);

    // Terminal Level Selector
    const selectY = isPortrait ? 334 : isCompactLand ? 248 : 308;
    this.selectLabelText = this.add
      .text(width / 2, selectY, '', {
        fontFamily: '"Courier New", monospace',
        fontSize: isPortrait ? '15px' : '14px',
        color: '#7ae7ff',
        fontStyle: 'bold',
      })
      .setOrigin(0.5);

    if (isPortrait) {
      const cardW = 204;
      const cardH = 72;
      const gapX = 14;
      const gapY = 12;
      LEVELS.forEach((lvl, idx) => {
        const col = idx % 2;
        const row = Math.floor(idx / 2);
        const cx = width / 2 + (col === 0 ? -(cardW / 2 + gapX / 2) : cardW / 2 + gapX / 2);
        const cy = 392 + row * (cardH + gapY);
        this.createLevelCard(lvl.id, cx, cy, cardW, cardH, true);
      });
    } else {
      const cardWidth = Math.min(196, Math.floor((width - 88) / 4));
      const gap = 14;
      const totalW = LEVELS.length * cardWidth + (LEVELS.length - 1) * gap;
      const startX = width / 2 - totalW / 2 + cardWidth / 2;
      const rowY = isCompactLand ? 286 : 350;
      LEVELS.forEach((lvl, idx) => {
        const cx = startX + idx * (cardWidth + gap);
        this.createLevelCard(lvl.id, cx, rowY, cardWidth, isCompactLand ? 52 : 54, isCompactLand);
      });
    }

    const descY = isPortrait ? 534 : isCompactLand ? 330 : 396;
    this.selectedDescText = this.add
      .text(width / 2, descY, '', {
        fontFamily: '"Courier New", monospace',
        fontSize: isPortrait ? '14px' : '13px',
        color: '#e8edf2',
        align: 'center',
        wordWrap: { width: width - 32 },
      })
      .setOrigin(0.5);

    // Start Shift CTA Button
    const startY = isPortrait ? 596 : isCompactLand ? 376 : 444;
    const startW = isPortrait ? 404 : 340;
    const startH = isPortrait ? 60 : isCompactLand ? 46 : 48;
    const startBg = this.add
      .rectangle(width / 2, startY, startW, startH, 0x54b948)
      .setStrokeStyle(3, 0xf6f8fc)
      .setInteractive({ useHandCursor: true });
    this.startLabel = this.add
      .text(width / 2, startY, '', {
        fontFamily: '"Courier New", monospace',
        fontSize: isPortrait ? '21px' : '19px',
        color: '#0b1623',
        fontStyle: 'bold',
      })
      .setOrigin(0.5);

    startBg.on('pointerover', () => startBg.setFillStyle(0x7ad46e));
    startBg.on('pointerout', () => startBg.setFillStyle(0x54b948));
    startBg.on('pointerdown', () => this.startGame());

    this.input.keyboard?.on('keydown-ENTER', () => this.startGame());

    // Controls & Goal card
    const cardBoxW = isPortrait ? width - 28 : Math.min(860, width - 40);
    const cardBoxH = isPortrait ? 168 : isCompactLand ? 104 : 118;
    const cardBoxY = isPortrait ? Math.min(height - cardBoxH / 2 - 14, 728) : isCompactLand ? 460 : 550;

    this.add
      .rectangle(width / 2, cardBoxY, cardBoxW, cardBoxH, 0x10233a, 0.92)
      .setStrokeStyle(2, 0x1e78be);

    this.controlsHeader = this.add
      .text(width / 2, cardBoxY - cardBoxH / 2 + 18, '', {
        fontFamily: '"Courier New", monospace',
        fontSize: isPortrait ? '15px' : '14px',
        color: '#f5b82e',
        fontStyle: 'bold',
      })
      .setOrigin(0.5);

    this.controlsDesktopText = this.add
      .text(width / 2, cardBoxY - cardBoxH / 2 + (isPortrait ? 52 : 42), '', {
        fontFamily: '"Courier New", monospace',
        fontSize: isPortrait ? '13px' : '13px',
        color: '#e8edf2',
        align: 'center',
        wordWrap: { width: cardBoxW - 24 },
      })
      .setOrigin(0.5);

    this.controlsTouchText = this.add
      .text(width / 2, cardBoxY - cardBoxH / 2 + (isPortrait ? 94 : 67), '', {
        fontFamily: '"Courier New", monospace',
        fontSize: isPortrait ? '13px' : '13px',
        color: '#cbd7e4',
        align: 'center',
        wordWrap: { width: cardBoxW - 24 },
      })
      .setOrigin(0.5);

    this.goalText = this.add
      .text(width / 2, cardBoxY + cardBoxH / 2 - 22, '', {
        fontFamily: '"Courier New", monospace',
        fontSize: isPortrait ? '13px' : '13px',
        color: '#7ad46e',
        align: 'center',
        wordWrap: { width: cardBoxW - 24 },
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
    largeText: boolean
  ): void {
    const bg = this.add
      .rectangle(cx, cy, w, h, 0x132740, 0.94)
      .setStrokeStyle(2, 0x1e78be)
      .setInteractive({ useHandCursor: true });

    const codeText = this.add
      .text(cx, cy - (largeText ? 13 : 10), levelId, {
        fontFamily: '"Courier New", monospace',
        fontSize: largeText ? '18px' : '15px',
        color: '#f6f8fc',
        fontStyle: 'bold',
      })
      .setOrigin(0.5);

    const statusText = this.add
      .text(cx, cy + (largeText ? 13 : 12), '', {
        fontFamily: '"Courier New", monospace',
        fontSize: largeText ? '13px' : '11px',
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

  private drawMiniDiorama(originX: number, originY: number, scale = 1): void {
    const tiles = [0, 1, 2, 0];
    for (let r = 0; r < 4; r++) {
      for (let c = 0; c < 4; c++) {
        const p = cartToIso(c, r, originX, originY, 64 * scale, 32 * scale);
        const frame = r === 1 || c === 2 ? 1 : tiles[(c + r) % tiles.length];
        this.add.image(p.x, p.y, 'airport-tiles', frame).setScale(scale).setDepth(p.y * 0.01);
      }
    }

    const coffeePos = cartToIso(0, 0, originX, originY, 64 * scale, 32 * scale);
    this.add
      .image(coffeePos.x, coffeePos.y, 'airport-props', 4)
      .setOrigin(0.5, 72 / 80)
      .setScale(scale)
      .setDepth(coffeePos.y);

    const deskPos = cartToIso(3, 0, originX, originY, 64 * scale, 32 * scale);
    this.add
      .image(deskPos.x, deskPos.y, 'airport-props', 0)
      .setOrigin(0.5, 72 / 80)
      .setScale(scale)
      .setDepth(deskPos.y);

    const oscarPos = cartToIso(1, 2, originX, originY, 64 * scale, 32 * scale);
    const oscarPreview = this.add
      .sprite(oscarPos.x, oscarPos.y, 'oscar', 7)
      .setOrigin(0.5, 58 / 64)
      .setScale(scale)
      .setDepth(oscarPos.y + 4);

    const touristPos = cartToIso(3, 2, originX, originY, 64 * scale, 32 * scale);
    const touristPreview = this.add
      .sprite(touristPos.x, touristPos.y, 'tourist', 2 * 6 + 4)
      .setOrigin(0.5, 58 / 64)
      .setScale(scale)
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
    if (showHint) {
      this.musicHintText.setText(t.musicClickHint).setColor('#f5b82e');
    } else if (!synth8Bit.isMuted()) {
      this.musicHintText.setText(`♪ ${synth8Bit.getCurrentTrack().title}`).setColor('#7ad46e');
    } else {
      this.musicHintText.setText('');
    }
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
    this.scene.start('TerminalScene', { levelId: this.selectedLevelId });
  }
}
