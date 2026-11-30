import Phaser from 'phaser';
import {
  WIDTH, HEIGHT, SLOTS, SLOT_SIZE, MAX_LEVEL, BASE_HP, SPAWN_MIN_X, SPAWN_MAX_X, FONT_ALT,
  buyCost, sellValue, buildWave, waveHpFactor, waveRewardFactor, backgroundForWave,
} from '../config.js';
import Turret, { MUZZLE_Y } from '../objects/Turret.js';
import Enemy from '../objects/Enemy.js';
import { loadSave, newSave, writeSave, clearSave } from '../save.js';
import { sfx, vibrate, getSettings, setSetting, unlockAudio } from '../audio.js';
import { button, label } from '../ui.js';

const PROJECTILE_SPEED = 2100;
// Enemies are only targeted once they're below the HUD
const TARGET_MIN_Y = 340;
const TRASH_POS = { x: 190, y: 2215 };
const BUY_POS = { x: WIDTH / 2, y: 2215 };
const SPEED_POS = { x: WIDTH - 190, y: 2215 };

export default class GameScene extends Phaser.Scene {
  constructor() {
    super('Game');
  }

  // ------------------------------------------------------------------ setup
  create() {
    this.save = loadSave() || newSave();
    this.speed = 1;
    this.paused = false;
    this.over = false;
    this.baseHp = BASE_HP;
    this.enemies = [];
    this.projectiles = [];
    this.turrets = SLOTS.map(() => null);
    this.drag = null;

    this.bgKey = backgroundForWave(this.save.wave);
    this.bg = this.add.image(WIDTH / 2, HEIGHT / 2, this.bgKey).setDepth(0);
    this.add.image(WIDTH / 2, HEIGHT / 2, 'groundbase').setDepth(5);

    // Slot highlight shown while dragging
    this.slotHi = this.add.graphics().setDepth(19);

    this.save.slots.forEach((lvl, i) => {
      if (lvl > 0) this.turrets[i] = new Turret(this, i, lvl);
    });

    this.mergeHints = this.add.group();
    this.buildHud();
    this.setupInput();
    this.refreshHud();
    this.refreshMergeHints();

    this.startWave();
  }

  buildHud() {
    const D = 100;
    // Money
    this.add.image(215, 110, 'MoneyBar').setScale(1.45).setDepth(D);
    this.add.image(78, 108, 'MoneyIcon').setScale(1.5).setDepth(D + 1);
    this.moneyText = label(this, 240, 108, '0', 66).setDepth(D + 1);

    // Wave
    this.waveText = label(this, WIDTH / 2, 72, 'WAVE 1', 84).setDepth(D);
    this.add.image(WIDTH / 2, 160, 'Wave_BgBar').setScale(1.5).setDepth(D);
    this.waveBar = this.add.image(WIDTH / 2 - (365 * 1.5) / 2, 158, 'Wave_RedBar').setOrigin(0, 0.5).setScale(1.5).setDepth(D + 1);

    // Defense (base HP)
    const dbY = 245;
    this.add.image(WIDTH / 2 + 20, dbY, 'DefenseBar_Bg').setScale(1.1).setDepth(D);
    this.defBar = this.add
      .image(WIDTH / 2 + 20 - (819 * 1.1) / 2, dbY, 'DefenseBar_Green')
      .setOrigin(0, 0.5)
      .setScale(1.1)
      .setDepth(D + 1);
    this.add.image(WIDTH / 2 + 20 - (825 * 1.1) / 2 - 10, dbY, 'DefenseBar_Icon').setScale(1.3).setDepth(D + 2);

    // Settings
    button(this, WIDTH - 95, 110, 'SettingIcon', { onClick: () => this.openSettings() }).setDepth(D);

    // Bottom bar
    this.trash = button(this, TRASH_POS.x, TRASH_POS.y, 'TrashBtn', {
      onClick: () => this.toast('Drag a turret here to sell it'),
    })
      .setScale(1.2)
      .setDepth(D);
    this.trash.baseScale = 1.2;

    this.buyBtn = button(this, BUY_POS.x, BUY_POS.y, 'Btn_Green_Active', {
      pressed: 'Btn_Green_Pressed',
      width: 520,
      onClick: () => this.buy(),
    }).setDepth(D);
    this.buyBtn.add(label(this, 0, -42, 'BUY TURRET', 70));
    const icon = this.add.image(-50, 38, 'MoneyIcon').setScale(1.1);
    this.buyCostText = label(this, 0, 36, '10', 70).setOrigin(0, 0.5);
    this.buyCostText.x = -14;
    this.buyBtn.add([icon, this.buyCostText]);

    this.speedBtn = button(this, SPEED_POS.x, SPEED_POS.y, 'BtnOrange_Active', {
      text: 'x1',
      size: 80,
      width: 250,
      onClick: () => this.toggleSpeed(),
    }).setDepth(D);
  }

