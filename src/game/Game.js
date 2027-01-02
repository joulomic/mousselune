import * as THREE from 'three';
import {
  EMOTES,
  HOTBAR_KEYS,
  MATERIALS,
  PLACEABLES,
  RECIPES,
  RESPAWN_MS,
  SEED_GROW_MS,
  SPAWN,
  STORE_KEYS,
  emptyStorage,
  canAfford,
  emptyHotbar,
  emptyInventory,
  payCost,
  syncHotbar,
  avatarLook,
  normalizeAvatar,
} from './config.js';
import { createFollowCamera } from './camera.js';
import { Input } from './input.js';
import { createPlayer } from './player.js';
import { createWorld } from './world.js';
import { createWildlife } from './animals.js';
import { createCharacter, createGhost, createHighlight } from './meshes.js';
import { clearSave, createNewSave, loadSave, writeSave } from './save.js';
import { cycleInfo, wrapDayTime } from './daynight.js';
import { NetworkClient } from '../network/index.js';
import { createHud } from '../ui/hud.js';

const RESOURCE_LABELS = {
  wood: 'Ramasser du bois',
  stone: 'Ramasser une pierre',
  fiber: 'Ramasser des fibres',
  berries: 'Cueillir des baies',
  flower: 'Cueillir une fleur',
};

const OBJECT_PROMPTS = {
  chest: 'Ouvrir le coffre',
  bench: 'S’asseoir',
  campfire: 'Se réchauffer',
  lamp: 'Allumer ou éteindre',
  tent: 'Se reposer',
  cabin: 'Se reposer',
  dock: 'Pêcher',
  feeder: 'Mettre des baies',
  flowers: 'Cueillir des fleurs',
  fence: 'S’appuyer',
  bed: 'Dormir',
  seeds: 'Regarder les graines',
};

export class Game {
  constructor(root) {
    this.root = root;
    this.network = new NetworkClient();
    this.save = loadSave();
    this.running = false;
    this.craftOpen = false;
    this.helpOpen = false;
    this.selectedPlaceable = null;
    this.ghost = null;
    this.ghostRot = 0;
    this.fishing = null;
    this.chestOpen = null;
    this.lastSave = 0;
    this.dayTime = wrapDayTime(this.save?.dayTime || 0);
    this.avatar = normalizeAvatar(this.save?.avatar);
    this.clock = new THREE.Clock();
  }

  mount() {
    this.hud = createHud(this.root, {
      onPlay: (nickname, fresh, avatar) => this.start(nickname, fresh, avatar),
      onAvatar: (avatar) => this.setAvatar(avatar),
      onToggleCraft: (force) => this.toggleCraft(force),
      onToggleHelp: (open) => this.toggleHelp(open),
      onCraft: (id) => this.craft(id),
      onSelectPlaceable: (id) => this.selectPlaceable(id),
      onEmote: (id) => this.playEmote(id),
      onCloseChest: () => this.closeChest(),
      onChestPut: (id) => this.moveChestItem(id, 1),
      onChestTake: (id) => this.moveChestItem(id, -1),
    });
    this.initRenderer();
    this.initAvatarPreview();
    this.hud.showTitle(this.save);
    window.addEventListener('resize', () => this.resize());
    this.renderer.setAnimationLoop(() => this.frame());
  }

  initRenderer() {
    this.renderer = new THREE.WebGLRenderer({
      canvas: this.hud.canvas,
      antialias: true,
    });
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(60, 1, 0.1, 210);
    this.world = createWorld(this.scene);
    this.world.setDayNight(cycleInfo(this.dayTime));
    this.player = createPlayer(this.scene, this.world);
    this.player.applyLook(this.avatar);
    this.follow = createFollowCamera(this.camera);
    this.wildlife = createWildlife(this.scene, this.world);
    this.highlight = createHighlight();
    this.scene.add(this.highlight);
    this.input = new Input(this.hud.canvas);
    this.inventory = emptyInventory();
    this.hotbar = emptyHotbar();
    this.placed = [];
    this.resize();
  }

  initAvatarPreview() {
    this.previewScene = new THREE.Scene();
    this.previewScene.add(new THREE.HemisphereLight(0xf4efe4, 0x6a7a58, 1.15));
    const key = new THREE.DirectionalLight(0xfff1c8, 0.9);
    key.position.set(1.4, 2.2, 2.4);
    this.previewScene.add(key);
    this.previewCamera = new THREE.PerspectiveCamera(32, 150 / 176, 0.1, 12);
    this.previewCamera.position.set(0, 1.05, 2.7);
    this.previewCamera.lookAt(0, 0.85, 0);
    this.previewRenderer = new THREE.WebGLRenderer({
      canvas: this.hud.previewCanvas,
      antialias: true,
      alpha: true,
    });
    this.previewRenderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.previewRenderer.setSize(150, 176, false);
    this.setAvatar(this.avatar);
  }

