import Phaser from 'phaser';
import { WIDTH, HEIGHT, ENEMIES, MAX_LEVEL, FONT } from '../config.js';

const UI = [
  'AdsBtn_Active', 'Btn_Close', 'Btn_Green_Active', 'Btn_Green_Pressed', 'Btn_Orange_Active', 'Btn_Orange_Pressed',
  'BtnOrange_Active', 'BtnOrange_Disable', 'Btn_Sound_On', 'Btn_Sound_Off', 'Btn_Vibra_On', 'Btn_Vibra_Off',
  'DefenseBar_Bg', 'DefenseBar_Green', 'DefenseBar_Icon', 'Logo', 'Lose_Bar1', 'Lose_Bg', 'MoneyBar',
  'MoneyIcon', 'PopUp_Box', 'SettingIcon', 'TrashBtn', 'UpBar3', 'Wave_BgBar', 'Wave_RedBar', 'Win_Bar1', 'Win_Bg',
];

export default class BootScene extends Phaser.Scene {
  constructor() {
    super('Boot');
  }

  preload() {
    const barW = 800;
    const box = this.add.rectangle(WIDTH / 2, HEIGHT / 2, barW + 16, 56, 0x000000, 0.5).setStrokeStyle(4, 0xffb233);
    const bar = this.add.rectangle(WIDTH / 2 - barW / 2, HEIGHT / 2, 0, 40, 0xffb233).setOrigin(0, 0.5);
    const label = this.add.text(WIDTH / 2, HEIGHT / 2 - 90, 'LOADING...', { fontFamily: FONT, fontSize: 80, color: '#ffffff' }).setOrigin(0.5);
    this.load.on('progress', (p) => (bar.width = barW * p));
    this.load.on('complete', () => {
      box.destroy();
      bar.destroy();
      label.destroy();
    });

    const A = 'assets/';
    for (let i = 1; i <= 4; i++) this.load.image(`bg${i}`, `${A}img/bg/${i}.png`);
    this.load.image('groundbase', `${A}img/bg/groundbase.png`);
    UI.forEach((k) => this.load.image(k, `${A}img/ui/${k}.png`));
    for (let i = 1; i <= 3; i++) this.load.image(`proj${i}`, `${A}img/fx/Projectile${i}.png`);

    for (let i = 1; i <= MAX_LEVEL; i++) {
      this.load.spineJson(`T${i}`, `${A}spine/turrets/T${i}.json`);
      this.load.spineAtlas(`T${i}-atlas`, `${A}spine/turrets/T${i}.atlas`, true);
    }
    Object.keys(ENEMIES).forEach((k) => {
      this.load.spineJson(k, `${A}spine/enemies/${k}.json`);
      this.load.spineAtlas(`${k}-atlas`, `${A}spine/enemies/${k}.atlas`, true);
    });
    this.load.spineJson('explosion', `${A}spine/fx/ExplosionFx.json`);
    this.load.spineAtlas('explosion-atlas', `${A}spine/fx/ExplosionFx.atlas`, true);
  }

  create() {
    this.scene.start('Menu');
  }
}
