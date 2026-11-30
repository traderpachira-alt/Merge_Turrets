import { SLOTS, TURRET_SCALE, turretInterval, turretDamage } from '../config.js';

// The turret skeleton's origin is at the bottom of its 500x500 box; this lifts the
// visible body so it sits centred on the slot.
export const TURRET_Y_OFFSET = 108;
// Barrel tip relative to the slot centre
export const MUZZLE_Y = -95;

export default class Turret {
  constructor(scene, slot, level) {
    this.scene = scene;
    this.slot = slot;
    this.level = level;
    this.cooldown = Math.random() * 0.5;
    this.dragging = false;
    this.spine = scene.add.spine(0, 0, `T${level}`, `T${level}-atlas`);
    this.spine.setScale(TURRET_SCALE);
    this.spine.setDepth(20);
    this.spine.animationState.timeScale = scene.speed;
    this.moveToSlot(slot, false);
  }

  get damage() {
    return turretDamage(this.level);
  }

  get interval() {
    return turretInterval(this.level);
  }

  moveToSlot(slot, animate = true) {
    this.slot = slot;
    const s = SLOTS[slot];
    const x = s.x;
    const y = s.y + TURRET_Y_OFFSET;
    this.spine.setDepth(20 + slot / 100);
    if (animate) {
      this.scene.tweens.add({ targets: this.spine, x, y, duration: 120, ease: 'Quad.out' });
    } else {
      this.spine.setPosition(x, y);
    }
  }

  setDragPos(x, y) {
    this.spine.setPosition(x, y + TURRET_Y_OFFSET);
  }

  pop() {
    const sc = TURRET_SCALE;
    this.spine.setScale(sc * 1.35);
    this.scene.tweens.add({ targets: this.spine, scaleX: sc, scaleY: sc, duration: 260, ease: 'Back.out' });
  }

  shootAnim() {
    this.spine.animationState.setAnimation(0, 'Shoot', false);
  }

  setTimeScale(ts) {
    this.spine.animationState.timeScale = ts;
  }

  destroy() {
    this.spine.destroy();
  }
}
