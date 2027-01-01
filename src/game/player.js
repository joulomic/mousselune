import { createCharacter, createEmojiSprite } from './meshes.js';
import { SPAWN } from './config.js';

export function createPlayer(scene, world) {
  const mesh = createCharacter({ tunic: 0x5b8f6a, hair: 0x3b2a22 });
  scene.add(mesh);

  const state = {
    x: SPAWN.x,
    z: SPAWN.z,
    y: 0,
    vy: 0,
    yaw: 0,
    grounded: true,
    sitting: false,
    walkTime: 0,
    emoteUntil: 0,
    emoteSprite: null,
  };

  function syncMesh() {
    const ground = world.heightAt(state.x, state.z);
    mesh.position.set(state.x, ground + state.y, state.z);
    mesh.rotation.y = state.yaw;
    mesh.scale.y = state.sitting ? 0.82 : 1;
  }

  function setPose(x, z, yaw) {
    state.x = x;
    state.z = z;
    state.yaw = yaw;
    state.y = 0;
    state.vy = 0;
    syncMesh();
  }

  function showEmote(icon) {
    if (state.emoteSprite) mesh.remove(state.emoteSprite);
    state.emoteSprite = createEmojiSprite(icon);
    mesh.add(state.emoteSprite);
    state.emoteUntil = performance.now() + 1800;
  }

  function update(dt, input, cameraYaw) {
    const axis = input.axis();
    if (axis.moving) state.sitting = false;

    if (!state.sitting && axis.moving) {
      const inWater = world.pondDistance(state.x, state.z) < 6.05 && !world.onDock(state.x, state.z);
      const speed = inWater ? 3.3 : input.down('ShiftLeft') || input.down('ShiftRight') ? 7.2 : 5.1;
      const sin = Math.sin(cameraYaw);
      const cos = Math.cos(cameraYaw);
      const dx = axis.x * cos + axis.z * sin;
      const dz = -axis.x * sin + axis.z * cos;
      state.x += dx * speed * dt;
      state.z += dz * speed * dt;
      state.yaw = Math.atan2(dx, dz);
      state.walkTime += dt * 10;
    } else {
      state.walkTime += dt * 2;
    }

    if (!state.sitting && state.grounded && input.pressed('Space')) {
      state.vy = 7.1;
      state.grounded = false;
    }

    const support = world.supportHeight(state.x, state.z, 0.38, state.y, state.grounded ? 0.42 : 0.22);
    if (state.grounded) {
      if (support > state.y + 0.42) {
        if (support <= state.y + 0.9) state.y = support;
        else state.grounded = false;
      } else if (state.y > support + 0.08) state.grounded = false;
      else state.y = support;
    }

    const prevY = state.y;
    if (!state.grounded || state.vy > 0) {
      state.vy -= 18 * dt;
      state.y += state.vy * dt;
    }

    if (!state.grounded && state.vy <= 0) {
      const landSupport = world.supportHeight(state.x, state.z, 0.38, Math.max(prevY, state.y), 0.22);
      if (prevY >= landSupport - 0.06 && state.y <= landSupport + 0.04) {
        state.y = landSupport;
        state.vy = 0;
        state.grounded = true;
      }
    }
    if (state.y <= 0) {
      state.y = 0;
      state.vy = 0;
      state.grounded = true;
    }

    world.resolveCollision(state, 0.38, state.y);
    syncMesh();

    const swing = axis.moving && !state.sitting ? Math.sin(state.walkTime) * 0.45 : 0;
    mesh.userData.legs[0].rotation.x = swing;
    mesh.userData.legs[1].rotation.x = -swing;
    mesh.userData.body.position.y = 0.72 + (axis.moving ? Math.abs(Math.sin(state.walkTime)) * 0.04 : 0);

    if (state.emoteSprite && performance.now() > state.emoteUntil) {
      mesh.remove(state.emoteSprite);
      state.emoteSprite = null;
    }
  }

  syncMesh();
  return { mesh, state, update, setPose, showEmote };
}
