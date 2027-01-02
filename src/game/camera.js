const MIN_DISTANCE = 2.3;
const MAX_DISTANCE = 11;
const FIRST_PERSON_HOLD = 1.15;

export function createFollowCamera(camera) {
  const state = {
    yaw: 0.35,
    pitch: 0.42,
    distance: 7.2,
    targetDistance: 7.2,
    firstPerson: false,
    zoomHold: 0,
  };

  function lookFrom(yaw, pitch, distance) {
    return {
      x: -Math.sin(yaw) * Math.cos(pitch) * distance,
      y: -Math.sin(pitch) * distance,
      z: -Math.cos(yaw) * Math.cos(pitch) * distance,
    };
  }

  function update(player, mouse, view = {}) {
    const dt = view.dt ?? 0.016;
    state.yaw -= mouse.x * 0.005;
    state.pitch += mouse.y * 0.004;
    state.pitch = Math.max(-1.25, Math.min(1.35, state.pitch));

    if (view.zoomIn) {
      state.zoomHold += dt;
      if (!state.firstPerson) {
        state.targetDistance = Math.max(MIN_DISTANCE, state.targetDistance - 7.2 * dt);
        if (state.zoomHold >= FIRST_PERSON_HOLD) {
          state.firstPerson = true;
          state.pitch = Math.max(-0.35, Math.min(0.35, state.pitch));
        }
      }
    } else if (view.zoomOut) {
      state.zoomHold = 0;
      if (state.firstPerson) {
        state.firstPerson = false;
        state.targetDistance = MIN_DISTANCE;
        state.distance = MIN_DISTANCE;
        state.pitch = 0.38;
      } else {
        state.targetDistance = Math.min(MAX_DISTANCE, state.targetDistance + 7.2 * dt);
      }
    } else {
      state.zoomHold = 0;
    }

    state.distance += (state.targetDistance - state.distance) * Math.min(1, dt * 9);

    const headY = player.mesh.position.y + 1.22;
    player.mesh.visible = !state.firstPerson;

    if (state.firstPerson) {
      camera.position.set(player.mesh.position.x, headY, player.mesh.position.z);
    } else {
      const distance = Math.min(state.distance, view.maxDistance ?? state.distance);
      const horizontal = Math.cos(state.pitch) * distance;
      const groundY = view.groundY ?? 0;
      const camY = Math.max(groundY + 0.42, headY + Math.sin(state.pitch) * distance);
      camera.position.set(
        player.mesh.position.x + Math.sin(state.yaw) * horizontal,
        camY,
        player.mesh.position.z + Math.cos(state.yaw) * horizontal,
      );
    }

    if (typeof view.contain === 'function') view.contain(camera, state);
    if (!state.firstPerson) {
      const close = Math.hypot(
        camera.position.x - player.mesh.position.x,
        camera.position.z - player.mesh.position.z,
      ) < 0.55;
      if (close) player.mesh.visible = false;
    }

    const look = lookFrom(state.yaw, state.pitch, state.firstPerson ? 8 : 10);
    camera.lookAt(camera.position.x + look.x, camera.position.y + look.y, camera.position.z + look.z);
    return state;
  }

  return { state, update };
}
