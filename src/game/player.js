import { createCharacter, createEmojiSprite } from './meshes.js';
import { SPAWN, avatarLook } from './config.js';

export function createPlayer(scene, world) {
  let mesh = createCharacter(avatarLook());
  scene.add(mesh);

  const state = {
    x: SPAWN.x,
    z: SPAWN.z,
    y: 0,
    vy: 0,
    yaw: 0,
    grounded: true,
    sitting: false,
    sitBlend: 0,
    sitTarget: null,
    walkTime: 0,
    emoteUntil: 0,
    emoteSprite: null,
  };

  function applySitPose() {
    const s = state.sitBlend;
    const drop = 0.2 * s;
    mesh.userData.body.position.y = 0.72 - drop;
    mesh.userData.head.position.y = 1.22 - drop;
    mesh.userData.hair.position.y = (mesh.userData.hairBaseY || 0) - drop;
    mesh.userData.eyes[0].position.y = 1.24 - drop;
    mesh.userData.eyes[1].position.y = 1.24 - drop;
    mesh.userData.arms[0].position.y = 0.78 - drop;
    mesh.userData.arms[1].position.y = 0.78 - drop;
    mesh.userData.arms[0].rotation.x = 0.85 * s;
    mesh.userData.arms[1].rotation.x = 0.85 * s;
    mesh.userData.legs[0].rotation.x = 1.2 * s;
    mesh.userData.legs[1].rotation.x = 1.2 * s;
    mesh.userData.legs[0].position.set(-0.12, 0.28 - 0.08 * s, 0.16 * s);
    mesh.userData.legs[1].position.set(0.12, 0.28 - 0.08 * s, 0.16 * s);
  }

  function syncMesh() {
    const ground = world.heightAt(state.x, state.z);
    mesh.position.set(state.x, ground + state.y, state.z);
    mesh.rotation.y = state.yaw;
    mesh.scale.y = 1;
    applySitPose();
  }

  function setPose(x, z, yaw) {
    state.x = x;
    state.z = z;
    state.yaw = yaw;
    state.y = 0;
    state.vy = 0;
    state.sitting = false;
    state.sitBlend = 0;
    state.sitTarget = null;
    syncMesh();
  }

  function showEmote(icon) {
    if (state.emoteSprite) mesh.remove(state.emoteSprite);
    state.emoteSprite = createEmojiSprite(icon);
    mesh.add(state.emoteSprite);
    state.emoteUntil = performance.now() + 1800;
  }

  function applyLook(avatar) {
    const next = createCharacter(avatarLook(avatar));
    next.position.copy(mesh.position);
    next.rotation.copy(mesh.rotation);
    next.visible = mesh.visible;
    scene.remove(mesh);
    mesh = next;
    scene.add(mesh);
    api.mesh = mesh;
    syncMesh();
  }

  function update(dt, input, cameraYaw) {
    const axis = input.axis();
    if (axis.moving) {
      state.sitting = false;
      state.sitTarget = null;
    }

    const sitGoal = state.sitting ? 1 : 0;
    const sitSpeed = state.sitting ? 2.4 : 3.2;
    if (state.sitBlend < sitGoal) state.sitBlend = Math.min(sitGoal, state.sitBlend + dt * sitSpeed);
    if (state.sitBlend > sitGoal) state.sitBlend = Math.max(sitGoal, state.sitBlend - dt * sitSpeed);

    if (state.sitting && state.sitTarget) {
      const pull = Math.min(1, dt * 9);
      state.x += (state.sitTarget.x - state.x) * pull;
      state.z += (state.sitTarget.z - state.z) * pull;
      state.y = Math.max(state.y, 0.5);
      state.grounded = true;
      state.vy = 0;
    }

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

    if (state.sitBlend < 0.05) {
      const swing = axis.moving ? Math.sin(state.walkTime) * 0.45 : 0;
      mesh.userData.legs[0].rotation.x = swing;
      mesh.userData.legs[1].rotation.x = -swing;
      mesh.userData.body.position.y = 0.72 + (axis.moving ? Math.abs(Math.sin(state.walkTime)) * 0.04 : 0);
    }

    if (state.emoteSprite && performance.now() > state.emoteUntil) {
      mesh.remove(state.emoteSprite);
      state.emoteSprite = null;
    }
  }

  syncMesh();
  const api = { mesh, state, update, setPose, showEmote, applyLook };
  return api;
}
