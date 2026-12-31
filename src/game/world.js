import * as THREE from 'three';
import { PLACEABLES, POND, RESPAWN_MS, SPAWN, WORLD_SEED, WORLD_SIZE } from './config.js';
import { mulberry32, randRange } from './rng.js';
import {
  createBush,
  createFireflies,
  createGround,
  createMoon,
  createRock,
  createSky,
  createStump,
  createTree,
  createWater,
  terrainHeight,
} from './meshes.js';

function farFrom(x, z, points, minDist) {
  return points.every((point) => Math.hypot(point.x - x, point.z - z) >= minDist);
}

function inPond(x, z, pad = 1.4) {
  return Math.hypot(x - POND.x, z - POND.z) < POND.radius + pad;
}

export function createWorld(scene) {
  const rng = mulberry32(WORLD_SEED);
  const root = new THREE.Group();
  scene.add(root);

  scene.background = new THREE.Color(0x7f96b0);
  scene.fog = new THREE.Fog(0x8ea3b4, 28, 78);

  root.add(createSky(), createMoon(), createGround(), createWater());

  const hemi = new THREE.HemisphereLight(0xc5d6ea, 0x3d5a38, 0.95);
  const moon = new THREE.DirectionalLight(0xdde7ff, 1.05);
  moon.position.set(-18, 24, -12);
  moon.castShadow = true;
  moon.shadow.mapSize.set(2048, 2048);
  moon.shadow.camera.near = 2;
  moon.shadow.camera.far = 90;
  moon.shadow.camera.left = -42;
  moon.shadow.camera.right = 42;
  moon.shadow.camera.top = 42;
  moon.shadow.camera.bottom = -42;
  const warm = new THREE.DirectionalLight(0xffc98a, 0.28);
  warm.position.set(12, 10, 16);
  scene.add(hemi, moon, warm);

  const fireflies = createFireflies();
  root.add(fireflies);

  const occupied = [{ x: SPAWN.x, z: SPAWN.z }];
  const colliders = [];
  const resources = [];

  const starters = [
    ['wood', -4.4, 6.6],
    ['wood', 4.8, 6.1],
    ['wood', -6.4, -0.8],
    ['wood', 6.6, 0.6],
    ['stone', 3.1, 7.6],
    ['stone', -3.2, -3.8],
    ['fiber', -5.6, 3.1],
    ['fiber', 5.4, 3.4],
    ['berries', 2.4, -4.6],
    ['berries', -2.6, 8.1],
  ];

  const addResource = (kind, x, z, mesh, radius) => {
    mesh.position.set(x, terrainHeight(x, z), z);
    root.add(mesh);
    const resource = {
      id: `${kind}-${x.toFixed(2)}-${z.toFixed(2)}`,
      kind,
      x,
      z,
      mesh,
      stump: null,
      radius,
      available: true,
      respawnAt: 0,
    };
    if (kind === 'wood') {
      const stump = createStump();
      stump.position.copy(mesh.position);
      stump.visible = false;
      root.add(stump);
      resource.stump = stump;
    }
    resources.push(resource);
    occupied.push({ x, z });
    colliders.push({ x, z, r: radius, resourceId: resource.id, height: 1, jumpable: false });
    refreshCollider(resource);
  };

  function refreshCollider(resource) {
    const collider = colliders.find((item) => item.resourceId === resource.id);
    if (!collider) return;
    if (resource.kind === 'wood') {
      collider.height = resource.available ? 2.4 : 0.4;
      collider.jumpable = !resource.available;
      return;
    }
    collider.height = resource.kind === 'stone' ? 0.52 : 0.68;
    collider.jumpable = true;
  }

  for (const [kind, x, z] of starters) {
    if (kind === 'wood') addResource('wood', x, z, createTree(1.02), 0.55);
    if (kind === 'stone') addResource('stone', x, z, createRock(1), 0.46);
    if (kind === 'fiber') addResource('fiber', x, z, createBush(false), 0.58);
    if (kind === 'berries') addResource('berries', x, z, createBush(true), 0.58);
  }

  for (let i = 0; i < 14; i += 1) {
    let x = 0;
    let z = 0;
    for (let tries = 0; tries < 30; tries += 1) {
      x = randRange(rng, -WORLD_SIZE / 2 + 4, WORLD_SIZE / 2 - 4);
      z = randRange(rng, -WORLD_SIZE / 2 + 4, WORLD_SIZE / 2 - 4);
      if (!inPond(x, z) && farFrom(x, z, occupied, 3.1) && Math.hypot(x, z - SPAWN.z) > 5) break;
    }
    addResource('wood', x, z, createTree(0.95 + rng() * 0.25), 0.55);
  }

  for (let i = 0; i < 28; i += 1) {
    const x = randRange(rng, -WORLD_SIZE / 2 + 3, WORLD_SIZE / 2 - 3);
    const z = randRange(rng, -WORLD_SIZE / 2 + 3, WORLD_SIZE / 2 - 3);
    if (inPond(x, z) || !farFrom(x, z, occupied, 2.2) || Math.hypot(x, z - SPAWN.z) < 4.5) continue;
    const scale = 1.05 + rng() * 0.45;
    addResource('wood', x, z, createTree(scale), 0.28 + scale * 0.22);
  }

  for (let i = 0; i < 14; i += 1) {
    const x = randRange(rng, -30, 30);
    const z = randRange(rng, -30, 30);
    if (inPond(x, z) || !farFrom(x, z, occupied, 2)) continue;
    const rockScale = 0.85 + rng() * 0.4;
    addResource('stone', x, z, createRock(rockScale), 0.42 * rockScale);
  }

  for (let i = 0; i < 14; i += 1) {
    const x = randRange(rng, -30, 30);
    const z = randRange(rng, -30, 30);
    if (inPond(x, z) || !farFrom(x, z, occupied, 2)) continue;
    addResource('fiber', x, z, createBush(false), 0.58);
  }

  for (let i = 0; i < 12; i += 1) {
    const x = randRange(rng, -28, 28);
    const z = randRange(rng, -28, 28);
    if (inPond(x, z) || !farFrom(x, z, occupied, 2.1)) continue;
    addResource('berries', x, z, createBush(true), 0.58);
  }

  const placedGroup = new THREE.Group();
  root.add(placedGroup);

  function setHarvested(resource, harvested) {
    resource.available = !harvested;
    resource.mesh.visible = !harvested;
    if (resource.stump) resource.stump.visible = harvested;
    refreshCollider(resource);
  }

  function applyHarvested(harvestedMap) {
    const now = Date.now();
    for (const resource of resources) {
      const until = harvestedMap[resource.id];
      if (until && until > now) {
        resource.respawnAt = until;
        setHarvested(resource, true);
      } else {
        resource.respawnAt = 0;
        setHarvested(resource, false);
      }
    }
  }

  function harvest(resource) {
    resource.respawnAt = Date.now() + RESPAWN_MS;
    setHarvested(resource, true);
    return resource.respawnAt;
  }

  function update(time) {
    const now = Date.now();
    for (const resource of resources) {
      if (!resource.available && resource.respawnAt && now >= resource.respawnAt) {
        resource.respawnAt = 0;
        setHarvested(resource, false);
      }
    }
    const positions = fireflies.geometry.attributes.position;
    const base = fireflies.userData.base;
    for (let i = 0; i < positions.count; i += 1) {
      positions.setY(i, base[i * 3 + 1] + Math.sin(time * 1.4 + i) * 0.25);
      positions.setX(i, base[i * 3] + Math.sin(time * 0.4 + i * 0.7) * 0.4);
    }
    positions.needsUpdate = true;
    placedGroup.traverse((child) => {
      if (child.name === 'flame') {
        child.scale.y = 1 + Math.sin(time * 10) * 0.12;
      }
    });
  }

  function isColliderActive(collider) {
    if (!collider.resourceId) return true;
    const resource = resources.find((item) => item.id === collider.resourceId);
    if (!resource) return false;
    if (!resource.available && resource.kind !== 'wood') return false;
    return true;
  }

  function polygonRadius(radius, sides, angle) {
    if (!sides || sides < 3) return radius;
    const slice = (Math.PI * 2) / sides;
    const half = slice / 2;
    let wrapped = angle % slice;
    if (wrapped < 0) wrapped += slice;
    const inradius = radius * Math.cos(half);
    return inradius / Math.cos(wrapped - half);
  }

  function coneFaceRadius(collider, dx, dz) {
    if (Math.hypot(dx, dz) < 0.0001) return collider.r || 0;
    return polygonRadius(collider.r, collider.sides, Math.atan2(dx, dz) - (collider.yaw || 0));
  }

  function coneHeight(collider, dist, face) {
    if (face <= 0.0001 || dist >= face) return collider.baseHeight || 0;
    const base = collider.baseHeight || 0;
    return base + ((collider.height || 0) - base) * (1 - dist / face);
  }

  function surfaceHeight(collider, dist, playerRadius = 0.38, dx = dist, dz = 0) {
    if (collider.shape === 'cone') {
      const face = coneFaceRadius(collider, dx, dz);
      if (dist >= face + playerRadius) return 0;
      return coneHeight(collider, Math.min(dist, face), face);
    }
    if (dist >= collider.r + playerRadius) return 0;
    return collider.height || 0;
  }

  function resolveCollision(position, radius = 0.38, feetY = 0) {
    const limit = WORLD_SIZE / 2 - 1.4;
    position.x = Math.max(-limit, Math.min(limit, position.x));
    position.z = Math.max(-limit, Math.min(limit, position.z));

    const pondDist = Math.hypot(position.x - POND.x, position.z - POND.z);
    const pondMin = POND.radius + radius - 0.15;
    if (pondDist < pondMin && pondDist > 0.0001) {
      const nx = (position.x - POND.x) / pondDist;
      const nz = (position.z - POND.z) / pondDist;
      position.x = POND.x + nx * pondMin;
      position.z = POND.z + nz * pondMin;
    }

    for (const collider of colliders) {
      if (!isColliderActive(collider)) continue;
      const dx = position.x - collider.x;
      const dz = position.z - collider.z;
      const dist = Math.hypot(dx, dz);
      const face = collider.shape === 'cone' ? coneFaceRadius(collider, dx, dz) : collider.r;
      const min = face + radius;
      if (dist >= min || dist <= 0.0001) continue;
      let surface;
      if (collider.shape === 'cone') {
        if (dist < face) {
          surface = coneHeight(collider, dist, face);
          if (feetY + 0.12 >= surface) continue;
        } else {
          const inner = Math.max(0, dist - radius);
          surface = inner < face ? coneHeight(collider, inner, face) : (collider.baseHeight || 0);
          if (surface <= feetY + 0.1) continue;
        }
      } else {
        surface = surfaceHeight(collider, dist, radius, dx, dz);
        if (surface <= feetY + 0.1) continue;
      }
      position.x = collider.x + (dx / dist) * min;
      position.z = collider.z + (dz / dist) * min;
    }
  }

  function supportHeight(x, z, radius = 0.38, feetY = 0, reachUp = 0.22) {
    let height = 0;
    for (const collider of colliders) {
      if (!isColliderActive(collider)) continue;
      const dx = x - collider.x;
      const dz = z - collider.z;
      const dist = Math.hypot(dx, dz);
      const face = collider.shape === 'cone' ? coneFaceRadius(collider, dx, dz) : collider.r;
      if (collider.shape === 'cone' && dist >= face) continue;
      const top = collider.shape === 'cone'
        ? coneHeight(collider, dist, face)
        : surfaceHeight(collider, dist, radius * 0.72, dx, dz);
      if (top <= 0 || top > feetY + reachUp) continue;
      const base = collider.baseHeight || 0;
      if (collider.shape === 'cone' && feetY <= base + 0.05 && top > feetY + 0.08) continue;
      height = Math.max(height, top);
    }
    return height;
  }

  function canPlace(x, z, radius) {
    if (Math.hypot(x, z) > WORLD_SIZE / 2 - 2) return false;
    if (inPond(x, z, 0.4) && Math.hypot(x - POND.x, z - POND.z) > POND.radius - 0.2) {
      // dock can sit on the shore; other objects cannot sit in water
    }
    if (Math.hypot(x - POND.x, z - POND.z) < POND.radius - 0.4) return false;
    const probe = { x, z };
    resolveCollision(probe, radius);
    return Math.hypot(probe.x - x, probe.z - z) < 0.08;
  }

  function addPlacedCollider(placed) {
    const info = PLACEABLES[placed.type] || {};
    colliders.push({
      x: placed.x,
      z: placed.z,
      r: info.radius ?? placed.radius,
      placedId: placed.id,
      height: info.height ?? 1.2,
      baseHeight: info.baseHeight || 0,
      shape: info.shape || 'flat',
      sides: info.sides || 0,
      yaw: (placed.rot || 0) + (info.yawOffset || 0),
      jumpable: Boolean(info.jumpable),
    });
  }

  function removePlacedColliders() {
    for (let i = colliders.length - 1; i >= 0; i -= 1) {
      if (colliders[i].placedId) colliders.splice(i, 1);
    }
  }

  return {
    root,
    resources,
    colliders,
    placedGroup,
    fireflies,
    heightAt: terrainHeight,
    applyHarvested,
    harvest,
    update,
    resolveCollision,
    supportHeight,
    canPlace,
    addPlacedCollider,
    removePlacedColliders,
    pondDistance(x, z) {
      return Math.hypot(x - POND.x, z - POND.z);
    },
  };
}