  setupInput() {
    this.input.on('pointerdown', (p) => {
      unlockAudio();
      if (this.paused || this.over) return;
      const slot = this.slotAt(p.x, p.y, SLOT_SIZE * 0.7);
      if (slot < 0 || !this.turrets[slot]) return;
      const t = this.turrets[slot];
      t.dragging = true;
      t.spine.setDepth(45);
      this.drag = { turret: t, from: slot, ox: SLOTS[slot].x - p.x, oy: SLOTS[slot].y - p.y };
      this.refreshMergeHints();
    });

    this.input.on('pointermove', (p) => {
      if (!this.drag) return;
      const x = p.x + this.drag.ox;
      const y = p.y + this.drag.oy;
      this.drag.turret.setDragPos(x, y);
      this.drawSlotHighlight(x, y);
      const overTrash = Phaser.Math.Distance.Between(x, y, TRASH_POS.x, TRASH_POS.y) < 120;
      this.trash.setScale(overTrash ? 1.4 : 1.2);
    });

    const end = (p) => {
      if (!this.drag) return;
      const { turret, from } = this.drag;
      const x = p.x + this.drag.ox;
      const y = p.y + this.drag.oy;
      this.drag = null;
      turret.dragging = false;
      this.slotHi.clear();
      this.trash.setScale(1.2);

      if (Phaser.Math.Distance.Between(x, y, TRASH_POS.x, TRASH_POS.y) < 120) {
        this.sell(from);
        return;
      }
      const to = this.slotAt(x, y, SLOT_SIZE * 0.8);
      if (to < 0 || to === from) {
        turret.moveToSlot(from);
      } else {
        this.dropOn(from, to);
      }
      this.refreshMergeHints();
      this.persist();
    };
    this.input.on('pointerup', end);
    this.input.on('pointerupoutside', end);
  }

  // ------------------------------------------------------------------ slots / merge
  slotAt(x, y, maxDist) {
    let best = -1;
    let bestD = maxDist;
    SLOTS.forEach((s, i) => {
      const d = Phaser.Math.Distance.Between(x, y, s.x, s.y);
      if (d < bestD) {
        bestD = d;
        best = i;
      }
    });
    return best;
  }

  drawSlotHighlight(x, y) {
    const g = this.slotHi.clear();
    const to = this.slotAt(x, y, SLOT_SIZE * 0.8);
    if (to < 0 || !this.drag || to === this.drag.from) return;
    const target = this.turrets[to];
    const canMerge = target && target.level === this.drag.turret.level && target.level < MAX_LEVEL;
    const color = !target ? 0xffffff : canMerge ? 0x8ee04a : 0xffb233;
    const s = SLOTS[to];
    g.lineStyle(8, color, 0.9).strokeRoundedRect(s.x - 66, s.y - 66, 132, 132, 16);
    g.fillStyle(color, 0.18).fillRoundedRect(s.x - 66, s.y - 66, 132, 132, 16);
  }

  dropOn(from, to) {
    const a = this.turrets[from];
    const b = this.turrets[to];
    if (!b) {
      this.turrets[to] = a;
      this.turrets[from] = null;
      a.moveToSlot(to);
      return;
    }
    if (b.level === a.level && a.level < MAX_LEVEL) {
      // Merge
      const lvl = a.level + 1;
      a.destroy();
      b.destroy();
      this.turrets[from] = null;
      const t = new Turret(this, to, lvl);
      this.turrets[to] = t;
      t.pop();
      this.mergeFx(SLOTS[to].x, SLOTS[to].y);
      sfx.merge();
      vibrate(25);
      if (lvl > this.highestLevel()) this.toast(`NEW TURRET: LEVEL ${lvl}!`);
      return;
    }
    if (b.level === a.level) {
      this.toast('Max level!');
    }
    // Swap
    this.turrets[to] = a;
    this.turrets[from] = b;
    a.moveToSlot(to);
    b.moveToSlot(from);
  }

