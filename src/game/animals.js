import { createBird, createCharacter, createDeer, createFox, createRabbit, createEmojiSprite } from './meshes.js';
import { POND, WORLD_SIZE } from './config.js';
import { mulberry32, randRange } from './rng.js';

const KINDS = [
  { kind: 'rabbit', count: 5, make: () => createRabbit(), speed: 2.05, radius: 0.28 },
  { kind: 'deer', count: 3, make: () => createDeer(), speed: 1.15, radius: 0.46 },
  { kind: 'bird', count: 4, make: (index) => createBird(index), speed: 2.3, radius: 0.2 },
  { kind: 'fox', count: 1, make: () => createFox(), speed: 1.55, radius: 0.32 },
];

function safeSpot(rng, world) {
  for (let i = 0; i < 20; i += 1) {
    const x = randRange(rng, -36, 36);
    const z = randRange(rng, -36, 36);
    if (world.pondDistance(x, z) > POND.radius + 2 && Math.hypot(x, z) > 4) {
      return { x, z };
    }
  }
  return { x: 8, z: 8 };
}

function keepInside(entity, worldRef) {
  const limit = WORLD_SIZE / 2 - 4;
  if (Math.abs(entity.x) > limit || Math.abs(entity.z) > limit || worldRef.pondDistance(entity.x, entity.z) < POND.radius + 1.6) {
    entity.yaw += Math.PI * 0.7;
  }
}

function swingLegs(mesh, time, moving) {
  const legs = mesh.userData.legs;
  if (!legs) return;
  const swing = moving ? Math.sin(time * 9) * 0.38 : 0;
  legs.forEach((leg, index) => {
    leg.rotation.x = index % 2 === 0 ? swing : -swing;
  });
}

export function createWildlife(scene, world) {
  const rng = mulberry32(77);
  const animals = [];

  for (const def of KINDS) {
    for (let i = 0; i < def.count; i += 1) {
      const mesh = def.make(i);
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
        radius: def.radius,
        wait: rng() * 2,
        mode: rng() > 0.4 ? 'walk' : 'idle',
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
    keepInside(entity, worldRef);
    worldRef.resolveCollision(entity, 0.3);
    entity.mesh.position.set(entity.x, worldRef.heightAt(entity.x, entity.z), entity.z);
    entity.mesh.rotation.y = entity.yaw;
  }

  function updateLandAnimal(animal, dt, time) {
    animal.wait -= dt;
    if (animal.wait <= 0) {
      if (animal.mode === 'walk') {
        animal.mode = 'idle';
        animal.wait = 0.7 + Math.random() * 1.6;
      } else {
        animal.mode = 'walk';
        animal.yaw += (Math.random() - 0.5) * 1.7;
        animal.wait = 1.1 + Math.random() * 2.1;
      }
    }

    const moving = animal.mode === 'walk';
    if (moving) {
      const pace = animal.kind === 'rabbit' ? animal.speed * (0.35 + Math.abs(Math.sin(time * 8 + animal.x))) : animal.speed;
      animal.x += Math.sin(animal.yaw) * pace * dt;
      animal.z += Math.cos(animal.yaw) * pace * dt;
    }
    keepInside(animal, world);
    world.resolveCollision(animal, animal.radius);
    const ground = world.heightAt(animal.x, animal.z);
    const hop = animal.kind === 'rabbit' && moving ? Math.abs(Math.sin(time * 8 + animal.x)) * 0.16 : 0;
    animal.mesh.position.set(animal.x, ground + hop, animal.z);
    animal.mesh.rotation.y = animal.yaw;
    swingLegs(animal.mesh, time, moving && animal.kind !== 'rabbit');

    if (animal.kind === 'rabbit' && animal.mesh.userData.ears) {
      const twitch = Math.sin(time * 3.2 + animal.x) * 0.08;
      animal.mesh.userData.ears[0].rotation.z = 0.16 + twitch;
      animal.mesh.userData.ears[1].rotation.z = -0.16 - twitch;
    }
    if (animal.mesh.userData.tail) {
      animal.mesh.userData.tail.rotation.y = Math.sin(time * 4 + animal.z) * 0.25;
    }
  }

  function updateBird(bird, dt, time) {
    bird.yaw += Math.sin(time * 0.35 + bird.x) * 0.55 * dt;
    bird.x += Math.sin(bird.yaw) * bird.speed * dt;
    bird.z += Math.cos(bird.yaw) * bird.speed * dt;
    keepInside(bird, world);
    const ground = world.heightAt(bird.x, bird.z);
    const fly = 2.35 + Math.sin(time * 1.5 + bird.z) * 0.28;
    bird.mesh.position.set(bird.x, ground + fly, bird.z);
    bird.mesh.rotation.y = bird.yaw;
    bird.mesh.rotation.z = Math.sin(time * 1.5 + bird.x) * 0.08;
    const flap = Math.sin(time * 11 + bird.x) * 0.7;
    for (const wing of bird.mesh.userData.wings || []) {
      wing.rotation.z = wing.userData.side * (0.15 + flap);
    }
  }

  function update(dt, time, feeders = []) {
    for (const animal of animals) {
      const feeder = feeders
        .filter((item) => item.bait > 0)
        .sort((a, b) => Math.hypot(a.x - animal.x, a.z - animal.z) - Math.hypot(b.x - animal.x, b.z - animal.z))[0];
      if (feeder && animal.kind !== 'bird' && Math.hypot(feeder.x - animal.x, feeder.z - animal.z) < 9) {
        animal.yaw = Math.atan2(feeder.x - animal.x, feeder.z - animal.z);
        animal.mode = 'walk';
        animal.wait = 0.4;
        if (Math.hypot(feeder.x - animal.x, feeder.z - animal.z) < 1.15 && performance.now() > (animal.snackAt || 0)) {
          feeder.bait -= 1;
          animal.snackAt = performance.now() + 4000;
          feed(animal);
        }
      }
      if (animal.kind === 'bird') updateBird(animal, dt, time);
      else updateLandAnimal(animal, dt, time);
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
      ...animals.filter((animal) => animal.kind !== 'bird').map((animal) => ({ x: animal.x, z: animal.z, r: animal.radius })),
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
    animal.heart.position.y = animal.kind === 'deer' ? 1.55 : animal.kind === 'bird' ? 0.55 : 0.95;
    animal.mesh.add(animal.heart);
  }

  return { animals, friends, update, nearest, feed, blockPlayer };
}
