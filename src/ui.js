import { FONT } from './config.js';
import { unlockAudio } from './audio.js';

/** Outlined game text. */
export function label(scene, x, y, text, size = 64, color = '#ffffff', stroke = '#3a2416') {
  return scene.add
    .text(x, y, text, { fontFamily: FONT, fontSize: size, color, stroke, strokeThickness: Math.max(4, size / 8) })
    .setOrigin(0.5)
    .setShadow(0, size / 16, 'rgba(0,0,0,0.45)', 0, true, true);
}

/**
 * Image button with a pressed state and an optional text label.
 * Returns a container with .setEnabled(bool) and .setText(str).
 */
export function button(scene, x, y, key, { pressed, text, size = 72, width, onClick, disabledTint = 0x888888 } = {}) {
  const c = scene.add.container(x, y);
  const img = scene.add.image(0, 0, key);
  if (width) img.setScale(width / img.width);
  c.add(img);
  let txt = null;
  if (text !== undefined) {
    txt = label(scene, 0, -6, text, size);
    c.add(txt);
  }
  c.setSize(img.displayWidth, img.displayHeight);
  c.setInteractive({ useHandCursor: true });
  let enabled = true;
  let down = false;
  const reset = () => {
    down = false;
    if (pressed) img.setTexture(key);
    c.setScale(1);
  };
  c.on('pointerdown', () => {
    unlockAudio();
    down = true;
    if (pressed) img.setTexture(pressed);
    c.setScale(0.95);
  });
  c.on('pointerout', reset);
  c.on('pointerup', () => {
    const was = down;
    reset();
    if (was && onClick) onClick(enabled);
  });
  c.setEnabled = (v) => {
    enabled = v;
    if (v) img.clearTint();
    else img.setTint(disabledTint);
    return c;
  };
  c.setText = (s) => {
    if (txt) txt.setText(s);
    return c;
  };
  c.img = img;
  c.txt = txt;
  return c;
}
