// Messages prévus pour le relais WebSocket (étape 2).
// Salles privées à 4 lettres, 2 à 8 joueurs, sans compte et sans chat libre.

export const PROTOCOL_VERSION = 1;

export const CLIENT_MESSAGES = {
  JOIN: 'join',
  LEAVE: 'leave',
  STATE: 'state',
  GATHER: 'gather',
  CRAFT: 'craft',
  PLACE: 'place',
  EMOTE: 'emote',
  FEED: 'feed',
  FISH: 'fish',
};

export const SERVER_MESSAGES = {
  WELCOME: 'welcome',
  SNAPSHOT: 'snapshot',
  PLAYER_JOINED: 'player_joined',
  PLAYER_LEFT: 'player_left',
  WORLD_EVENT: 'world_event',
  ERROR: 'error',
};

export function makeRoomCode(rng = Math.random) {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
  let code = '';
  for (let i = 0; i < 4; i += 1) {
    code += alphabet[Math.floor(rng() * alphabet.length)];
  }
  return code;
}
