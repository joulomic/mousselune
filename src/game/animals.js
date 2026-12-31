import { createBird, createCharacter, createDeer, createFox, createRabbit, createEmojiSprite } from './meshes.js';
import { POND, WORLD_SIZE } from './config.js';
import { mulberry32, randRange } from './rng.js';

const KINDS = [
  { kind: 'rabbit', count: 5, make: createRabbit, speed: 1.6, y: 0 },
  { kind: 'deer', count: 3, make: createDeer, speed: 1.15, y: 0 },
  { kind: 'bird', count: 4, make: createBird, speed: 1.9, y: 0 },
  { kind: 'fox', count: 1, make: createFox, speed: 1.45, y: 0 },
];

function safeSpot(rng, world) {
  for (let i = 0; i < 20; i += 1) {
    const x = randRange(rng, -26, 26);
    const z = randRange(rng, -26, 26);
    if (world.pondDistance(x, z) > POND.radius + 2 && Math.hypot(x, z) > 4) {
      return { x, z };
    }
  }
  return { x: 8, z: 8 };
}

export function createWildlife(scene, world) {
  const rng = mulberry32(77);
  const animals = [];

  for (const def of KINDS) {
    for (let i = 0; i < def.count; i += 1) {
      const mesh = def.make();
      mesh.scale.setScalar(def.kind === 'bird' ? 1.5 : 1.35);
      const spot = safeSpot(rng, world);
      mesh.position.set(spot.x, world.heightAt(spot.x, spot.z), spot.z);
      scene.add(mesh);
      animals.push({
        id: `${def.kind}-${i}`,
        kind: def.kind,
        mesh,
        x: spot.x,
        z: spot.z,
        yaw: rng() * Math.PI * 2,
        speed: def.speed,
        wait: rng() * 2,
        happyUntil: 0,
        heart: null,
      });
    }
  }

  const friends = [
    { name: 'Lila', tunic: 0xc47a8a, hair: 0x5a3428, x: -4, z: 6 },
    { name: 'Noé', tunic: 0x5a7fb0, hair: 0x2a2420, x: 5, z: -3 },
  ].map((friend) => {
    const mesh = createCharacter(friend);
    mesh.position.set(friend.x, world.heightAt(friend.x, friend.z), friend.z);
    scene.add(mesh);
    return {
      ...friend,
      mesh,
      yaw: 0,
      wait: 1,
      speed: 1.3,
    };
  });

  function wander(entity, dt, worldRef) {
    entity.wait -= dt;
    if (entity.wait <= 0) {
      entity.yaw += (Math.random() - 0.5) * 1.8;
      entity.wait = 1.2 + Math.random() * 2.2;
    }
    entity.x += Math.sin(entity.yaw) * entity.speed * dt;
    entity.z += Math.cos(entity.yaw) * entity.speed * dt;
    const limit = WORLD_SIZE / 2 - 4;
    if (Math.abs(entity.x) > limit || Math.abs(entity.z) > limit || worldRef.pondDistance(entity.x, entity.z) < POND.radius + 1.6) {
      entity.yaw += Math.PI * 0.7;
    }
    worldRef.resolveCollision(entity, 0.3);
    entity.mesh.position.set(entity.x, worldRef.heightAt(entity.x, entity.z), entity.z);
    entity.mesh.rotation.y = entity.yaw;
  }

  function update(dt, time, feeders = []) {
    for (const animal of animals) {
      const feeder = feeders
        .filter((item) => item.bait > 0)
        .sort((a, b) => Math.hypot(a.x - animal.x, a.z - animal.z) - Math.hypot(b.x - animal.x, b.z - animal.z))[0];
      if (feeder && Math.hypot(feeder.x - animal.x, feeder.z - animal.z) < 9) {
        animal.yaw = Math.atan2(feeder.x - animal.x, feeder.z - animal.z);
        animal.wait = 0.4;
        if (Math.hypot(feeder.x - animal.x, feeder.z - animal.z) < 1.15 && performance.now() > (animal.snackAt || 0)) {
          feeder.bait -= 1;
          animal.snackAt = performance.now() + 4000;
          feed(animal);
        }
      }
      wander(animal, dt, world);
        const hop = animal.kind === 'rabbit' ? 0.08 : 0.03;
        const fly = animal.kind === 'bird' ? 0.7 + Math.sin(time * 2.2 + animal.x) * 0.18 : 0;
      animal.mesh.position.y += Math.abs(Math.sin(time * 6 + animal.x)) * hop + fly;
      if (animal.heart && performance.now() > animal.happyUntil) {
        animal.mesh.remove(animal.heart);
        animal.heart = null;
      }
    }
    for (const friend of friends) {
      wander(friend, dt, world);
    }
  }

  function blockPlayer(player) {
    const blockers = [
      ...friends.map((friend) => ({ x: friend.x, z: friend.z, r: 0.42 })),
      ...animals.map((animal) => ({ x: animal.x, z: animal.z, r: animal.kind === 'deer' ? 0.48 : 0.32 })),
    ];
    for (const blocker of blockers) {
      const dx = player.x - blocker.x;
      const dz = player.z - blocker.z;
      const dist = Math.hypot(dx, dz);
      const min = blocker.r + 0.34;
      if (dist >= min) continue;
      if (dist <= 0.0001) {
        player.x = blocker.x + min;
        continue;
      }
      player.x = blocker.x + (dx / dist) * min;
      player.z = blocker.z + (dz / dist) * min;
    }
  }

  function nearest(x, z, maxDist = 2.1) {
    let best = null;
    let bestDist = maxDist;
    for (const animal of animals) {
      const dist = Math.hypot(animal.x - x, animal.z - z);
      if (dist < bestDist) {
        best = animal;
        bestDist = dist;
      }
    }
    return best;
  }

  function feed(animal) {
    animal.happyUntil = performance.now() + 3000;
    if (animal.heart) animal.mesh.remove(animal.heart);
    animal.heart = createEmojiSprite('💛');
    animal.heart.position.y = animal.kind === 'deer' ? 1.5 : 0.9;
    animal.mesh.add(animal.heart);
  }

  return { animals, friends, update, nearest, feed, blockPlayer };
}