  highestLevel() {
    // highest level seen so far (stored so toasts only fire for new records)
    const cur = Math.max(0, ...this.turrets.map((t) => (t ? t.level : 0)));
    const prev = this.save.maxLevel || 1;
    this.save.maxLevel = Math.max(prev, cur);
    return prev;
  }

  mergeFx(x, y) {
    const ring = this.add.circle(x, y, 40, 0xffffff, 0).setStrokeStyle(10, 0xffe066).setDepth(44);
    this.tweens.add({ targets: ring, radius: 120, alpha: 0, duration: 380, onComplete: () => ring.destroy() });
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2;
      const star = this.add.star(x, y, 5, 8, 18, 0xffd34d).setDepth(44);
      this.tweens.add({
        targets: star,
        x: x + Math.cos(a) * 130,
        y: y + Math.sin(a) * 130,
        alpha: 0,
        angle: 180,
        duration: 450,
        ease: 'Quad.out',
        onComplete: () => star.destroy(),
      });
    }
  }

  refreshMergeHints() {
    this.mergeHints.clear(true, true);
    const counts = {};
    this.turrets.forEach((t) => {
      if (t && t.level < MAX_LEVEL) counts[t.level] = (counts[t.level] || 0) + 1;
    });
    this.turrets.forEach((t, i) => {
      if (!t || t.dragging || !(counts[t.level] >= 2)) return;
      const s = SLOTS[i];
      const h = this.add.image(s.x + 52, s.y - 40, 'UpBar3').setScale(0.42).setDepth(46);
      this.tweens.add({ targets: h, y: s.y - 55, duration: 450, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
      this.mergeHints.add(h);
    });
  }

  buy() {
    if (this.over) return;
    const cost = buyCost(this.save.buys);
    if (this.save.money < cost) {
      this.toast('Not enough coins');
      sfx.error();
      return;
    }
    // Front row first, then storage
    const slot = this.turrets.findIndex((t) => !t);
    if (slot < 0) {
      this.toast('No free slot - merge or sell!');
      sfx.error();
      return;
    }
    this.save.money -= cost;
    this.save.buys++;
    const t = new Turret(this, slot, 1);
    this.turrets[slot] = t;
    t.pop();
    sfx.buy();
    this.refreshHud();
    this.refreshMergeHints();
    this.persist();
  }

  sell(slot) {
    const t = this.turrets[slot];
    if (!t) return;
    // Don't let the player sell their last turret
    if (this.turrets.filter(Boolean).length <= 1) {
      t.moveToSlot(slot);
      this.toast("Can't sell your last turret");
      sfx.error();
      return;
    }
    const v = sellValue(t.level);
    this.save.money += v;
    t.destroy();
    this.turrets[slot] = null;
    this.floatText(TRASH_POS.x, TRASH_POS.y - 120, `+${v}`, '#ffd34d');
    sfx.buy();
    this.refreshHud();
    this.refreshMergeHints();
    this.persist();
  }

  // ------------------------------------------------------------------ waves
  startWave() {
    this.over = false;
    this.baseHp = BASE_HP;
    this.queue = buildWave(this.save.wave);
    this.waveTotal = this.queue.length;
    this.waveDone = 0;
    this.spawnTimer = 1.2;
    this.waveActive = true;
    this.waveText.setText(`WAVE ${this.save.wave}`);

    const key = backgroundForWave(this.save.wave);
    if (key !== this.bgKey) {
      this.bgKey = key;
      const nb = this.add.image(WIDTH / 2, HEIGHT / 2, key).setDepth(0.5).setAlpha(0);
      this.tweens.add({
        targets: nb,
        alpha: 1,
        duration: 900,
        onComplete: () => {
          this.bg.setTexture(key);
          nb.destroy();
        },
      });
    }
    this.banner(`WAVE ${this.save.wave}`, this.save.wave % 5 === 0 ? 'BOSS INCOMING!' : 'GET READY', 'win', 1300);
    // Starter turret for a brand new game
    if (this.turrets.every((t) => !t)) {
      this.turrets[2] = new Turret(this, 2, 1);
      this.refreshMergeHints();
    }
    this.refreshHud();
    this.persist();
  }

  spawn(type) {
    const x = Phaser.Math.Between(SPAWN_MIN_X, SPAWN_MAX_X);
    const e = new Enemy(this, type, x, -120, waveHpFactor(this.save.wave), waveRewardFactor(this.save.wave));
    this.enemies.push(e);
  }

  waveComplete() {
    this.waveActive = false;
    const bonus = 10 + this.save.wave * 4;
    this.save.money += bonus;
    this.save.best = Math.max(this.save.best || 0, this.save.wave);
    this.save.wave++;
    this.persist();
    this.refreshHud();
    sfx.win();
    this.banner('WAVE CLEARED', `BONUS +${bonus}`, 'win', 1800);
    this.time.delayedCall(2600, () => {
      if (!this.over) this.startWave();
    });
  }

  damageBase(dmg) {
    if (this.over) return;
    this.baseHp = Math.max(0, this.baseHp - dmg);
    sfx.baseHit();
    this.cameras.main.shake(80, 0.003);
    this.refreshHud();
    if (this.baseHp <= 0) this.gameOver();
  }

  gameOver() {
    this.over = true;
    this.waveActive = false;
    vibrate([60, 40, 120]);
    sfx.lose();
    this.enemies.forEach((e) => e.destroy());
    this.enemies = [];
    this.projectiles.forEach((p) => p.img.destroy());
    this.projectiles = [];
    this.save.best = Math.max(this.save.best || 0, this.save.wave - 1);
    this.persist();
    this.showLosePopup();
  }

  // ------------------------------------------------------------------ main loop
  update(_time, deltaMs) {
    if (this.paused) return;
    const dt = Math.min(0.05, deltaMs / 1000) * this.speed;

    if (this.waveActive) {
      if (this.queue.length) {
        this.spawnTimer -= dt;
        if (this.spawnTimer <= 0) {
          const next = this.queue.shift();
          this.spawn(next.type);
          this.spawnTimer = this.queue.length ? this.queue[0].delay : 0;
        }
      } else if (this.enemies.length === 0) {
        this.waveComplete();
      }
    }

    for (const e of this.enemies) e.update(dt);

    if (!this.over) this.updateTurrets(dt);
    this.updateProjectiles(dt);
  }

  pickTarget(x) {
    let best = null;
    let bestScore = -Infinity;
    for (const e of this.enemies) {
      if (e.hp <= 0 || e.y < TARGET_MIN_Y) continue;
      // Closest to the wall first, slight preference for enemies in front of this turret
      const score = e.y - Math.abs(e.x - x) * 0.15;
      if (score > bestScore && e.hp - (e.pending || 0) > 0) {
        bestScore = score;
        best = e;
      }
    }
    return best;
  }

  updateTurrets(dt) {
    for (let i = 0; i < 5; i++) {
      const t = this.turrets[i];
      if (!t || t.dragging) continue;
      t.cooldown -= dt;
      if (t.cooldown > 0) continue;
      const target = this.pickTarget(SLOTS[i].x);
      if (!target) {
        t.cooldown = 0.1;
        continue;
      }
      t.cooldown = t.interval;
      this.fire(t, target);
    }
  }

  fire(t, target) {
    const s = SLOTS[t.slot];
    const tier = t.level <= 7 ? 1 : t.level <= 14 ? 2 : 3;
    const img = this.add.image(s.x, s.y + MUZZLE_Y, `proj${tier}`).setScale(0.42 + tier * 0.05).setDepth(30);
    target.pending = (target.pending || 0) + t.damage;
    this.projectiles.push({ img, target, dmg: t.damage, vx: 0, vy: -PROJECTILE_SPEED });
    t.shootAnim();
    sfx.shoot();
  }

  updateProjectiles(dt) {
    const keep = [];
    for (const p of this.projectiles) {
      const tg = p.target;
      if (tg && tg.state !== 'dead') {
        const dx = tg.x - p.img.x;
        const dy = tg.y - p.img.y;
        const d = Math.hypot(dx, dy);
        if (d < 30 + PROJECTILE_SPEED * dt) {
          this.hit(p);
          continue;
        }
        p.vx = (dx / d) * PROJECTILE_SPEED;
        p.vy = (dy / d) * PROJECTILE_SPEED;
      } else {
        p.target = null;
      }
      p.img.x += p.vx * dt;
      p.img.y += p.vy * dt;
      p.img.rotation = Math.atan2(p.vy, p.vx) + Math.PI / 2;
      if (p.img.y < -100 || p.img.y > HEIGHT || p.img.x < -100 || p.img.x > WIDTH + 100) {
        p.img.destroy();
        continue;
      }
      keep.push(p);
    }
    this.projectiles = keep;
  }

  hit(p) {
    const e = p.target;
    p.img.destroy();
    e.pending = Math.max(0, (e.pending || 0) - p.dmg);
    const killed = e.takeHit(p.dmg);
    this.spark(e.x + Phaser.Math.Between(-15, 15), e.y + Phaser.Math.Between(-15, 15));
    if (killed) this.kill(e);
    else sfx.hit();
  }

  kill(e) {
    this.save.money += e.reward;
    this.waveDone++;
    this.floatText(e.x, e.y - 40, `+${e.reward}`, '#ffd34d');
    this.explosion(e.x, e.y, e.def.kind === 'hybrid' ? 0.32 : 0.17);
    sfx.explode();
    e.destroy();
    this.enemies = this.enemies.filter((x) => x !== e);
    this.refreshHud();
  }

  // ------------------------------------------------------------------ fx
  spark(x, y) {
    const c = this.add.circle(x, y, 16, 0xfff2a8, 1).setDepth(35);
    this.tweens.add({ targets: c, scale: 2.2, alpha: 0, duration: 140, onComplete: () => c.destroy() });
  }

  explosion(x, y, scale) {
    const ex = this.add.spine(0, 0, 'explosion', 'explosion-atlas');
    ex.setScale(scale);
    const d = ex.skeleton.data;
    ex.setPosition(x - (d.x + d.width / 2) * scale, y + (d.y + d.height / 2) * scale);
    ex.setDepth(35);
    ex.animationState.timeScale = this.speed;
    ex.animationState.setAnimation(0, 'Explosion', false);
    ex.animationState.addListener({ complete: () => this.time.delayedCall(0, () => ex.destroy()) });
  }

  floatText(x, y, text, color) {
    const t = label(this, x, y, text, 56, color).setDepth(90);
    this.tweens.add({ targets: t, y: y - 90, alpha: 0, duration: 800, ease: 'Quad.out', onComplete: () => t.destroy() });
  }

  toast(msg) {
    if (this.toastText) this.toastText.destroy();
    const t = label(this, WIDTH / 2, 2060, msg, 60, '#ffffff').setDepth(150);
    this.toastText = t;
    this.tweens.add({ targets: t, y: 2030, alpha: { from: 1, to: 0 }, delay: 900, duration: 500, onComplete: () => t.destroy() });
  }

  banner(title, sub, kind, hold) {
    const D = 160;
    const c = this.add.container(WIDTH / 2, 820).setDepth(D);
    const glow = this.add.image(0, 0, kind === 'win' ? 'Win_Bg' : 'Lose_Bg').setScale(WIDTH / 392, 0.55).setAlpha(0.8);
    const bar = this.add.image(0, 0, kind === 'win' ? 'Win_Bar1' : 'Lose_Bar1').setScale(1.9);
    const t = label(this, 0, -18, title, 120);
    c.add([glow, bar, t]);
    if (sub) c.add(label(this, 0, 120, sub, 70, '#ffd34d'));
    c.setScale(0.6).setAlpha(0);
    this.tweens.add({ targets: c, scale: 1, alpha: 1, duration: 260, ease: 'Back.out' });
    this.tweens.add({ targets: c, alpha: 0, delay: hold, duration: 350, onComplete: () => c.destroy() });
  }

  // ------------------------------------------------------------------ HUD
  refreshHud() {
    this.moneyText.setText(String(this.save.money));
    const cost = buyCost(this.save.buys);
    this.buyCostText.setText(String(cost));
    this.buyBtn.setEnabled(this.save.money >= cost);
    const prog = this.waveTotal ? this.waveDone / this.waveTotal : 0;
    this.waveBar.setCrop(0, 0, 365 * prog, 28);
    this.defBar.setCrop(0, 0, 819 * (this.baseHp / BASE_HP), 15);
  }

  toggleSpeed() {
    this.speed = this.speed === 1 ? 2 : 1;
    this.speedBtn.setText(`x${this.speed}`);
    this.enemies.forEach((e) => e.setTimeScale(this.speed));
    this.turrets.forEach((t) => t && t.setTimeScale(this.speed));
  }

  persist() {
    this.save.slots = this.turrets.map((t) => (t ? t.level : 0));
    writeSave(this.save);
  }

  // ------------------------------------------------------------------ popups
  modal(build) {
    const D = 200;
    const c = this.add.container(0, 0).setDepth(D);
    const shade = this.add.rectangle(WIDTH / 2, HEIGHT / 2, WIDTH, HEIGHT, 0x000000, 0.6).setInteractive();
    c.add(shade);
    const box = this.add.container(WIDTH / 2, HEIGHT / 2 - 100);
    c.add(box);
    build(box, () => c.destroy());
    box.setScale(0.7);
    this.tweens.add({ targets: box, scale: 1, duration: 220, ease: 'Back.out' });
    return c;
  }

  setPaused(p) {
    this.paused = p;
    const ts = p ? 0 : this.speed;
    this.enemies.forEach((e) => e.setTimeScale(ts));
  }

  openSettings() {
    if (this.paused) return;
    this.setPaused(true);
    this.modal((box, close) => {
      const done = () => {
        close();
        this.setPaused(false);
      };
      box.add(this.add.image(0, 0, 'PopUp_Box').setScale(1.25));
      box.add(label(this, 0, -520, 'SETTINGS', 100));
      box.add(button(this, 400, -560, 'Btn_Close', { onClick: done }).setScale(1.8));

      const st = getSettings();
      const sound = button(this, -150, -260, st.sound ? 'Btn_Sound_On' : 'Btn_Sound_Off', {
        onClick: () => {
          setSetting('sound', !getSettings().sound);
          sound.img.setTexture(getSettings().sound ? 'Btn_Sound_On' : 'Btn_Sound_Off');
        },
      }).setScale(1.3);
      const vib = button(this, 150, -260, st.vibra ? 'Btn_Vibra_On' : 'Btn_Vibra_Off', {
        onClick: () => {
          setSetting('vibra', !getSettings().vibra);
          vib.img.setTexture(getSettings().vibra ? 'Btn_Vibra_On' : 'Btn_Vibra_Off');
        },
      }).setScale(1.3);
      const capStyle = { fontFamily: FONT_ALT, fontSize: 50, color: '#ffffff', fontStyle: '600' };
      box.add([
        sound,
        vib,
        this.add.text(-150, -140, 'SOUND', capStyle).setOrigin(0.5),
        this.add.text(150, -140, 'VIBRATION', capStyle).setOrigin(0.5),
      ]);

      box.add(
        button(this, 0, 40, 'Btn_Green_Active', { pressed: 'Btn_Green_Pressed', text: 'RESUME', size: 80, width: 460, onClick: done }),
      );
      box.add(
        button(this, 0, 230, 'Btn_Orange_Active', {
          pressed: 'Btn_Orange_Pressed',
          text: 'MAIN MENU',
          size: 70,
          width: 460,
          onClick: () => {
            this.persist();
            this.scene.start('Menu');
          },
        }),
      );
      box.add(
        button(this, 0, 410, 'AdsBtn_Active', {
          text: 'RESET PROGRESS',
          size: 50,
          width: 400,
          onClick: () => {
            clearSave();
            this.scene.restart();
          },
        }),
      );
    });
  }

  showLosePopup() {
    this.banner('DEFEAT', null, 'lose', 100000);
    this.time.delayedCall(700, () => {
      this.modal((box, close) => {
        box.add(this.add.image(0, 140, 'PopUp_Box').setScale(1.0, 0.62));
        box.add(label(this, 0, -20, `YOU REACHED WAVE ${this.save.wave}`, 70));
        box.add(label(this, 0, 70, 'Merge stronger turrets and try again!', 46, '#ffd34d'));
        box.add(
          button(this, 0, 230, 'Btn_Green_Active', {
            pressed: 'Btn_Green_Pressed',
            text: 'RETRY WAVE',
            size: 76,
            width: 480,
            onClick: () => {
              close();
              this.children.list.filter((o) => o.depth === 160).forEach((o) => o.destroy());
              this.startWave();
            },
          }),
        );
      });
    });
  }
}