  setAvatar(avatar) {
    this.avatar = normalizeAvatar(avatar);
    if (this.previewAvatar) this.previewScene.remove(this.previewAvatar);
    this.previewAvatar = createCharacter(avatarLook(this.avatar));
    this.previewScene.add(this.previewAvatar);
    this.player?.applyLook(this.avatar);
    if (this.save) {
      this.save.avatar = this.avatar;
      writeSave(this.save);
    }
  }

  start(nickname, fresh, avatar) {
    const cleanName = this.save?.nickname || nickname || 'Lune';
    this.avatar = normalizeAvatar(avatar || this.avatar || this.save?.avatar);
    if (fresh) {
      clearSave();
      this.save = createNewSave(cleanName, this.avatar);
    } else if (this.save) {
      this.save.nickname = cleanName;
      this.save.avatar = this.avatar;
    } else {
      this.save = createNewSave(cleanName, this.avatar);
    }
    this.player.applyLook(this.avatar);

    this.network.startLocal(cleanName);
    this.inventory = { ...emptyInventory(), ...this.save.inventory };
    this.inventory.placeables = {
      ...emptyInventory().placeables,
      ...(this.save.inventory?.placeables || {}),
    };
    this.hotbar = syncHotbar(this.inventory.placeables, this.save.hotbar || emptyHotbar());
    this.save.harvested = this.save.harvested || {};
    this.world.applyHarvested(this.save.harvested);
    this.rebuildPlaced(this.save.placed || []);
    this.world.hideResourcesNear(this.placed);
    this.player.setPose(
      this.save.player?.x ?? SPAWN.x,
      this.save.player?.z ?? SPAWN.z,
      this.save.player?.yaw ?? 0,
    );
    this.selectedPlaceable = null;
    this.chestOpen = null;
    this.hud.setChestOpen(false);
    if (this.ghost) {
      this.scene.remove(this.ghost);
      this.ghost = null;
    }
    this.dayTime = wrapDayTime(fresh ? 0 : (this.save.dayTime || 0));
    this.world.setDayNight(cycleInfo(this.dayTime));
    this.hud.showGame(cleanName);
    this.hud.setDayLabel(cycleInfo(this.dayTime).label);
    this.refreshHud();
    this.input.setEnabled(true);
    this.input.setLookEnabled(true);
    this.running = true;
    this.input.lockPointer();
    this.persist();
  }

  rebuildPlaced(list) {
    this.world.placedGroup.clear();
    this.world.removePlacedColliders();
    this.placed = [];
    for (const item of list) {
      this.addPlaced(item, false);
    }
  }

  visualType(item) {
    if (item.type === 'seeds' && item.grown) return 'flowers';
    return item.type;
  }

  makeSolidMesh(type) {
    const mesh = createGhost(type);
    mesh.traverse((child) => {
      if (child.isMesh) {
        child.material.transparent = false;
        child.material.opacity = 1;
        child.castShadow = true;
        child.receiveShadow = true;
      }
    });
    return mesh;
  }

  addPlaced(item, withCollider = true) {
    if (item.type === 'seeds') {
      if (!item.growAt && item.grown !== false) item.grown = true;
      else if (item.growAt && Date.now() >= item.growAt) item.grown = true;
    }
    const placedMesh = this.makeSolidMesh(this.visualType(item));
    placedMesh.position.set(item.x, this.world.placeY(item.type, item.x, item.z), item.z);
    placedMesh.rotation.y = item.rot || 0;
    this.world.placedGroup.add(placedMesh);
    const placed = { ...item, mesh: placedMesh, radius: PLACEABLES[item.type]?.radius ?? item.radius };
    if (placed.type === 'chest') placed.storage = { ...emptyStorage(), ...(placed.storage || {}) };
    if (placed.type === 'lamp' && placed.lit !== false) placed.lit = true;
    if (placed.type === 'feeder') placed.bait = placed.bait || 0;
    this.applyLamp(placed);
    this.refreshFlowerBed(placed);
    this.placed.push(placed);
    this.world.addPlacedCollider(placed);
  }

  applyLamp(placed) {
    if (placed.type !== 'lamp' || !placed.mesh) return;
    const on = placed.lit !== false;
    placed.mesh.traverse((child) => {
      if (child.isPointLight) child.intensity = on ? 1.1 : 0;
      if (child.isMesh && child.material && child.material.emissive) {
        child.material.emissiveIntensity = on ? 0.9 : 0.05;
      }
    });
  }

