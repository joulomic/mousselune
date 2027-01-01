export function createFollowCamera(camera) {
  const state = {
    yaw: 0.35,
    pitch: 0.42,
    distance: 7.2,
  };

  function update(player, mouse, view = {}) {
    state.yaw -= mouse.x * 0.005;
    state.pitch += mouse.y * 0.004;
    state.pitch = Math.max(0.18, Math.min(0.95, state.pitch));

    const distance = view.distance ?? state.distance;
    const targetY = player.mesh.position.y + 1.15;
    const horizontal = Math.cos(state.pitch) * distance;
    camera.position.set(
      player.mesh.position.x + Math.sin(state.yaw) * horizontal,
      targetY + Math.sin(state.pitch) * distance,
      player.mesh.position.z + Math.cos(state.yaw) * horizontal,
    );
    camera.lookAt(player.mesh.position.x, targetY, player.mesh.position.z);
  }

  return { state, update };
}
