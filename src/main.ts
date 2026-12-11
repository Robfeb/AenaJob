import Phaser from 'phaser';
import { BootScene } from './scenes/BootScene.ts';
import { TitleScene } from './scenes/TitleScene.ts';
import { TerminalScene } from './scenes/TerminalScene.ts';
import { HudScene } from './scenes/HudScene.ts';

function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

function getViewportDesignSize(): { width: number; height: number; kind: string } {
  const vw = Math.max(320, window.innerWidth);
  const vh = Math.max(320, window.innerHeight);
  const portrait = vh > vw * 1.05;

  if (portrait) {
    // Narrower virtual width (460px) makes sprites, HUD, and text ~30% larger on phones
    // while matching exact phone aspect ratio so the canvas fills the screen edge-to-edge.
    const width = 460;
    const height = clamp(Math.round((width * vh) / vw), 720, 1020);
    return { width, height, kind: 'portrait' };
  }

  const isCompactMobileLandscape = Math.min(vw, vh) < 560;
  if (isCompactMobileLandscape) {
    const height = 520;
    const width = clamp(Math.round((height * vw) / vh), 800, 1120);
    return { width, height, kind: 'mobile-land' };
  }

  return { width: 1024, height: 640, kind: 'desktop' };
}

const initial = getViewportDesignSize();

const config: Phaser.Types.Core.GameConfig = {
  type: Phaser.AUTO,
  parent: 'game-container',
  width: initial.width,
  height: initial.height,
  backgroundColor: '#0b1623',
  pixelArt: true,
  roundPixels: true,
  input: {
    activePointers: 4,
  },
  scale: {
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH,
  },
  scene: [BootScene, TitleScene, TerminalScene, HudScene],
};

const game = new Phaser.Game(config);

let lastKind = initial.kind;
let resizeTimer: number | null = null;

function handleViewportChange(): void {
  if (resizeTimer !== null) window.clearTimeout(resizeTimer);
  resizeTimer = window.setTimeout(() => {
    const next = getViewportDesignSize();
    if (next.kind !== lastKind) {
      lastKind = next.kind;
      game.scale.setGameSize(next.width, next.height);
      const activeScenes = game.scene.getScenes(true);
      const inTerminal = activeScenes.some((s) => s.scene.key === 'TerminalScene');
      if (inTerminal) {
        const term = game.scene.getScene('TerminalScene') as TerminalScene;
        const levelId = term.getCurrentLevelId?.() ?? 'TERM-01';
        game.scene.stop('HudScene');
        game.scene.stop('TerminalScene');
        game.scene.start('TerminalScene', { levelId });
      } else if (activeScenes.some((s) => s.scene.key === 'TitleScene')) {
        game.scene.stop('TitleScene');
        game.scene.start('TitleScene');
      }
    } else {
      game.scale.refresh();
    }
  }, 140);
}

window.addEventListener('resize', handleViewportChange);
window.addEventListener('orientationchange', handleViewportChange);
