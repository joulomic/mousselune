export const WORLD_SIZE = 104;
export const FOREST_CORE = 78;
export const WORLD_SEED = 20261231;
export const SAVE_KEY = 'mousselune-save-v1';
export const RESPAWN_MS = 38000;

export const POND = { x: 15.5, z: -11.5, radius: 6.2 };
export const WATER_Y = -0.18;
export const DOCK_DECK = 0.17;
export const SPAWN = { x: 0, z: 2.4 };
export const CLEARING_RADIUS = 10.5;

export const CABIN = {
  apothem: 2.05,
  thickness: 0.14,
  wallHeight: 1.92,
  doorWidth: 1.18,
  doorHeight: 1.52,
  roofRadius: 2.42,
  roofBase: 1.92,
  roofHeight: 2.82,
  sides: 6,
};

export const HAIR_STYLES = [
  { id: 'court', name: 'Court' },
  { id: 'couettes', name: 'Couettes' },
  { id: 'long', name: 'Long' },
  { id: 'ebouriffe', name: 'Ébouriffé' },
  { id: 'frange', name: 'Frange' },
  { id: 'chignon', name: 'Chignon' },
];

export const HAIR_COLORS = [
  { id: 'brun', name: 'Brun', color: 0x3b2a22 },
  { id: 'noir', name: 'Noir', color: 0x1d1a18 },
  { id: 'blond', name: 'Blond', color: 0xe2c27a },
  { id: 'roux', name: 'Roux', color: 0xb85a32 },
  { id: 'rose', name: 'Rose', color: 0xe089a8 },
  { id: 'mousse', name: 'Mousse', color: 0x6f9a62 },
];

export const OUTFITS = [
  { id: 'mousse', name: 'Tunique mousse', tunic: 0x5b8f6a, pants: 0x3f4d62 },
  { id: 'cerise', name: 'Pull cerise', tunic: 0xc4515c, pants: 0x4a3340 },
  { id: 'ciel', name: 'Veste ciel', tunic: 0x5a8fbf, pants: 0x31465c },
  { id: 'lilas', name: 'Robe lilas', tunic: 0x9a74c4, pants: 0x9a74c4 },
  { id: 'miel', name: 'Salopette miel', tunic: 0xd7a15a, pants: 0x6a4a32 },
  { id: 'nuit', name: 'Cape nuit', tunic: 0x3d4a6b, pants: 0x2a3144 },
];

export const DEFAULT_AVATAR = {
  hairStyle: 'court',
  hairColor: 'brun',
  outfit: 'mousse',
};

export function normalizeAvatar(avatar = {}) {
  const hairStyle = HAIR_STYLES.some((item) => item.id === avatar.hairStyle) ? avatar.hairStyle : DEFAULT_AVATAR.hairStyle;
  const hairColor = HAIR_COLORS.some((item) => item.id === avatar.hairColor) ? avatar.hairColor : DEFAULT_AVATAR.hairColor;
  const outfit = OUTFITS.some((item) => item.id === avatar.outfit) ? avatar.outfit : DEFAULT_AVATAR.outfit;
  return { hairStyle, hairColor, outfit };
}

export function avatarLook(avatar = {}) {
  const clean = normalizeAvatar(avatar);
  const hair = HAIR_COLORS.find((item) => item.id === clean.hairColor);
  const outfit = OUTFITS.find((item) => item.id === clean.outfit);
  return {
    ...clean,
    hair: hair.color,
    tunic: outfit.tunic,
    pants: outfit.pants,
  };
}

export const MATERIALS = {
  wood: { id: 'wood', name: 'Bois', color: '#d7a15a' },
  stone: { id: 'stone', name: 'Pierre', color: '#b7c0c6' },
  fiber: { id: 'fiber', name: 'Fibres', color: '#d5e08a' },
  berries: { id: 'berries', name: 'Baies', color: '#ef6b86' },
  fish: { id: 'fish', name: 'Poisson', color: '#7ec8e3' },
  flower: { id: 'flower', name: 'Fleur', color: '#f0a0b4' },
};

