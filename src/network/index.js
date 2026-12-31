import { PROTOCOL_VERSION } from './protocol.js';

// Couche réseau volontairement isolée.
// En étape 1, le jeu tourne en local. Plus tard, on branchera ici
// un relais WebSocket léger (pas de WebRTC / P2P).

export class NetworkClient {
  constructor() {
    this.mode = 'local';
    this.connected = false;
    this.roomCode = null;
    this.nickname = '';
    this.protocolVersion = PROTOCOL_VERSION;
    this.listeners = new Map();
  }

  startLocal(nickname) {
    this.mode = 'local';
    this.connected = false;
    this.roomCode = null;
    this.nickname = nickname;
  }

  send(_type, _payload) {
    // Étape 2 : envoyer au relais.
  }

  on(type, handler) {
    this.listeners.set(type, handler);
  }

  disconnect() {
    this.connected = false;
    this.roomCode = null;
  }
}
