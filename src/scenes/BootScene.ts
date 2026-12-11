import Phaser from 'phaser';

export class BootScene extends Phaser.Scene {
  constructor() {
    super('BootScene');
  }

  preload(): void {
    const { width, height } = this.scale;
    const bg = this.add.rectangle(width / 2, height / 2, 360, 26, 0x162538);
    bg.setStrokeStyle(2, 0x54b948);
    const bar = this.add.rectangle(width / 2 - 174, height / 2, 4, 18, 0x54b948).setOrigin(0, 0.5);

    this.add
      .text(width / 2, height / 2 - 34, 'AENAJOB · LOADING TERMINAL...', {
        fontFamily: '"Courier New", monospace',
        fontSize: '18px',
        color: '#e8edf2',
        fontStyle: 'bold',
      })
      .setOrigin(0.5);

    this.load.on('progress', (val: number) => {
      bar.width = Math.max(4, 348 * val);
    });

    this.load.spritesheet('airport-tiles', './assets/tiles/airport-tiles.png', {
      frameWidth: 64,
      frameHeight: 40,
    });
    this.load.spritesheet('airport-walls', './assets/tiles/airport-walls.png', {
      frameWidth: 64,
      frameHeight: 96,
    });
    this.load.spritesheet('airport-props', './assets/props/airport-props.png', {
      frameWidth: 64,
      frameHeight: 80,
    });
    this.load.spritesheet('oscar', './assets/sprites/oscar.png', {
      frameWidth: 48,
      frameHeight: 64,
    });
    this.load.spritesheet('tourist', './assets/sprites/tourist.png', {
      frameWidth: 48,
      frameHeight: 64,
    });
    this.load.spritesheet('tourist-family', './assets/sprites/tourist-family.png', {
      frameWidth: 48,
      frameHeight: 64,
    });
    this.load.spritesheet('supervisor', './assets/sprites/supervisor.png', {
      frameWidth: 48,
      frameHeight: 64,
    });
    this.load.spritesheet('cleaning-machine', './assets/sprites/cleaning-machine.png', {
      frameWidth: 64,
      frameHeight: 64,
    });
    this.load.spritesheet('ui-icons', './assets/ui/icons.png', {
      frameWidth: 32,
      frameHeight: 32,
    });
  }

  create(): void {
    this.scene.start('TitleScene');
  }
}