export const PLACEABLES = {
  bench: { id: 'bench', name: 'Banc', radius: 0.68, height: 0.5, jumpable: true, shape: 'box', hw: 0.66, hd: 0.22 },
  fence: { id: 'fence', name: 'Barrière', radius: 0.9, height: 0.85, jumpable: true },
  campfire: { id: 'campfire', name: 'Feu de camp', radius: 0.8, height: 0.42, jumpable: true },
  lamp: { id: 'lamp', name: 'Lampadaire', radius: 0.45, height: 1.8, jumpable: false },
  tent: { id: 'tent', name: 'Tente', radius: 1.15, height: 1.35, jumpable: false, shape: 'cone', baseHeight: 0, sides: 4, yawOffset: Math.PI / 4 },
  cabin: { id: 'cabin', name: 'Cabane', radius: 2.42, height: 2.82, jumpable: false, shape: 'cabin', baseHeight: 1.92, sides: 6, yawOffset: 0 },
  dock: { id: 'dock', name: 'Ponton', radius: 1.2, height: 0.22, jumpable: true },
  feeder: { id: 'feeder', name: 'Mangeoire', radius: 0.75, height: 0.42, jumpable: true },
  flowers: { id: 'flowers', name: 'Parterre', radius: 0.7, height: 0.38, jumpable: true },
  chest: { id: 'chest', name: 'Coffre', radius: 0.7, height: 0.58, jumpable: true },
  seeds: { id: 'seeds', name: 'Graines', radius: 0.55, height: 0.22, jumpable: true },
  bed: { id: 'bed', name: 'Lit', radius: 0.95, height: 0.46, jumpable: true, shape: 'box', hw: 0.58, hd: 0.96 },
};

export const RECIPES = [
  { id: 'bench', name: 'Banc', cost: { wood: 4 } },
  { id: 'fence', name: 'Barrière', cost: { wood: 3 } },
  { id: 'campfire', name: 'Feu de camp', cost: { wood: 3, stone: 2 } },
  { id: 'lamp', name: 'Lampadaire', cost: { wood: 2, stone: 1, fiber: 1 } },
  { id: 'tent', name: 'Tente', cost: { wood: 6, fiber: 4 } },
  { id: 'cabin', name: 'Cabane', cost: { wood: 12, stone: 6 } },
  { id: 'dock', name: 'Ponton', cost: { wood: 5 } },
  { id: 'feeder', name: 'Mangeoire', cost: { wood: 3, fiber: 2 } },
  { id: 'flowers', name: 'Parterre', cost: { fiber: 2, berries: 2 } },
  { id: 'chest', name: 'Coffre', cost: { wood: 6, stone: 2 } },
  { id: 'seeds', name: 'Graines', cost: { fiber: 2, berries: 1 } },
  { id: 'bed', name: 'Lit', cost: { wood: 5, fiber: 3 } },
];

export const EMOTES = [
  { id: 'wave', label: 'Coucou', icon: '👋' },
  { id: 'heart', label: 'Cœur', icon: '💛' },
  { id: 'laugh', label: 'Rire', icon: '😄' },
  { id: 'sit', label: 'Pause', icon: '🌿' },
];

export const SEED_GROW_MS = 28000;
export const HOTBAR_SIZE = 9;
export const HOTBAR_KEYS = ['Digit1', 'Digit2', 'Digit3', 'Digit4', 'Digit5', 'Digit6', 'Digit7', 'Digit8', 'Digit9'];

export function emptyHotbar() {
  return Array.from({ length: HOTBAR_SIZE }, () => null);
}

export function syncHotbar(placeables, previous = []) {
  const next = emptyHotbar();
  const used = new Set();
  previous.forEach((id, index) => {
    if (index < HOTBAR_SIZE && id && (placeables[id] || 0) > 0) {
      next[index] = id;
      used.add(id);
    }
  });
  for (const id of Object.keys(PLACEABLES)) {
    if ((placeables[id] || 0) > 0 && !used.has(id)) {
      const empty = next.indexOf(null);
      if (empty !== -1) next[empty] = id;
    }
  }
  return next;
}

export const STORE_KEYS = ['wood', 'stone', 'fiber', 'berries', 'fish', 'flower'];

export function emptyStorage() {
  return Object.fromEntries(STORE_KEYS.map((id) => [id, 0]));
}

export function emptyInventory() {
  return {
    wood: 0,
    stone: 0,
    fiber: 0,
    berries: 0,
    fish: 0,
    flower: 0,
    placeables: Object.fromEntries(Object.keys(PLACEABLES).map((id) => [id, 0])),
  };
}

export function canAfford(inventory, cost) {
  return Object.entries(cost).every(([key, amount]) => (inventory[key] || 0) >= amount);
}

export function payCost(inventory, cost) {
  for (const [key, amount] of Object.entries(cost)) {
    inventory[key] -= amount;
  }
}

export function formatCost(cost) {
  return Object.entries(cost)
    .map(([key, amount]) => `${amount} ${MATERIALS[key].name.toLowerCase()}`)
    .join(' · ');
}
