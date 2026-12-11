import Phaser from 'phaser';
import { BootScene } from './scenes/BootScene.ts';
import { TitleScene } from './scenes/TitleScene.ts';
import { TerminalScene } from './scenes/TerminalScene.ts';
import { HudScene } from './scenes/HudScene.ts';

function getViewportDesignSize(): { width: number; height: number; portrait: boolean } {
  const portrait = window.innerHeight > window.innerWidth * 1.05;
  return portrait
    ? { width: 600, height: 960, portrait: true }
    : { width: 1024, height: 640, portrait: false };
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

let lastPortrait = initial.portrait;
let resizeTimer: number | null = null;

function handleViewportChange(): void {
  if (resizeTimer !== null) window.clearTimeout(resizeTimer);
  resizeTimer = window.setTimeout(() => {
    const next = getViewportDesignSize();
    if (next.portrait !== lastPortrait) {
      lastPortrait = next.portrait;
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
  }, 120);
}

window.addEventListener('resize', handleViewportChange);
window.addEventListener('orientationchange', handleViewportChange);
