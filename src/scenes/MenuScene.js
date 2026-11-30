import Phaser from 'phaser';
import { WIDTH, HEIGHT, TURRET_SCALE, FONT_ALT } from '../config.js';
import { loadSave, clearSave } from '../save.js';
import { button, label } from '../ui.js';

export default class MenuScene extends Phaser.Scene {
  constructor() {
    super('Menu');
  }

  create() {
    const save = loadSave();
    const bgKey = `bg${Phaser.Math.Between(1, 4)}`;
    this.add.image(WIDTH / 2, HEIGHT / 2, bgKey);
    this.add.image(WIDTH / 2, HEIGHT / 2, 'groundbase');
    this.add.rectangle(WIDTH / 2, HEIGHT / 2, WIDTH, HEIGHT, 0x000000, 0.35);

    const logo = this.add.image(WIDTH / 2, 560, 'Logo').setScale(1.45);
    this.tweens.add({ targets: logo, y: 590, duration: 1600, yoyo: true, repeat: -1, ease: 'Sine.inOut' });

    // A little turret parade
    [1, 5, 10, 15, 20].forEach((lvl, i) => {
      const t = this.add.spine(260 + i * 216, 1180, `T${lvl}`, `T${lvl}-atlas`);
      t.setScale(TURRET_SCALE * 0.9);
      this.time.addEvent({
        delay: 700 + i * 130,
        loop: true,
        callback: () => t.animationState.setAnimation(0, 'Shoot', false),
      });
    });

    const playText = save && (save.wave > 1 || save.slots.some((s) => s > 0)) ? `CONTINUE  ·  WAVE ${save.wave}` : 'PLAY';
    const play = button(this, WIDTH / 2, 1560, 'Btn_Green_Active', {
      pressed: 'Btn_Green_Pressed',
      text: playText,
      size: playText === 'PLAY' ? 110 : 70,
      width: 640,
      onClick: () => this.scene.start('Game'),
    });
    this.tweens.add({ targets: play, scale: 1.04, duration: 700, yoyo: true, repeat: -1, ease: 'Sine.inOut' });

    if (save && playText !== 'PLAY') {
      button(this, WIDTH / 2, 1800, 'BtnOrange_Active', {
        text: 'NEW GAME',
        size: 60,
        width: 400,
        onClick: () => {
          clearSave();
          this.scene.start('Game');
        },
      });
    }
    if (save && save.best > 0) label(this, WIDTH / 2, 1980, `BEST WAVE: ${save.best}`, 64, '#ffd34d');

    this.add
      .text(WIDTH / 2, HEIGHT - 150, 'Drag same turrets onto each other to merge them!', {
        fontFamily: FONT_ALT,
        fontSize: 58,
        color: '#ffffff',
        fontStyle: '600',
      })
      .setOrigin(0.5)
      .setAlpha(0.85);
  }
}
