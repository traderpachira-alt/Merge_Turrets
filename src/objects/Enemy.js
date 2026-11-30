import Phaser from 'phaser';
import { ENEMIES, BARRIER_Y } from '../config.js';

export default class Enemy {
  constructor(scene, type, x, y, hpFactor, rewardFactor) {
    const def = ENEMIES[type];
    this.scene = scene;
    this.type = type;
    this.def = def;
    this.x = x;
    this.y = y;
    this.maxHp = Math.round(def.hp * hpFactor);
    this.hp = this.maxHp;
    this.reward = Math.max(1, Math.round(def.reward * rewardFactor));
    this.speed = def.speed * Phaser.Math.FloatBetween(0.92, 1.08);
    this.state = 'walk';
    this.attackTimer = 0.5;
    this.flying = def.kind === 'fly';
    this.radius = def.kind === 'hybrid' ? 85 : 50;
    this.flash = 0;

    const s = scene.add.spine(0, 0, type, `${type}-atlas`);
    s.setScale(def.scale);
    s.animationState.setAnimation(0, def.anim, true);
    s.animationState.timeScale = scene.speed;
    // Random start frame so a group of enemies doesn't move in lock-step
    s.animationState.update(Math.random());
    const data = s.skeleton.data;
    this.offX = (data.x + data.width / 2) * def.scale;
    this.offY = (data.y + data.height / 2) * def.scale;
    this.spine = s;

    this.bar = scene.add.graphics().setDepth(36);
    this.sync();
  }

  sync() {
    this.spine.setPosition(this.x - this.offX, this.y + this.offY);
    this.spine.setDepth(10 + this.y / 10000);
    this.bar.clear();
    if (this.hp < this.maxHp && this.hp > 0) {
      const w = this.def.kind === 'hybrid' ? 140 : 90;
      const bx = this.x - w / 2;
      const by = this.y - this.radius - 30;
      this.bar.fillStyle(0x000000, 0.6).fillRoundedRect(bx - 3, by - 3, w + 6, 18, 6);
      this.bar.fillStyle(0xe8382d, 1).fillRoundedRect(bx, by, Math.max(4, (w * this.hp) / this.maxHp), 12, 4);
    }
  }

  update(dt) {
    if (this.state === 'walk') {
      this.y += this.speed * dt;
      if (this.y >= BARRIER_Y) {
        this.y = BARRIER_Y;
        this.state = 'attack';
      }
    } else if (this.state === 'attack') {
      this.attackTimer -= dt;
      // small "bump" against the wall
      const t = this.scene.time.now / 1000;
      this.y = BARRIER_Y - Math.max(0, Math.sin(t * 8 + this.x)) * 10;
      if (this.attackTimer <= 0) {
        this.attackTimer = 1;
        this.scene.damageBase(this.def.dmg);
      }
    }
    if (this.flash > 0) {
      this.flash -= dt;
      if (this.flash <= 0) this.spine.skeleton.color.set(1, 1, 1, 1);
    }
    this.sync();
  }

  takeHit(dmg) {
    if (this.hp <= 0) return false;
    this.hp -= dmg;
    this.flash = 0.08;
    this.spine.skeleton.color.set(1, 0.55, 0.55, 1);
    // Hybrids take off when badly hurt and rush the base.
    if (this.def.kind === 'hybrid' && !this.flying && this.hp < this.maxHp * 0.5 && this.hp > 0) {
      this.flying = true;
      this.speed *= 1.9;
      this.spine.animationState.setAnimation(0, 'StartFly', false);
      this.spine.animationState.addAnimation(0, 'Flying', true, 0);
    }
    return this.hp <= 0;
  }

  setTimeScale(ts) {
    this.spine.animationState.timeScale = ts;
  }

  destroy() {
    this.state = 'dead';
    this.spine.destroy();
    this.bar.destroy();
  }
}