  setChestLid(placed, open) {
    const lid = placed?.mesh?.getObjectByName('lid');
    if (!lid) return;
    lid.rotation.x = open ? -0.9 : 0;
    lid.position.y = open ? 0.62 : 0.52;
    lid.position.z = open ? -0.16 : 0;
  }

  flowerBedReady(item) {
    return !item.pickedAt || Date.now() >= item.pickedAt;
  }

  refreshFlowerBed(item) {
    if (!item?.mesh) return;
    if (item.type !== 'flowers' && !(item.type === 'seeds' && item.grown)) return;
    const ready = this.flowerBedReady(item);
    item.mesh.traverse((child) => {
      if (child.userData.bloom) child.visible = ready;
    });
  }

  growSeeds() {
    const now = Date.now();
    let grew = false;
    for (const item of this.placed) {
      if (item.type !== 'seeds' || item.grown || !item.growAt || now < item.growAt) continue;
      item.grown = true;
      this.world.placedGroup.remove(item.mesh);
      item.mesh = this.makeSolidMesh('flowers');
      item.mesh.position.set(item.x, this.world.heightAt(item.x, item.z), item.z);
      item.mesh.rotation.y = item.rot || 0;
      this.world.placedGroup.add(item.mesh);
      this.refreshFlowerBed(item);
      grew = true;
    }
    let regrew = false;
    for (const item of this.placed) {
      if (item.pickedAt && now >= item.pickedAt) {
        item.pickedAt = 0;
        this.refreshFlowerBed(item);
        regrew = true;
      }
    }
    if (grew) this.hud.toast('Les graines ont poussé !');
    else if (regrew) this.hud.toast('Les fleurs ont repoussé.');
    if (grew || regrew) this.persist();
  }

