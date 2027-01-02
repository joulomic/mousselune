import * as THREE from 'three';
import { CABIN, CLEARING_RADIUS, DOCK_DECK, FOREST_CORE, PLACEABLES, POND, RESPAWN_MS, SPAWN, WATER_Y, WORLD_SEED, WORLD_SIZE } from './config.js';
import { mulberry32, randRange } from './rng.js';
import {
  createBush,
  createClouds,
  createFireflies,
  createGrassTuft,
  createGround,
  createMoon,
  createSun,
  createGiantTree,
  createRock,
  createSky,
  createStump,
  createTree,
  createWater,
  createWildflower,
  terrainHeight,
} from './meshes.js';

function farFrom(x, z, points, minDist) {
  return points.every((point) => Math.hypot(point.x - x, point.z - z) >= minDist);
}

function inPond(x, z, pad = 1.4) {
  return Math.hypot(x - POND.x, z - POND.z) < POND.radius + pad;
}

function inClearing(x, z, pad = 0) {
  return Math.hypot(x - SPAWN.x, z - SPAWN.z) < CLEARING_RADIUS + pad;
}

export function createWorld(scene) {
  const rng = mulberry32(WORLD_SEED);
  const root = new THREE.Group();
  scene.add(root);

  scene.background = new THREE.Color(0x9ec4de);
  scene.fog = new THREE.Fog(0xb7d0dc, 38, 118);

  const sky = createSky();
  const moonMesh = createMoon();
  const sunMesh = createSun();
  const clouds = createClouds();
  const water = createWater();
  root.add(sky, clouds, moonMesh, sunMesh, createGround(), water);

  const hemi = new THREE.HemisphereLight(0xe7f1fa, 0x5d7a48, 1.18);
  const sunLight = new THREE.DirectionalLight(0xfff1c8, 1.15);
  sunLight.position.set(22, 28, 14);
  sunLight.castShadow = true;
  sunLight.shadow.mapSize.set(2048, 2048);
  sunLight.shadow.camera.near = 2;
  sunLight.shadow.camera.far = 120;
  sunLight.shadow.camera.left = -56;
  sunLight.shadow.camera.right = 56;
  sunLight.shadow.camera.top = 56;
  sunLight.shadow.camera.bottom = -56;
  const moonLight = new THREE.DirectionalLight(0xdde7ff, 0.18);
  moonLight.position.set(-18, 24, -12);
  const warm = new THREE.DirectionalLight(0xffc98a, 0.22);
  warm.position.set(12, 10, 16);
  scene.add(hemi, sunLight, moonLight, warm);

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
    resource.harvestable = kind !== 'ancient';
    resource.sheltered = false;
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
    if (resource.kind === 'ancient') {
      collider.height = 4.4;
      collider.jumpable = false;
      return;
    }
    if (resource.kind === 'wood') {
      collider.height = resource.available ? 2.4 : 0.4;
      collider.jumpable = !resource.available;
      return;
    }
    if (resource.kind === 'flower') {
      collider.height = 0.32;
      collider.jumpable = true;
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
      x = randRange(rng, -FOREST_CORE / 2 + 4, FOREST_CORE / 2 - 4);
      z = randRange(rng, -FOREST_CORE / 2 + 4, FOREST_CORE / 2 - 4);
      if (!inPond(x, z) && farFrom(x, z, occupied, 3.1) && Math.hypot(x, z - SPAWN.z) > 5) break;
    }
    addResource('wood', x, z, createTree(0.95 + rng() * 0.25), 0.55);
  }

  for (let i = 0; i < 28; i += 1) {
    const x = randRange(rng, -FOREST_CORE / 2 + 3, FOREST_CORE / 2 - 3);
    const z = randRange(rng, -FOREST_CORE / 2 + 3, FOREST_CORE / 2 - 3);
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

  const placeOuter = (count, gap, spawn) => {
    const edge = FOREST_CORE / 2 - 1;
    for (let i = 0; i < count; i += 1) {
      let placed = false;
      for (let tries = 0; tries < 40; tries += 1) {
        const x = randRange(rng, -WORLD_SIZE / 2 + 4, WORLD_SIZE / 2 - 4);
        const z = randRange(rng, -WORLD_SIZE / 2 + 4, WORLD_SIZE / 2 - 4);
        if (Math.max(Math.abs(x), Math.abs(z)) < edge) continue;
        if (inPond(x, z) || !farFrom(x, z, occupied, gap)) continue;
        spawn(x, z);
        placed = true;
        break;
      }
      if (!placed) continue;
    }
  };

  placeOuter(40, 2.15, (x, z) => {
    const scale = 0.95 + rng() * 0.4;
    addResource('wood', x, z, createTree(scale), 0.28 + scale * 0.22);
  });
  placeOuter(10, 2.1, (x, z) => {
    const rockScale = 0.85 + rng() * 0.4;
    addResource('stone', x, z, createRock(rockScale), 0.42 * rockScale);
  });
  placeOuter(10, 2.1, (x, z) => addResource('fiber', x, z, createBush(false), 0.58));
  placeOuter(8, 2.2, (x, z) => addResource('berries', x, z, createBush(true), 0.58));

  const placeForest = (count, gap, spawn, extraCheck) => {
    for (let i = 0; i < count; i += 1) {
      for (let tries = 0; tries < 50; tries += 1) {
        const x = randRange(rng, -WORLD_SIZE / 2 + 4, WORLD_SIZE / 2 - 4);
        const z = randRange(rng, -WORLD_SIZE / 2 + 4, WORLD_SIZE / 2 - 4);
        if (inPond(x, z) || inClearing(x, z) || !farFrom(x, z, occupied, gap)) continue;
        if (extraCheck && !extraCheck(x, z)) continue;
        spawn(x, z);
        break;
      }
    }
  };

  placeForest(10, 5.4, (x, z) => {
    const scale = 0.92 + rng() * 0.18;
    addResource('ancient', x, z, createGiantTree(scale), 0.78 * scale);
  });
  placeForest(62, 1.85, (x, z) => {
    const scale = 0.92 + rng() * 0.42;
    addResource('wood', x, z, createTree(scale), 0.28 + scale * 0.22);
  });

  const decorRng = mulberry32(WORLD_SEED + 91);
  const flowerColors = [0xf2d36b, 0xf0a0b4, 0xf7f1e4, 0xd7a0ef];
  for (let i = 0; i < 220; i += 1) {
    const x = randRange(decorRng, -WORLD_SIZE / 2 + 3, WORLD_SIZE / 2 - 3);
    const z = randRange(decorRng, -WORLD_SIZE / 2 + 3, WORLD_SIZE / 2 - 3);
    if (inPond(x, z, 0.6)) continue;
    const tuft = createGrassTuft(0.8 + decorRng() * 0.5);
    tuft.position.set(x, terrainHeight(x, z), z);
    tuft.rotation.y = decorRng() * Math.PI;
    root.add(tuft);
  }
  for (let i = 0; i < 95; i += 1) {
    const x = randRange(decorRng, -WORLD_SIZE / 2 + 4, WORLD_SIZE / 2 - 4);
    const z = randRange(decorRng, -WORLD_SIZE / 2 + 4, WORLD_SIZE / 2 - 4);
    if (inPond(x, z, 0.8) || Math.hypot(x - SPAWN.x, z - SPAWN.z) < 2.2) continue;
    const flower = createWildflower(flowerColors[Math.floor(decorRng() * flowerColors.length)]);
    flower.rotation.y = decorRng() * Math.PI;
    addResource('flower', x, z, flower, 0.2);
  }

  const placedGroup = new THREE.Group();
  root.add(placedGroup);

  function setHarvested(resource, harvested) {
    resource.available = !harvested;
    if (resource.sheltered) {
      resource.mesh.visible = false;
      if (resource.stump) resource.stump.visible = false;
      refreshCollider(resource);
      return;
    }
    resource.mesh.visible = !harvested;
    if (resource.stump) resource.stump.visible = harvested;
    refreshCollider(resource);
  }

  function applyHarvested(harvestedMap) {
    const now = Date.now();
    for (const resource of resources) {
      if (!resource.harvestable) {
        resource.respawnAt = 0;
        setHarvested(resource, false);
        continue;
      }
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
    if (!resource.harvestable || resource.sheltered) return 0;
    resource.respawnAt = Date.now() + RESPAWN_MS;
    setHarvested(resource, true);
    return resource.respawnAt;
  }

  function hideResourcesNear(items) {
    for (const resource of resources) {
      resource.sheltered = items.some((item) => {
        const gap = (item.radius || 0.7) + resource.radius + 0.35;
        return Math.hypot(item.x - resource.x, item.z - resource.z) < gap;
      });
      setHarvested(resource, !resource.available);
    }
  }

  function mixColor(a, b, t) {
    return new THREE.Color(a).lerp(new THREE.Color(b), t);
  }

  function setDayNight(info) {
    const night = info?.night ?? 0;
    const dusk = info?.phase === 'dusk' || info?.phase === 'dawn' ? 1 - Math.abs((info.sun ?? 1) - 0.5) * 2 : 0;
    const skyDay = 0x9ec4de;
    const skyDusk = 0xd0896a;
    const skyNight = 0x1b2740;
    const fogDay = 0xb7d0dc;
    const fogDusk = 0xc49278;
    const fogNight = 0x243044;
    const tintDay = 0xffffff;
    const tintDusk = 0xffc4a4;
    const tintNight = 0x6d82b0;
    let skyColor = mixColor(skyDay, skyNight, night);
    let fogColor = mixColor(fogDay, fogNight, night);
    let skyTint = mixColor(tintDay, tintNight, night);
    if (dusk > 0.05) {
      skyColor = skyColor.lerp(new THREE.Color(skyDusk), dusk * 0.85);
      fogColor = fogColor.lerp(new THREE.Color(fogDusk), dusk * 0.8);
      skyTint = skyTint.lerp(new THREE.Color(tintDusk), dusk * 0.8);
    }
    sky.material.color.copy(skyTint);
    scene.background.copy(skyColor);
    scene.fog.color.copy(fogColor);
    scene.fog.near = 38 - night * 6;
    scene.fog.far = 118 - night * 18;
    clouds.visible = night < 0.85;

    hemi.intensity = 1.18 - night * 0.64;
    hemi.color.copy(mixColor(0xe7f1fa, 0x8ea0c4, night));
    sunLight.intensity = 0.12 + (info?.sun ?? 1) * 1.12;
    moonLight.intensity = 0.12 + night * 0.95;
    warm.intensity = 0.2 + dusk * 0.24;

    const sunAngle = ((info?.sun ?? 1) * 0.7 + 0.15) * Math.PI;
    sunLight.position.set(Math.cos(sunAngle) * 28, 10 + (info?.sun ?? 1) * 20, 16);
    sunMesh.position.set(Math.cos(sunAngle) * 42, 8 + (info?.sun ?? 1) * 26, 22);
    sunMesh.visible = (info?.sun ?? 1) > 0.04;
    moonMesh.visible = night > 0.08;
    moonMesh.position.set(-28, 18 + night * 10, -36);
    fireflies.material.opacity = 0.12 + night * 0.82;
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
    clouds.rotation.y = time * 0.008;
    water.position.y = WATER_Y + Math.sin(time * 1.1) * 0.015;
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
    if (resource.sheltered) return false;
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

  function cabinLocal(collider, x, z) {
    const dx = x - collider.x;
    const dz = z - collider.z;
    const c = Math.cos(collider.yaw || 0);
    const s = Math.sin(collider.yaw || 0);
    return {
      dx,
      dz,
      lx: dx * c - dz * s,
      lz: dx * s + dz * c,
      dist: Math.hypot(dx, dz),
    };
  }

  function cabinWorld(collider, lx, lz) {
    const c = Math.cos(collider.yaw || 0);
    const s = Math.sin(collider.yaw || 0);
    return {
      x: collider.x + lx * c + lz * s,
      z: collider.z - lx * s + lz * c,
    };
  }

  function cabinColliderAt(x, z, y = 0) {
    return colliders.find((collider) => collider.shape === 'cabin' && insideCabin(collider, x, z, y)) || null;
  }

  function cabinBlocksCamera(collider, x, y, z, pad = 0.1) {
    const dist = Math.hypot(x - collider.x, z - collider.z);
    const wallTop = (collider.wallHeight || CABIN.wallHeight) + 0.04;
    const outer = (collider.outerR || CABIN.apothem + CABIN.thickness / 2) + pad;
    if (dist < outer && y < wallTop && y > -0.15) return true;
    const roofR = (collider.r || CABIN.roofRadius) + pad;
    if (dist >= roofR || y < (collider.baseHeight || CABIN.roofBase) - 0.18) return false;
    const roof = coneHeight(collider, dist, collider.r || CABIN.roofRadius);
    return y < roof + 0.05;
  }

  function coneBlocksCamera(collider, x, y, z, pad = 0.08) {
    const dx = x - collider.x;
    const dz = z - collider.z;
    const dist = Math.hypot(dx, dz);
    const face = coneFaceRadius(collider, dx, dz) + pad;
    if (dist >= face || y < 0.04) return false;
    return y < coneHeight(collider, Math.min(dist, face), face) + 0.04;
  }

  function cameraBlocked(x, y, z) {
    for (const collider of colliders) {
      if (collider.shape === 'cabin' && cabinBlocksCamera(collider, x, y, z)) return true;
      if (collider.shape === 'cone' && coneBlocksCamera(collider, x, y, z)) return true;
    }
    return false;
  }

  function pullCameraClear(camera, targetX, targetY, targetZ) {
    if (!cameraBlocked(camera.position.x, camera.position.y, camera.position.z)) return;
    const startX = camera.position.x;
    const startY = camera.position.y;
    const startZ = camera.position.z;
    for (let i = 1; i <= 24; i += 1) {
      const t = i / 24;
      const x = startX + (targetX - startX) * t;
      const y = startY + (targetY - startY) * t;
      const z = startZ + (targetZ - startZ) * t;
      if (!cameraBlocked(x, y, z)) {
        camera.position.set(x, y, z);
        return;
      }
    }
    camera.position.set(targetX, targetY, targetZ);
  }

  function insideCabin(collider, x, z, y = 0, pad = 0.02) {
    if (!collider || collider.shape !== 'cabin') return false;
    if (y >= (collider.baseHeight || CABIN.roofBase) - 0.28) return false;
    return cabinLocal(collider, x, z).dist <= (collider.innerR || 0) - pad;
  }

  function nearCabinDoor(collider, x, z) {
    if (!collider || collider.shape !== 'cabin') return false;
    const loc = cabinLocal(collider, x, z);
    return Math.abs(loc.lx) <= (collider.doorHalf || 0.55) + 0.45
      && loc.lz >= (collider.innerR || 0) - 0.2
      && loc.lz <= (collider.outerR || 0) + 1.8;
  }

  function resolveCabin(position, radius, collider, feetY, placing) {
    if (feetY >= (collider.wallHeight || CABIN.wallHeight) - 0.08) return;
    const loc = cabinLocal(collider, position.x, position.z);
    const outer = collider.outerR;
    const inner = collider.innerR;
    const doorHalf = collider.doorHalf;
    const inDoor = !placing
      && Math.abs(loc.lx) <= doorHalf + 0.04
      && loc.lz >= inner - radius - 0.08
      && loc.lz <= outer + radius + 0.4;

    if (inDoor) {
      const limit = Math.max(0.08, doorHalf - radius * 0.72);
      if (Math.abs(loc.lx) > limit && loc.lz > inner - 0.25 && loc.lz < outer + 0.25) {
        const world = cabinWorld(collider, Math.sign(loc.lx || 1) * limit, loc.lz);
        position.x = world.x;
        position.z = world.z;
      }
      return;
    }

    if (loc.dist <= 0.0001) return;
    const mid = (outer + inner) / 2;
    if (loc.dist >= mid) {
      const min = outer + radius;
      if (loc.dist < min) {
        position.x = collider.x + (loc.dx / loc.dist) * min;
        position.z = collider.z + (loc.dz / loc.dist) * min;
      }
      return;
    }
    const max = inner - radius;
    if (max > 0.05 && loc.dist > max) {
      position.x = collider.x + (loc.dx / loc.dist) * max;
      position.z = collider.z + (loc.dz / loc.dist) * max;
    }
  }

  function resolveCollision(position, radius = 0.38, feetY = 0, placing = false) {
    const limit = WORLD_SIZE / 2 - 1.4;
    position.x = Math.max(-limit, Math.min(limit, position.x));
    position.z = Math.max(-limit, Math.min(limit, position.z));

    for (const collider of colliders) {
      if (!isColliderActive(collider)) continue;
      if (collider.shape === 'dock') continue;
      if (collider.shape === 'box') {
        resolveBox(position, radius, collider, feetY);
        continue;
      }
      if (collider.shape === 'cabin') {
        resolveCabin(position, radius, collider, feetY, placing);
        continue;
      }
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

  function dockBaseY(x, z) {
    const ground = terrainHeight(x, z);
    if (Math.hypot(x - POND.x, z - POND.z) < POND.radius + 0.35) return Math.max(ground, WATER_Y);
    return ground;
  }

  function placeY(type, x, z) {
    return type === 'dock' ? dockBaseY(x, z) : terrainHeight(x, z);
  }

  function boxLocal(collider, x, z) {
    const dx = x - collider.x;
    const dz = z - collider.z;
    const c = Math.cos(collider.yaw || 0);
    const s = Math.sin(collider.yaw || 0);
    return {
      lx: dx * c - dz * s,
      lz: dx * s + dz * c,
    };
  }

  function boxWorld(collider, lx, lz) {
    const c = Math.cos(collider.yaw || 0);
    const s = Math.sin(collider.yaw || 0);
    return {
      x: collider.x + lx * c + lz * s,
      z: collider.z - lx * s + lz * c,
    };
  }

  function inBox(collider, x, z, pad = 0) {
    const loc = boxLocal(collider, x, z);
    return Math.abs(loc.lx) <= (collider.hw || 0.5) + pad && Math.abs(loc.lz) <= (collider.hd || 0.5) + pad;
  }

  function resolveBox(position, radius, collider, feetY) {
    if ((collider.height || 0) <= feetY + 0.1) return;
    const loc = boxLocal(collider, position.x, position.z);
    const hw = collider.hw || 0.5;
    const hd = collider.hd || 0.5;
    const closestX = Math.max(-hw, Math.min(hw, loc.lx));
    const closestZ = Math.max(-hd, Math.min(hd, loc.lz));
    let dx = loc.lx - closestX;
    let dz = loc.lz - closestZ;
    const dist = Math.hypot(dx, dz);
    if (dist >= radius) return;
    if (dist > 0.0001) {
      const push = radius - dist;
      const world = boxWorld(collider, loc.lx + (dx / dist) * push, loc.lz + (dz / dist) * push);
      position.x = world.x;
      position.z = world.z;
      return;
    }
    const penX = hw - Math.abs(loc.lx);
    const penZ = hd - Math.abs(loc.lz);
    let outX = loc.lx;
    let outZ = loc.lz;
    if (penX < penZ) outX = Math.sign(loc.lx || 1) * (hw + radius);
    else outZ = Math.sign(loc.lz || 1) * (hd + radius);
    const world = boxWorld(collider, outX, outZ);
    position.x = world.x;
    position.z = world.z;
  }

  function inDock(collider, x, z, pad = 0.22) {
    const dx = x - collider.x;
    const dz = z - collider.z;
    const c = Math.cos(collider.yaw || 0);
    const s = Math.sin(collider.yaw || 0);
    const lx = dx * c - dz * s;
    const lz = dx * s + dz * c;
    return Math.abs(lx) <= (collider.hw || 0.58) + pad && Math.abs(lz) <= (collider.hd || 1.25) + pad;
  }

  function onDock(x, z) {
    return colliders.some((collider) => collider.shape === 'dock' && inDock(collider, x, z, 0.18));
  }

  function supportHeight(x, z, radius = 0.38, feetY = 0, reachUp = 0.22) {
    let height = 0;
    for (const collider of colliders) {
      if (!isColliderActive(collider)) continue;
      if (collider.shape === 'dock') {
        if (!inDock(collider, x, z, 0.2)) continue;
        const top = (collider.worldTop || 0) - terrainHeight(x, z);
        if (top > feetY + Math.max(reachUp, 0.9)) continue;
        height = Math.max(height, top);
        continue;
      }
      if (collider.shape === 'box') {
        if (!inBox(collider, x, z, 0.1)) continue;
        const top = collider.height || 0;
        if (top <= 0 || top > feetY + reachUp) continue;
        height = Math.max(height, top);
        continue;
      }
      const dx = x - collider.x;
      const dz = z - collider.z;
      const dist = Math.hypot(dx, dz);
      const roofLike = collider.shape === 'cone' || collider.shape === 'cabin';
      const face = roofLike ? coneFaceRadius(collider, dx, dz) : collider.r;
      if (roofLike && dist >= face) continue;
      const top = roofLike
        ? coneHeight(collider, dist, face)
        : surfaceHeight(collider, dist, radius * 0.72, dx, dz);
      if (top <= 0 || top > feetY + reachUp) continue;
      const base = collider.baseHeight || 0;
      if (roofLike && feetY <= base + 0.05 && top > feetY + 0.08) continue;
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
    resolveCollision(probe, radius, 0, true);
    return Math.hypot(probe.x - x, probe.z - z) < 0.08;
  }

  function addPlacedCollider(placed) {
    const info = PLACEABLES[placed.type] || {};
    if (placed.type === 'dock') {
      colliders.push({
        x: placed.x,
        z: placed.z,
        r: info.radius ?? placed.radius,
        placedId: placed.id,
        height: DOCK_DECK,
        shape: 'dock',
        hw: 0.58,
        hd: 1.25,
        yaw: placed.rot || 0,
        worldTop: dockBaseY(placed.x, placed.z) + DOCK_DECK,
        jumpable: true,
      });
      return;
    }
    if (placed.type === 'bench' || placed.type === 'bed') {
      colliders.push({
        x: placed.x,
        z: placed.z,
        r: info.radius ?? placed.radius,
        placedId: placed.id,
        height: info.height ?? 0.5,
        shape: 'box',
        hw: info.hw ?? 0.66,
        hd: info.hd ?? 0.22,
        yaw: placed.rot || 0,
        jumpable: true,
      });
      return;
    }
    if (placed.type === 'cabin') {
      colliders.push({
        x: placed.x,
        z: placed.z,
        r: CABIN.roofRadius,
        placedId: placed.id,
        height: CABIN.roofHeight,
        baseHeight: CABIN.roofBase,
        shape: 'cabin',
        sides: CABIN.sides,
        yaw: placed.rot || 0,
        outerR: CABIN.apothem + CABIN.thickness / 2,
        innerR: CABIN.apothem - CABIN.thickness / 2,
        doorHalf: CABIN.doorWidth / 2,
        wallHeight: CABIN.wallHeight,
        jumpable: false,
      });
      return;
    }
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

  setDayNight({ sun: 1, night: 0, phase: 'day' });

  return {
    root,
    resources,
    colliders,
    placedGroup,
    fireflies,
    heightAt: terrainHeight,
    placeY,
    onDock,
    applyHarvested,
    harvest,
    hideResourcesNear,
    update,
    setDayNight,
    resolveCollision,
    supportHeight,
    canPlace,
    addPlacedCollider,
    removePlacedColliders,
    cabinAt(x, z, y = 0) {
      return cabinColliderAt(x, z, y);
    },
    insideCabin(x, z, y = 0) {
      return Boolean(cabinColliderAt(x, z, y));
    },
    cabinDoorNear(x, z) {
      return colliders.find((collider) => collider.shape === 'cabin' && nearCabinDoor(collider, x, z)) || null;
    },
    cameraBlocked,
    pullCameraClear,
    pondDistance(x, z) {
      return Math.hypot(x - POND.x, z - POND.z);
    },
  };
}
