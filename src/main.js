import Phaser from 'phaser';
import { SpinePlugin } from '@esotericsoftware/spine-phaser';
import '@fontsource/bebas-neue/400.css';
import '@fontsource/teko/600.css';
import { WIDTH, HEIGHT } from './config.js';
import BootScene from './scenes/BootScene.js';
import MenuScene from './scenes/MenuScene.js';
import GameScene from './scenes/GameScene.js';

async function start() {
  // Make sure web fonts are ready before Phaser rasterises any text.
  try {
    await Promise.all([document.fonts.load('64px "Bebas Neue"'), document.fonts.load('600 64px "Teko"')]);
  } catch {
    /* fall back to system fonts */
  }

  const game = new Phaser.Game({
    type: Phaser.WEBGL,
    parent: 'game',
    backgroundColor: '#1d2329',
    width: WIDTH,
    height: HEIGHT,
    scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
    input: { activePointers: 2 },
    plugins: {
      scene: [{ key: 'spine.SpinePlugin', plugin: SpinePlugin, mapping: 'spine' }],
    },
    scene: [BootScene, MenuScene, GameScene],
  });
  window.__game = game; // handy for debugging / automated tests
}

start();
