import { START_MONEY, SLOTS } from './config.js';

const KEY = 'mt_save_v1';

export function newSave() {
  return { wave: 1, money: START_MONEY, buys: 0, slots: SLOTS.map(() => 0), best: 0 };
}

export function loadSave() {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return null;
    const s = JSON.parse(raw);
    if (!Array.isArray(s.slots) || s.slots.length !== SLOTS.length) return null;
    return { ...newSave(), ...s };
  } catch {
    return null;
  }
}

export function writeSave(s) {
  try {
    localStorage.setItem(KEY, JSON.stringify(s));
  } catch {
    /* storage unavailable: progress just won't persist */
  }
}

export function clearSave() {
  try {
    localStorage.removeItem(KEY);
  } catch {
    /* ignore */
  }
}