  resize() {
    const width = window.innerWidth;
    const height = window.innerHeight;
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height, false);
  }

  toggleCraft(force) {
    if (!this.running) return;
    this.craftOpen = typeof force === 'boolean' ? force : !this.craftOpen;
    if (this.craftOpen) {
      this.helpOpen = false;
      this.closeChest();
    }
    this.hud.setCraftOpen(this.craftOpen, this.inventory);
    this.hud.setHelpOpen(this.helpOpen);
    this.syncMenuInput();
  }

  toggleHelp(open) {
    this.helpOpen = open;
    if (open) {
      this.craftOpen = false;
      this.closeChest();
    }
    this.hud.setHelpOpen(open);
    this.hud.setCraftOpen(this.craftOpen, this.inventory);
    this.syncMenuInput();
  }

  syncMenuInput() {
    this.input.setEnabled(this.running);
    this.input.setLookEnabled(this.running && !this.craftOpen && !this.helpOpen && !this.chestOpen);
    if (this.craftOpen || this.helpOpen || this.chestOpen) {
      this.input.clearKeys();
      if (document.pointerLockElement) document.exitPointerLock();
    } else if (this.running) {
      this.input.lockPointer();
    }
  }

  refreshHud() {
    this.hotbar = syncHotbar(this.inventory.placeables, this.hotbar);
    this.hud.renderInventory(this.inventory, this.selectedPlaceable, this.hotbar);
  }

  craft(id) {
    const recipe = RECIPES.find((item) => item.id === id);
    if (!recipe || !canAfford(this.inventory, recipe.cost)) return;
    payCost(this.inventory, recipe.cost);
    this.inventory.placeables[id] += 1;
    this.refreshHud();
    this.hud.renderRecipes(this.inventory);
    this.toggleCraft(false);
    this.selectPlaceable(id);
    this.hud.toast(`${recipe.name} fabriqué ! Regarde où tu veux le poser, puis appuie sur E.`);
    this.persist();
  }

  selectPlaceable(id) {
    if (this.selectedPlaceable === id) {
      this.cancelPlacement();
      return;
    }
    if (!this.inventory.placeables[id]) return;
    this.selectedPlaceable = id;
    this.ghostRot = this.follow.state.yaw + Math.PI;
    if (this.ghost) this.scene.remove(this.ghost);
    this.ghost = createGhost(id);
    this.scene.add(this.ghost);
    this.refreshHud();
    this.hud.toast('Regarde l’endroit, E ou clic pour poser, R pour tourner.');
  }

  cancelPlacement() {
    this.selectedPlaceable = null;
    if (this.ghost) {
      this.scene.remove(this.ghost);
      this.ghost = null;
    }
    this.refreshHud();
  }

  selectHotbarSlot(index) {
    const id = this.hotbar[index];
    if (!id) {
      this.hud.toast(`La case ${index + 1} est vide. Fabrique d’abord un objet.`);
      return;
    }
    this.selectPlaceable(id);
  }

  playEmote(id) {
    const emote = EMOTES.find((item) => item.id === id);
    if (!emote || !this.running) return;
    if (emote.id === 'sit') this.player.state.sitting = !this.player.state.sitting;
    else this.player.showEmote(emote.icon);
  }

  sameCabinSpace(x, z) {
    const here = this.world.cabinAt(this.player.state.x, this.player.state.z, this.player.state.y);
    if (!here) return true;
    const there = this.world.cabinAt(x, z, 0);
    return Boolean(there && there.placedId === here.placedId);
  }

  nearestPlaced() {
    let best = null;
    let bestDist = 2.3;
    const cabin = this.world.cabinAt(this.player.state.x, this.player.state.z, this.player.state.y);
    for (const item of this.placed) {
      if (item.type === 'cabin') continue;
      if (!OBJECT_PROMPTS[item.type] && item.type !== 'seeds') continue;
      if (!this.sameCabinSpace(item.x, item.z)) continue;
      const dist = Math.hypot(item.x - this.player.state.x, item.z - this.player.state.z);
      if (dist < bestDist) {
        best = item;
        bestDist = dist;
      }
    }
    if (best) return { item: best, dist: bestDist };
    if (!cabin) return null;
    const home = this.placed.find((item) => item.id === cabin.placedId);
    return home ? { item: home, dist: 0 } : null;
  }

  nearestResource() {
    let best = null;
    let bestDist = 2.7;
    for (const resource of this.world.resources) {
      if (!resource.available || !resource.harvestable || resource.sheltered) continue;
      if (!this.sameCabinSpace(resource.x, resource.z)) continue;
      const dist = Math.hypot(resource.x - this.player.state.x, resource.z - this.player.state.z);
      if (dist < bestDist) {
        best = resource;
        bestDist = dist;
      }
    }
    return best;
  }

  cabinView() {
    for (const item of this.placed) {
      if (item.type !== 'cabin' || !item.mesh) continue;
      item.mesh.traverse((child) => {
        if (child.userData.cabinPart) child.visible = true;
      });
    }
    return this.world.insideCabin(this.player.state.x, this.player.state.z, this.player.state.y);
  }

  containCabinCamera(camera) {
    const cabin = this.world.cabinAt(this.player.state.x, this.player.state.z, this.player.state.y);
    if (!cabin) return;
    const inner = (cabin.innerR || 1.9) - 0.18;
    const ceiling = Math.min((cabin.baseHeight || 1.92) - 0.14, this.player.mesh.position.y + 1.52);
    const floor = 1.05;
    const playerX = this.player.mesh.position.x;
    const playerZ = this.player.mesh.position.z;
    camera.position.y = Math.max(floor, Math.min(ceiling, camera.position.y));
    const outside = () => Math.hypot(camera.position.x - cabin.x, camera.position.z - cabin.z) > inner;
    if (!outside()) return;
    const startX = camera.position.x;
    const startZ = camera.position.z;
    for (let i = 1; i <= 24; i += 1) {
      const t = i / 24;
      camera.position.x = startX + (playerX - startX) * t;
      camera.position.z = startZ + (playerZ - startZ) * t;
      if (!outside()) return;
    }
    camera.position.x = playerX;
    camera.position.z = playerZ;
  }

  containCamera(camera, state = {}) {
    const insideCabin = this.world.insideCabin(this.player.state.x, this.player.state.z, this.player.state.y);
    if (insideCabin) {
      if (!state.firstPerson) {
        camera.position.set(
          this.player.mesh.position.x,
          this.player.mesh.position.y + 1.22,
          this.player.mesh.position.z,
        );
        this.player.mesh.visible = false;
      }
      this.containCabinCamera(camera);
      return;
    }
    if (state.firstPerson) return;
    this.world.pullCameraClear(
      camera,
      this.player.mesh.position.x,
      this.player.mesh.position.y + 1.18,
      this.player.mesh.position.z,
    );
  }

  hideBlockingTrees() {
    const cam = this.camera.position;
    const headX = this.player.mesh.position.x;
    const headY = this.player.mesh.position.y + 1.05;
    const headZ = this.player.mesh.position.z;
    const dx = headX - cam.x;
    const dy = headY - cam.y;
    const dz = headZ - cam.z;
    const lengthSq = dx * dx + dy * dy + dz * dz || 1;
    for (const resource of this.world.resources) {
      if ((resource.kind !== 'wood' && resource.kind !== 'ancient') || !resource.available || resource.sheltered) continue;
      const crownY = resource.mesh.position.y + (resource.mesh.userData.crownY || 1.9);
      const t = Math.max(0, Math.min(1, ((resource.x - cam.x) * dx + (crownY - cam.y) * dy + (resource.z - cam.z) * dz) / lengthSq));
      const px = cam.x + dx * t;
      const py = cam.y + dy * t;
      const pz = cam.z + dz * t;
      const blocked = t > 0.08 && t < 0.96 && Math.hypot(px - resource.x, py - crownY, pz - resource.z) < (resource.mesh.userData.blockRadius || 1.45);
      resource.mesh.visible = !blocked;
    }
  }

  canReachGround() {
    return this.player.state.y <= 0.72;
  }

  currentTarget() {
    if (this.selectedPlaceable) return { type: 'place' };
    if (!this.canReachGround()) return null;
    const animal = this.wildlife.nearest(this.player.state.x, this.player.state.z);
    const nearbyAnimal = animal && this.sameCabinSpace(animal.x, animal.z) ? animal : null;
    const resource = this.nearestResource();
    const placed = this.nearestPlaced();
    const pondDist = this.world.pondDistance(this.player.state.x, this.player.state.z);
    const insideCabin = this.world.insideCabin(this.player.state.x, this.player.state.z, this.player.state.y);
    const nearPond = !insideCabin && pondDist < 8.1;
    const resourceDist = resource
      ? Math.hypot(resource.x - this.player.state.x, resource.z - this.player.state.z)
      : Infinity;
    if (placed && placed.dist <= resourceDist) return { type: 'object', item: placed.item };
    if (resource) return { type: 'resource', resource };
    if (nearbyAnimal) return { type: 'animal', animal: nearbyAnimal };
    if (nearPond) return { type: 'pond' };
    return null;
  }

  openChest(item) {
    this.chestOpen = item;
    this.craftOpen = false;
    this.helpOpen = false;
    this.hud.setCraftOpen(false, this.inventory);
    this.hud.setHelpOpen(false);
    this.setChestLid(item, true);
    this.hud.setChestOpen(true, this.inventory, item.storage);
    this.syncMenuInput();
  }

  closeChest() {
    if (!this.chestOpen) {
      this.hud?.setChestOpen(false);
      return;
    }
    this.setChestLid(this.chestOpen, false);
    this.chestOpen = null;
    this.hud.setChestOpen(false);
    this.syncMenuInput();
  }

  moveChestItem(id, direction) {
    const chest = this.chestOpen;
    if (!chest || !STORE_KEYS.includes(id)) return;
    chest.storage = { ...emptyStorage(), ...(chest.storage || {}) };
    if (direction > 0) {
      if ((this.inventory[id] || 0) <= 0) return;
      this.inventory[id] -= 1;
      chest.storage[id] += 1;
    } else {
      if ((chest.storage[id] || 0) <= 0) return;
      chest.storage[id] -= 1;
      this.inventory[id] += 1;
    }
    this.refreshHud();
    this.hud.setChestOpen(true, this.inventory, chest.storage);
    this.persist();
  }

  usePlaced(item) {
    if (item.type === 'chest') {
      this.openChest(item);
      return;
    }
    if (item.type === 'bench') {
      this.player.state.sitting = true;
      this.player.state.sitTarget = { x: item.x, z: item.z };
      this.player.state.y = Math.max(this.player.state.y, 0.5);
      this.player.state.yaw = (item.rot || 0) + Math.PI / 2;
      this.hud.toast('Tu t’assois sur le banc.');
      return;
    }
    if (item.type === 'fence') {
      this.player.state.sitting = true;
      this.player.state.sitTarget = null;
      this.hud.toast('Tu t’appuies sur la barrière.');
      return;
    }
    if (item.type === 'campfire') {
      if (this.inventory.fish > 0) {
        this.inventory.fish -= 1;
        this.player.state.sitting = true;
        this.hud.toast('Tu fais griller un poisson. Miam !');
        this.refreshHud();
        this.persist();
      } else {
        this.player.state.sitting = true;
        this.hud.toast('Le feu te réchauffe.');
      }
      return;
    }
    if (item.type === 'lamp') {
      item.lit = item.lit === false;
      this.applyLamp(item);
      this.hud.toast(item.lit ? 'La lampe est allumée.' : 'La lampe est éteinte.');
      this.persist();
      return;
    }
    if (item.type === 'tent') {
      this.player.state.sitting = true;
      this.hud.toast('Tu te reposes sous la tente.');
      return;
    }
    if (item.type === 'cabin') {
      this.player.state.sitting = true;
      this.hud.toast('Tu te reposes dans la cabane.');
      return;
    }
    if (item.type === 'bed') {
      this.sleepInBed();
      return;
    }
    if (item.type === 'dock') {
      this.startFishing();
      return;
    }
    if (item.type === 'feeder') {
      if (this.inventory.berries <= 0) {
        this.hud.toast('Il te faut des baies pour la mangeoire.');
        return;
      }
      this.inventory.berries -= 1;
      item.bait = (item.bait || 0) + 1;
      this.hud.toast('Les animaux vont venir manger.');
      this.refreshHud();
      this.persist();
      return;
    }
    if (item.type === 'flowers' || (item.type === 'seeds' && item.grown)) {
      if (!this.flowerBedReady(item)) {
        this.hud.toast('Les fleurs repoussent doucement.');
        return;
      }
      item.pickedAt = Date.now() + RESPAWN_MS;
      this.inventory.flower = (this.inventory.flower || 0) + 1;
      this.refreshFlowerBed(item);
      this.hud.toast('+1 fleur');
      this.refreshHud();
      this.persist();
      return;
    }
    if (item.type === 'seeds') {
      this.hud.toast('Les graines poussent doucement.');
    }
  }

  interact() {
    if (this.fishing) {
      this.tryCatchFish();
      return;
    }
    if (this.selectedPlaceable) {
      this.tryPlace();
      return;
    }
    const target = this.currentTarget();
    if (!target) return;
    if (target.type === 'object') {
      this.usePlaced(target.item);
      return;
    }
    if (target.type === 'resource') {
      const { resource } = target;
      if (!resource.harvestable) {
        this.hud.toast('Cet arbre est trop grand pour être coupé.');
        return;
      }
      this.world.harvest(resource);
      this.inventory[resource.kind] += 1;
      this.save.harvested[resource.id] = resource.respawnAt;
      this.hud.toast(`+1 ${MATERIALS[resource.kind].name.toLowerCase()}`);
      this.refreshHud();
      this.persist();
      return;
    }
    if (target.type === 'animal') {
      if (this.inventory.berries <= 0) {
        this.hud.toast('Il te faut des baies pour nourrir cet animal.');
        return;
      }
      this.inventory.berries -= 1;
      this.wildlife.feed(target.animal);
      this.hud.toast('Miam ! L’animal a l’air content.');
      this.refreshHud();
      this.persist();
      return;
    }
    if (target.type === 'pond') this.startFishing();
  }

  startFishing() {
    this.fishing = {
      phase: 'wait',
      biteAt: performance.now() + 1400 + Math.random() * 1800,
      biteUntil: 0,
    };
    this.hud.setFish('Chut... ça va mordre.');
  }

  tryCatchFish() {
    if (!this.fishing) return;
    if (this.fishing.phase === 'bite') {
      this.inventory.fish += 1;
      this.hud.toast('Tu as attrapé un poisson !');
      this.refreshHud();
      this.persist();
    } else {
      this.hud.toast('Trop tôt... le poisson est parti.');
    }
    this.fishing = null;
    this.hud.setFish('');
  }

  updateFishing(now) {
    if (!this.fishing) return;
    if (this.fishing.phase === 'wait' && now >= this.fishing.biteAt) {
      this.fishing.phase = 'bite';
      this.fishing.biteUntil = now + 900;
      this.hud.setFish('Ça mord ! Appuie sur E');
    } else if (this.fishing.phase === 'bite' && now >= this.fishing.biteUntil) {
      this.fishing = null;
      this.hud.setFish('');
      this.hud.toast('Le poisson s’est échappé.');
    }
  }

  lookPose(dist = 2.6) {
    const yaw = this.follow.state.yaw;
    const reach = this.world.insideCabin(this.player.state.x, this.player.state.z, this.player.state.y) ? Math.min(dist, 1.35) : dist;
    return {
      x: this.player.state.x - Math.sin(yaw) * reach,
      z: this.player.state.z - Math.cos(yaw) * reach,
    };
  }

  canPlaceAt(type, x, z) {
    const radius = PLACEABLES[type].radius;
    if (type === 'dock') {
      return this.world.pondDistance(x, z) < 8.4 || this.world.canPlace(x, z, radius);
    }
    return this.world.canPlace(x, z, radius);
  }

  canPlacePose(type, x, z, cabin) {
    if (!this.canPlaceAt(type, x, z)) return false;
    if (!cabin) return true;
    if (type === 'cabin') return false;
    const home = this.world.cabinAt(x, z);
    return Boolean(home && home.placedId === cabin.placedId);
  }

  placementPose() {
    const type = this.selectedPlaceable;
    const aimed = this.lookPose(type === 'dock' ? 2.8 : 2.5);
    const cabin = this.world.cabinAt(this.player.state.x, this.player.state.z, this.player.state.y);
    if (!type || this.canPlacePose(type, aimed.x, aimed.z, cabin)) return { ...aimed, ok: Boolean(type) };
    for (let ring = 1; ring <= 5; ring += 1) {
      const radius = ring * 0.28;
      for (let step = 0; step < 10; step += 1) {
        const angle = (step / 10) * Math.PI * 2;
        const x = aimed.x + Math.cos(angle) * radius;
        const z = aimed.z + Math.sin(angle) * radius;
        if (this.canPlacePose(type, x, z, cabin)) return { x, z, ok: true };
      }
    }
    return { ...aimed, ok: false };
  }

  tryPlace() {
    const type = this.selectedPlaceable;
    const pose = this.placementPose();
    if (!pose.ok) {
      this.hud.toast('On ne peut pas poser ça ici. Bouge un peu et réessaie.');
      return;
    }
    const item = {
      id: `${type}-${Date.now()}`,
      type,
      x: pose.x,
      z: pose.z,
      rot: this.ghostRot,
      radius: PLACEABLES[type].radius,
    };
    if (type === 'seeds') {
      item.grown = false;
      item.growAt = Date.now() + SEED_GROW_MS;
    }
    this.inventory.placeables[type] -= 1;
    this.addPlaced(item);
    this.world.hideResourcesNear(this.placed);
    if (this.inventory.placeables[type] <= 0) this.cancelPlacement();
    else this.refreshHud();
    this.hud.toast(type === 'seeds' ? 'Graines plantées. Elles vont pousser.' : `${PLACEABLES[type].name} posé.`);
    this.persist();
  }

  updateGhost() {
    if (!this.ghost || !this.selectedPlaceable) return;
    const pose = this.placementPose();
    this.ghost.position.set(pose.x, this.world.placeY(this.selectedPlaceable, pose.x, pose.z), pose.z);
    this.ghost.rotation.y = this.ghostRot;
    this.ghost.userData.setValid?.(pose.ok);
  }

  advanceDay(dt) {
    const before = cycleInfo(this.dayTime);
    this.dayTime = wrapDayTime(this.dayTime + dt * 1000);
    const after = cycleInfo(this.dayTime);
    this.world.setDayNight(after);
    this.hud.setDayLabel(after.label);
    if (before.label !== after.label) {
      if (after.phase === 'night') this.hud.toast('La nuit tombe. Un lit permet de la passer.');
      if (after.phase === 'day') this.hud.toast('Le jour se lève.');
    }
  }

  sleepInBed() {
    const info = cycleInfo(this.dayTime);
    if (!info.canSleep) {
      this.hud.toast('Il fait encore jour. Reviens dormir le soir.');
      return;
    }
    this.player.state.sitting = true;
    this.dayTime = 0;
    const morning = cycleInfo(this.dayTime);
    this.world.setDayNight(morning);
    this.hud.setDayLabel(morning.label);
    this.hud.toast('Tu as bien dormi. C’est le matin.');
    this.persist();
  }

  persist() {
    if (!this.running || !this.save) return;
    this.save.nickname = this.network.nickname;
    this.save.avatar = this.avatar;
    this.save.player = {
      x: this.player.state.x,
      z: this.player.state.z,
      yaw: this.player.state.yaw,
    };
    this.save.inventory = this.inventory;
    this.save.hotbar = this.hotbar;
    this.save.dayTime = this.dayTime;
    this.save.placed = this.placed.map(({ id, type, x, z, rot, radius, grown, growAt, storage, lit, bait, pickedAt }) => ({
      id,
      type,
      x,
      z,
      rot,
      radius,
      grown,
      growAt,
      storage,
      lit,
      bait,
      pickedAt,
    }));
    this.save.harvested = Object.fromEntries(
      this.world.resources.filter((resource) => resource.respawnAt).map((resource) => [resource.id, resource.respawnAt]),
    );
    writeSave(this.save);
    this.lastSave = performance.now();
  }

  frame() {
    const dt = Math.min(0.05, this.clock.getDelta());
    const time = this.clock.elapsedTime;
    this.world.update(time);
    this.wildlife.update(dt, time, this.placed.filter((item) => item.type === 'feeder' && item.bait > 0));
    if (this.running) {
      this.growSeeds();
      this.advanceDay(dt);
    } else {
      this.world.setDayNight(cycleInfo(this.dayTime));
    }

    if (this.running) {
      if (this.input.pressed('KeyC')) this.toggleCraft();
      if (this.input.pressed('Escape')) {
        if (this.craftOpen) this.toggleCraft(false);
        else if (this.helpOpen) this.toggleHelp(false);
        else if (this.chestOpen) this.closeChest();
        else if (this.selectedPlaceable) this.cancelPlacement();
        else if (this.fishing) {
          this.fishing = null;
          this.hud.setFish('');
        }
      }
      const menuOpen = this.craftOpen || this.helpOpen || this.chestOpen;
      if (!menuOpen) {
        this.player.update(dt, this.input, this.follow.state.yaw);
        const mouse = this.input.consumeMouse();
        const insideCabin = this.world.insideCabin(this.player.state.x, this.player.state.z, this.player.state.y);
        this.follow.update(this.player, mouse, {
          dt,
          zoomIn: this.input.down('KeyI'),
          zoomOut: this.input.down('KeyO'),
          maxDistance: insideCabin ? 2.4 : undefined,
          groundY: this.world.heightAt(this.player.state.x, this.player.state.z),
          contain: (camera, state) => this.containCamera(camera, state),
        });
        this.cabinView();
        this.hideBlockingTrees();
        this.wildlife.blockPlayer(this.player.state);
        this.player.mesh.position.x = this.player.state.x;
        this.player.mesh.position.z = this.player.state.z;
        HOTBAR_KEYS.forEach((code, index) => {
          if (this.input.pressed(code)) this.selectHotbarSlot(index);
        });
        if (this.input.pressed('KeyR') && this.selectedPlaceable) this.ghostRot += Math.PI / 4;
        if (this.input.pressed('KeyE') || (this.selectedPlaceable && this.input.consumeClick())) this.interact();
      } else {
        const insideCabin = this.world.insideCabin(this.player.state.x, this.player.state.z, this.player.state.y);
        this.follow.update(this.player, { x: 0, y: 0 }, {
          dt,
          maxDistance: insideCabin ? 2.4 : undefined,
          groundY: this.world.heightAt(this.player.state.x, this.player.state.z),
          contain: (camera, state) => this.containCamera(camera, state),
        });
        this.cabinView();
        this.hideBlockingTrees();
      }

      this.updateGhost();
      this.updateFishing(performance.now());

      const target = this.currentTarget();
      if (this.selectedPlaceable) {
        this.hud.setPrompt(
          this.placementPose().ok
            ? `Poser ${PLACEABLES[this.selectedPlaceable].name} · E ou clic · R tourner`
            : `Trop près d’un objet · bouge un peu`,
        );
        this.highlight.visible = false;
      } else if (this.fishing) {
        this.hud.setPrompt('Pêche en cours');
        this.highlight.visible = false;
      } else if (target?.type === 'object') {
        const label = target.item.type === 'campfire' && this.inventory.fish > 0
          ? 'Faire griller un poisson'
          : target.item.type === 'bed'
            ? (cycleInfo(this.dayTime).canSleep ? 'Dormir' : 'Il fait encore jour')
            : (target.item.type === 'flowers' || (target.item.type === 'seeds' && target.item.grown))
              ? (this.flowerBedReady(target.item) ? 'Cueillir des fleurs' : 'Les fleurs repoussent')
              : target.item.type === 'seeds' && target.item.grown
                ? OBJECT_PROMPTS.flowers
                : OBJECT_PROMPTS[target.item.type];
        this.hud.setPrompt(`E · ${label}`);
        this.highlight.position.set(target.item.x, this.world.heightAt(target.item.x, target.item.z) + 0.05, target.item.z);
        this.highlight.visible = true;
      } else if (target?.type === 'resource') {
        this.hud.setPrompt(`E · ${RESOURCE_LABELS[target.resource.kind]}`);
        this.highlight.position.set(target.resource.x, this.world.heightAt(target.resource.x, target.resource.z) + 0.05, target.resource.z);
        this.highlight.visible = true;
      } else if (target?.type === 'animal') {
        this.hud.setPrompt('E · Donner des baies');
        this.highlight.position.set(target.animal.x, this.world.heightAt(target.animal.x, target.animal.z) + 0.05, target.animal.z);
        this.highlight.visible = true;
      } else if (target?.type === 'pond') {
        this.hud.setPrompt('E · Pêcher');
        this.highlight.visible = false;
      } else if (this.world.cabinDoorNear(this.player.state.x, this.player.state.z)) {
        this.hud.setPrompt('Entre par la porte');
        this.highlight.visible = false;
      } else {
        this.hud.setPrompt('');
        this.highlight.visible = false;
      }

      if (performance.now() - this.lastSave > 4000) this.persist();
      this.hud.setReticle(this.input.canLook());
    } else {
      this.follow.update(this.player, { x: 0, y: 0 });
      this.hud.setReticle(false);
    }

    this.input.endFrame();
    this.renderer.render(this.scene, this.camera);
    if (!this.running && this.previewRenderer && this.previewAvatar) {
      this.previewAvatar.rotation.y = Math.sin(time * 0.7) * 0.28;
      this.previewRenderer.render(this.previewScene, this.previewCamera);
    }
  }
}
