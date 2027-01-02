import { DEFAULT_AVATAR, SAVE_KEY, emptyHotbar, emptyInventory, normalizeAvatar } from './config.js';

export function loadSave() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return null;
    const data = JSON.parse(raw);
    if (!data || data.version !== 1) return null;
    return data;
  } catch {
    return null;
  }
}

export function writeSave(data) {
  localStorage.setItem(SAVE_KEY, JSON.stringify({ version: 1, ...data }));
}

export function clearSave() {
  localStorage.removeItem(SAVE_KEY);
}

export function createNewSave(nickname, avatar = DEFAULT_AVATAR) {
  return {
    version: 1,
    nickname,
    avatar: normalizeAvatar(avatar),
    player: { x: 0, z: 2.4, yaw: 0 },
    inventory: emptyInventory(),
    hotbar: emptyHotbar(),
    harvested: {},
    placed: [],
    fed: {},
  };
}
