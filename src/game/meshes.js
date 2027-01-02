import * as THREE from 'three';
import { CABIN, WATER_Y } from './config.js';

const lambert = (color, extras = {}) =>
  new THREE.MeshLambertMaterial({ color, ...extras });

export function terrainHeight(x, z) {
  const pondDx = x - 15.5;
  const pondDz = z + 11.5;
  const pondDist = Math.hypot(pondDx, pondDz);
  const hills =
    Math.sin(x * 0.075) * 0.38 +
    Math.cos(z * 0.068) * 0.3 +
    Math.sin((x + z) * 0.041) * 0.22;
  const clearing = Math.min(1, Math.hypot(x, z - 2.4) / 9);
  let y = hills * (0.25 + clearing * 0.75);
  if (pondDist < 8.4) {
    const t = Math.max(0, (pondDist - 5.4) / 3);
    y = y * t - (1 - t) * 0.55;
  }
  return y;
}

export function createGround() {
  const geometry = new THREE.PlaneGeometry(112, 112, 88, 88);
  geometry.rotateX(-Math.PI / 2);
  const pos = geometry.attributes.position;
  const colors = [];
  const color = new THREE.Color();
  for (let i = 0; i < pos.count; i += 1) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    const y = terrainHeight(x, z);
    pos.setY(i, y);
    const patch = Math.sin(x * 0.19 + z * 0.11) * Math.cos(z * 0.16 - x * 0.07);
    const moss = 0.36 + Math.sin(x * 0.3 + z * 0.2) * 0.05 + patch * 0.055;
    const pondDist = Math.hypot(x - 15.5, z + 11.5);
    if (pondDist < 8.1) {
      const sand = Math.max(0, 1 - (pondDist - 5.5) / 2.6);
      color.setHSL(0.11, 0.38, 0.5 + sand * 0.08);
      color.lerp(new THREE.Color().setHSL(0.27, 0.46, moss), 1 - sand);
    } else {
      color.setHSL(0.27 + patch * 0.03, 0.48, moss);
    }
    colors.push(color.r, color.g, color.b);
  }
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geometry.computeVertexNormals();
  const mesh = new THREE.Mesh(
    geometry,
    new THREE.MeshLambertMaterial({ vertexColors: true }),
  );
  mesh.receiveShadow = true;
  return mesh;
}

export function createWater() {
  const group = new THREE.Group();
  const deep = new THREE.Mesh(
    new THREE.CircleGeometry(6.05, 32),
    new THREE.MeshLambertMaterial({ color: 0x3b86a4 }),
  );
  deep.rotation.x = -Math.PI / 2;
  deep.position.y = -0.06;
  const mesh = new THREE.Mesh(
    new THREE.CircleGeometry(6.15, 32),
    new THREE.MeshLambertMaterial({
      color: 0x67b7cf,
      transparent: true,
      opacity: 0.7,
    }),
  );
  mesh.rotation.x = -Math.PI / 2;
  group.add(deep, mesh);
  group.position.set(15.5, WATER_Y, -11.5);
  group.name = 'water';
  return group;
}

export function createSky() {
  const geometry = new THREE.SphereGeometry(150, 24, 16);
  const colors = [];
  const color = new THREE.Color();
  const pos = geometry.attributes.position;
  for (let i = 0; i < pos.count; i += 1) {
    const y = pos.getY(i) / 150;
    const t = Math.max(0, Math.min(1, (y + 0.08) / 0.95));
    color.setHSL(0.58, 0.38 - t * 0.08, 0.72 - t * 0.22);
    colors.push(color.r, color.g, color.b);
  }
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  const mesh = new THREE.Mesh(
    geometry,
    new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide }),
  );
  mesh.name = 'sky';
  return mesh;
}

export function createClouds() {
  const group = new THREE.Group();
  const puff = (x, y, z, scale) => {
    const cloud = new THREE.Group();
    for (const [ox, oy, oz, s] of [[0, 0, 0, 1], [1.1, 0.1, 0.2, 0.75], [-1, 0.05, -0.15, 0.7], [0.3, 0.35, -0.3, 0.6]]) {
      const ball = new THREE.Mesh(
        new THREE.SphereGeometry(1.5 * scale * s, 8, 8),
        new THREE.MeshLambertMaterial({ color: 0xf7fbff, transparent: true, opacity: 0.88 }),
      );
      ball.position.set(ox * scale, oy * scale, oz * scale);
      cloud.add(ball);
    }
    cloud.position.set(x, y, z);
    group.add(cloud);
  };
  puff(-16, 13, -22, 1.5);
  puff(14, 14, -28, 1.8);
  puff(28, 12.5, 6, 1.3);
  puff(-30, 13.5, 12, 1.6);
  puff(4, 14.5, 26, 1.4);
  puff(-8, 15, 8, 1.1);
  group.name = 'clouds';
  return group;
}

export function createGrassTuft(scale = 1) {
  const group = new THREE.Group();
  for (let i = 0; i < 4; i += 1) {
    const blade = new THREE.Mesh(
      new THREE.ConeGeometry(0.05 * scale, 0.42 * scale, 4),
      lambert(i % 2 ? 0x6fbf63 : 0x5aa356),
    );
    const a = (i / 4) * Math.PI * 2;
    blade.position.set(Math.cos(a) * 0.08 * scale, 0.2 * scale, Math.sin(a) * 0.08 * scale);
    blade.rotation.z = Math.cos(a) * 0.25;
    blade.rotation.x = Math.sin(a) * 0.25;
    group.add(blade);
  }
  return group;
}

export function createWildflower(color = 0xf2d36b) {
  const group = new THREE.Group();
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.024, 0.3, 4), lambert(0x4f8a45));
  stem.position.y = 0.15;
  const bloom = new THREE.Mesh(new THREE.SphereGeometry(0.08, 6, 6), lambert(color));
  bloom.position.y = 0.32;
  const heart = new THREE.Mesh(new THREE.SphereGeometry(0.034, 5, 5), lambert(0xfff1b0));
  heart.position.y = 0.34;
  const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.045, 5, 5), lambert(0x6fbf63));
  leaf.scale.set(1.4, 0.35, 0.7);
  leaf.position.set(0.05, 0.16, 0.02);
  group.add(stem, bloom, heart, leaf);
  return group;
}

export function createMoon() {
  const group = new THREE.Group();
  const moon = new THREE.Mesh(
    new THREE.SphereGeometry(3.4, 16, 16),
    new THREE.MeshBasicMaterial({ color: 0xf4ecd2 }),
  );
  const glow = new THREE.Mesh(
    new THREE.SphereGeometry(4.6, 16, 16),
    new THREE.MeshBasicMaterial({ color: 0xf4ecd2, transparent: true, opacity: 0.18 }),
  );
  group.add(glow, moon);
  group.position.set(-28, 26, -36);
  group.name = 'moon';
  return group;
}

export function createSun() {
  const group = new THREE.Group();
  const sun = new THREE.Mesh(
    new THREE.SphereGeometry(4.2, 16, 16),
    new THREE.MeshBasicMaterial({ color: 0xffe29a }),
  );
  const glow = new THREE.Mesh(
    new THREE.SphereGeometry(6.2, 16, 16),
    new THREE.MeshBasicMaterial({ color: 0xffd27a, transparent: true, opacity: 0.22 }),
  );
  group.add(glow, sun);
  group.position.set(34, 28, 18);
  group.name = 'sun';
  return group;
}

export function createTree(scale = 1) {
  const group = new THREE.Group();
  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.18 * scale, 0.26 * scale, 1.5 * scale, 6),
    lambert(0x8a5a34),
  );
  trunk.position.y = 0.75 * scale;
  trunk.castShadow = true;
  const crown = new THREE.Mesh(
    new THREE.IcosahedronGeometry(1.05 * scale, 0),
    lambert(0x5fb35a),
  );
  crown.position.y = 1.85 * scale;
  crown.castShadow = true;
  const crown2 = new THREE.Mesh(
    new THREE.IcosahedronGeometry(0.72 * scale, 0),
    lambert(0x78c96a),
  );
  crown2.position.set(0.28 * scale, 2.25 * scale, -0.1 * scale);
  crown2.castShadow = true;
  const crown3 = new THREE.Mesh(
    new THREE.IcosahedronGeometry(0.52 * scale, 0),
    lambert(0x8ed47a),
  );
  crown3.position.set(-0.32 * scale, 2.18 * scale, 0.22 * scale);
  crown3.castShadow = true;
  group.add(trunk, crown, crown2, crown3);
  group.userData.crown = [crown, crown2];
  group.userData.crownY = 1.95 * scale;
  group.userData.blockRadius = 1.45;
  return group;
}

export function createGiantTree(scale = 1) {
  const group = new THREE.Group();
  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.4 * scale, 0.64 * scale, 3.5 * scale, 7),
    lambert(0x6a4326),
  );
  trunk.position.y = 1.75 * scale;
  trunk.castShadow = true;
  const crown = new THREE.Mesh(
    new THREE.IcosahedronGeometry(1.9 * scale, 0),
    lambert(0x3d8640),
  );
  crown.position.y = 3.85 * scale;
  crown.castShadow = true;
  const crown2 = new THREE.Mesh(
    new THREE.IcosahedronGeometry(1.28 * scale, 0),
    lambert(0x4d9d52),
  );
  crown2.position.set(0.58 * scale, 4.5 * scale, -0.22 * scale);
  crown2.castShadow = true;
  const crown3 = new THREE.Mesh(
    new THREE.IcosahedronGeometry(1.08 * scale, 0),
    lambert(0x5aaf58),
  );
  crown3.position.set(-0.48 * scale, 4.28 * scale, 0.38 * scale);
  crown3.castShadow = true;
  group.add(trunk, crown, crown2, crown3);
  group.userData.crownY = 4.05 * scale;
  group.userData.blockRadius = 2.35 * scale;
  return group;
}

export function createStump() {
  const stump = new THREE.Mesh(
    new THREE.CylinderGeometry(0.22, 0.28, 0.38, 6),
    lambert(0x7a4e2c),
  );
  stump.position.y = 0.19;
  stump.castShadow = true;
  return stump;
}

export function createRock(scale = 1) {
  const rock = new THREE.Mesh(
    new THREE.DodecahedronGeometry(0.42 * scale, 0),
    lambert(0x9aa3aa),
  );
  rock.position.y = 0.28 * scale;
  rock.rotation.set(0.3, 0.6, 0.1);
  rock.castShadow = true;
  return rock;
}

export function createBush(berries = false) {
  const group = new THREE.Group();
  const leaves = new THREE.Mesh(
    new THREE.IcosahedronGeometry(0.55, 0),
    lambert(berries ? 0x4f9a4a : 0x6fbf63),
  );
  leaves.position.y = 0.42;
  leaves.castShadow = true;
  group.add(leaves);
  if (berries) {
    for (let i = 0; i < 5; i += 1) {
      const berry = new THREE.Mesh(new THREE.SphereGeometry(0.08, 6, 6), lambert(0xef6b86));
      const a = (i / 5) * Math.PI * 2;
      berry.position.set(Math.cos(a) * 0.32, 0.42 + (i % 2) * 0.12, Math.sin(a) * 0.32);
      group.add(berry);
    }
  }
  return group;
}

function addHair(group, style, color) {
  const hairRoot = new THREE.Group();
  const mat = lambert(color);
  const cap = new THREE.Mesh(new THREE.SphereGeometry(0.25, 10, 8), mat);
  cap.position.set(0, 1.3, -0.02);
  cap.scale.set(1, 0.72, 1.05);
  hairRoot.add(cap);

  if (style === 'couettes') {
    const left = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 8), mat);
    const right = left.clone();
    left.position.set(-0.28, 1.18, -0.02);
    right.position.set(0.28, 1.18, -0.02);
    hairRoot.add(left, right);
  } else if (style === 'long') {
    const back = new THREE.Mesh(new THREE.CapsuleGeometry(0.16, 0.42, 4, 8), mat);
    back.position.set(0, 0.98, -0.16);
    hairRoot.add(back);
  } else if (style === 'ebouriffe') {
    for (const [x, z, ry] of [[-0.12, -0.04, 0.4], [0.1, 0.02, -0.3], [0, -0.12, 0.1], [0.16, -0.1, -0.5]]) {
      const spike = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.2, 5), mat);
      spike.position.set(x, 1.46, z);
      spike.rotation.z = ry;
      hairRoot.add(spike);
    }
  } else if (style === 'frange') {
    const bangs = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 8), mat);
    bangs.scale.set(1.15, 0.45, 0.7);
    bangs.position.set(0, 1.28, 0.16);
    hairRoot.add(bangs);
  } else if (style === 'chignon') {
    const bun = new THREE.Mesh(new THREE.SphereGeometry(0.13, 8, 8), mat);
    bun.position.set(0, 1.5, -0.08);
    hairRoot.add(bun);
  }

  hairRoot.traverse((child) => {
    if (child.isMesh) child.castShadow = true;
  });
  group.add(hairRoot);
  return hairRoot;
}

function addOutfitExtras(group, outfit, tunic) {
  if (outfit === 'ciel') {
    const scarf = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.045, 6, 12), lambert(0xf4efe4));
    scarf.rotation.x = Math.PI / 2;
    scarf.position.y = 0.98;
    group.add(scarf);
  } else if (outfit === 'lilas') {
    const skirt = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.38, 0.34, 8), lambert(tunic));
    skirt.position.y = 0.42;
    group.add(skirt);
  } else if (outfit === 'miel') {
    const strapL = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.34, 0.04), lambert(0x6a4a32));
    const strapR = strapL.clone();
    strapL.position.set(-0.12, 0.9, 0.2);
    strapR.position.set(0.12, 0.9, 0.2);
    group.add(strapL, strapR);
  } else if (outfit === 'nuit') {
    const cape = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.7, 0.06), lambert(0x2c3550));
    cape.position.set(0, 0.7, -0.24);
    group.add(cape);
  }
}

export function createCharacter({
  tunic = 0x5b8f6a,
  hair = 0x3b2a22,
  skin = 0xf0c7a4,
  pants = 0x3f4d62,
  hairStyle = 'court',
  outfit = 'mousse',
} = {}) {
  const group = new THREE.Group();
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.28, 0.42, 4, 8), lambert(tunic));
  body.position.y = 0.72;
  body.castShadow = true;
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.24, 10, 10), lambert(skin));
  head.position.y = 1.22;
  head.castShadow = true;
  const hairMesh = addHair(group, hairStyle, hair);
  const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.035, 6, 6), lambert(0x2a2420));
  const eyeR = eyeL.clone();
  eyeL.position.set(-0.08, 1.24, 0.2);
  eyeR.position.set(0.08, 1.24, 0.2);
  const armL = new THREE.Mesh(new THREE.CapsuleGeometry(0.07, 0.28, 3, 6), lambert(tunic));
  const armR = armL.clone();
  armL.position.set(-0.36, 0.78, 0);
  armR.position.set(0.36, 0.78, 0);
  const legL = new THREE.Mesh(new THREE.CapsuleGeometry(0.08, 0.22, 3, 6), lambert(pants));
  const legR = legL.clone();
  legL.position.set(-0.12, 0.28, 0);
  legR.position.set(0.12, 0.28, 0);
  group.add(body, head, eyeL, eyeR, armL, armR, legL, legR);
  addOutfitExtras(group, outfit, tunic);
  group.userData.legs = [legL, legR];
  group.userData.arms = [armL, armR];
  group.userData.body = body;
  group.userData.head = head;
  group.userData.hair = hairMesh;
  group.userData.hairBaseY = 0;
  group.userData.eyes = [eyeL, eyeR];
  return group;
}

function addEyes(group, y, z, spread, size = 0.028) {
  const left = new THREE.Mesh(new THREE.SphereGeometry(size, 6, 6), lambert(0x241c18));
  const right = left.clone();
  left.position.set(-spread, y, z);
  right.position.set(spread, y, z);
  group.add(left, right);
}

function addLegs(group, color, y, spreadX, spreadZ, length, radius = 0.045) {
  const legs = [];
  const positions = [
    [-spreadX, spreadZ],
    [spreadX, spreadZ],
    [-spreadX, -spreadZ],
    [spreadX, -spreadZ],
  ];
  for (const [x, z] of positions) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.85, radius, length, 5), lambert(color));
    leg.position.set(x, y, z);
    group.add(leg);
    legs.push(leg);
  }
  group.userData.legs = legs;
  return legs;
}

function finishAnimal(group) {
  group.traverse((child) => {
    if (child.isMesh) child.castShadow = true;
  });
  return group;
}

export function createRabbit() {
  const group = new THREE.Group();
  const fur = lambert(0xd7c2a4);
  const light = lambert(0xf4e6d2);
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.2, 8, 8), fur);
  body.scale.set(1.05, 0.95, 1.35);
  body.position.set(0, 0.24, -0.02);
  const haunchL = new THREE.Mesh(new THREE.SphereGeometry(0.11, 7, 7), fur);
  const haunchR = haunchL.clone();
  haunchL.position.set(-0.11, 0.16, -0.1);
  haunchR.position.set(0.11, 0.16, -0.1);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.125, 8, 8), light);
  head.position.set(0, 0.32, 0.2);
  const cheek = new THREE.Mesh(new THREE.SphereGeometry(0.07, 7, 7), light);
  cheek.scale.set(1.3, 0.8, 1);
  cheek.position.set(0, 0.28, 0.28);
  const earL = new THREE.Mesh(new THREE.CapsuleGeometry(0.028, 0.24, 3, 6), fur);
  const earR = earL.clone();
  const innerL = new THREE.Mesh(new THREE.CapsuleGeometry(0.014, 0.16, 3, 5), lambert(0xf0b8b0));
  const innerR = innerL.clone();
  earL.position.set(-0.05, 0.54, 0.17);
  earR.position.set(0.05, 0.54, 0.17);
  innerL.position.set(-0.05, 0.54, 0.19);
  innerR.position.set(0.05, 0.54, 0.19);
  earL.rotation.z = 0.16;
  earR.rotation.z = -0.16;
  innerL.rotation.z = 0.16;
  innerR.rotation.z = -0.16;
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.025, 6, 6), lambert(0xe08990));
  nose.position.set(0, 0.3, 0.32);
  const tail = new THREE.Mesh(new THREE.SphereGeometry(0.07, 7, 7), lambert(0xf7f1e8));
  tail.position.set(0, 0.2, -0.26);
  const pawL = new THREE.Mesh(new THREE.SphereGeometry(0.045, 6, 6), fur);
  const pawR = pawL.clone();
  pawL.scale.set(1, 0.6, 1.4);
  pawR.scale.set(1, 0.6, 1.4);
  pawL.position.set(-0.08, 0.04, 0.1);
  pawR.position.set(0.08, 0.04, 0.1);
  const footL = pawL.clone();
  const footR = pawR.clone();
  footL.position.set(-0.1, 0.035, -0.14);
  footR.position.set(0.1, 0.035, -0.14);
  group.add(body, haunchL, haunchR, head, cheek, earL, earR, innerL, innerR, nose, tail, pawL, pawR, footL, footR);
  addEyes(group, 0.35, 0.29, 0.055, 0.022);
  group.userData.ears = [earL, earR, innerL, innerR];
  group.userData.kind = 'rabbit';
  return finishAnimal(group);
}

function createAntler(side) {
  const antler = new THREE.Group();
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.02, 0.3, 5), lambert(0xe6d3a4));
  beam.position.y = 0.14;
  beam.rotation.z = side * 0.38;
  const tine = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.014, 0.14, 5), lambert(0xe6d3a4));
  tine.position.set(side * 0.07, 0.2, 0.02);
  tine.rotation.z = side * 1.05;
  antler.add(beam, tine);
  return antler;
}

export function createDeer() {
  const group = new THREE.Group();
  const coat = lambert(0xb57a48);
  const dark = lambert(0x8d5a32);
  const cream = lambert(0xf0e0c4);
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.2, 0.52, 4, 8), coat);
  body.rotation.x = Math.PI / 2;
  body.position.set(0, 0.64, -0.02);
  const belly = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 8), cream);
  belly.scale.set(0.9, 0.7, 1.4);
  belly.position.set(0, 0.5, 0.02);
  const neck = new THREE.Mesh(new THREE.CapsuleGeometry(0.09, 0.22, 3, 6), coat);
  neck.position.set(0, 0.86, 0.3);
  neck.rotation.x = 0.7;
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.13, 8, 8), coat);
  head.scale.set(0.9, 0.85, 1.15);
  head.position.set(0, 1.02, 0.46);
  const snout = new THREE.Mesh(new THREE.SphereGeometry(0.07, 7, 7), cream);
  snout.scale.set(0.8, 0.7, 1.3);
  snout.position.set(0, 0.96, 0.58);
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.028, 6, 6), lambert(0x3a2a24));
  nose.position.set(0, 0.96, 0.66);
  const earL = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.14, 5), dark);
  const earR = earL.clone();
  earL.position.set(-0.1, 1.12, 0.42);
  earR.position.set(0.1, 1.12, 0.42);
  earL.rotation.z = 0.5;
  earR.rotation.z = -0.5;
  const antlerL = createAntler(-1);
  const antlerR = createAntler(1);
  antlerL.position.set(-0.07, 1.1, 0.44);
  antlerR.position.set(0.07, 1.1, 0.44);
  const tail = new THREE.Mesh(new THREE.SphereGeometry(0.06, 6, 6), cream);
  tail.position.set(0, 0.66, -0.4);
  group.add(body, belly, neck, head, snout, nose, earL, earR, antlerL, antlerR, tail);
  addEyes(group, 1.04, 0.54, 0.07, 0.024);
  addLegs(group, 0x8d5a32, 0.28, 0.12, 0.2, 0.52, 0.04);
  group.userData.kind = 'deer';
  return finishAnimal(group);
}

const BIRD_COLORS = [0x6aa0d8, 0xd9845a, 0xe0c15a, 0x7dba6a];

export function createBird(variant = 0) {
  const group = new THREE.Group();
  const color = BIRD_COLORS[variant % BIRD_COLORS.length];
  const bodyMat = lambert(color);
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 8), bodyMat);
  body.scale.set(1, 0.9, 1.25);
  body.position.set(0, 0.12, 0);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.075, 8, 8), bodyMat);
  head.position.set(0, 0.18, 0.12);
  const beak = new THREE.Mesh(new THREE.ConeGeometry(0.028, 0.09, 5), lambert(0xf0b24a));
  beak.rotation.x = Math.PI / 2;
  beak.position.set(0, 0.16, 0.2);
  const wingL = new THREE.Mesh(new THREE.SphereGeometry(0.08, 7, 6), lambert(color));
  const wingR = wingL.clone();
  wingL.scale.set(1.5, 0.22, 0.7);
  wingR.scale.set(1.5, 0.22, 0.7);
  wingL.position.set(-0.12, 0.13, -0.01);
  wingR.position.set(0.12, 0.13, -0.01);
  wingL.userData.side = -1;
  wingR.userData.side = 1;
  const tail = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.14, 5), bodyMat);
  tail.rotation.x = -Math.PI / 2;
  tail.position.set(0, 0.11, -0.16);
  group.add(body, head, beak, wingL, wingR, tail);
  addEyes(group, 0.2, 0.17, 0.035, 0.016);
  group.userData.wings = [wingL, wingR];
  group.userData.kind = 'bird';
  return finishAnimal(group);
}

export function createFox() {
  const group = new THREE.Group();
  const coat = lambert(0xe07a3d);
  const dark = lambert(0x3a2a24);
  const cream = lambert(0xf3e0c4);
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.15, 0.4, 4, 8), coat);
  body.rotation.x = Math.PI / 2;
  body.position.set(0, 0.34, -0.02);
  const chest = new THREE.Mesh(new THREE.SphereGeometry(0.12, 7, 7), cream);
  chest.scale.set(0.85, 0.8, 1);
  chest.position.set(0, 0.3, 0.16);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 8), coat);
  head.position.set(0, 0.42, 0.3);
  const snout = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.16, 6), cream);
  snout.rotation.x = Math.PI / 2;
  snout.position.set(0, 0.38, 0.44);
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.022, 6, 6), dark);
  nose.position.set(0, 0.38, 0.52);
  const earL = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.16, 5), coat);
  const earR = earL.clone();
  const tipL = new THREE.Mesh(new THREE.ConeGeometry(0.028, 0.06, 5), dark);
  const tipR = tipL.clone();
  earL.position.set(-0.07, 0.56, 0.28);
  earR.position.set(0.07, 0.56, 0.28);
  tipL.position.set(-0.07, 0.64, 0.28);
  tipR.position.set(0.07, 0.64, 0.28);
  earL.rotation.z = 0.18;
  earR.rotation.z = -0.18;
  const tail = new THREE.Mesh(new THREE.CapsuleGeometry(0.08, 0.28, 3, 6), coat);
  tail.rotation.x = 0.95;
  tail.position.set(0, 0.34, -0.36);
  const tailTip = new THREE.Mesh(new THREE.SphereGeometry(0.07, 7, 7), cream);
  tailTip.position.set(0, 0.28, -0.52);
  group.add(body, chest, head, snout, nose, earL, earR, tipL, tipR, tail, tailTip);
  addEyes(group, 0.45, 0.38, 0.055, 0.022);
  addLegs(group, 0x3a2a24, 0.15, 0.09, 0.16, 0.28, 0.035);
  group.userData.kind = 'fox';
  group.userData.tail = tail;
  return finishAnimal(group);
}

export function createPlaceable(type) {
  const group = new THREE.Group();
  if (type === 'bench') {
    const seat = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.1, 0.42), lambert(0xc48a4a));
    seat.position.y = 0.42;
    const legA = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.4, 0.38), lambert(0x8a5a34));
    const legB = legA.clone();
    legA.position.set(-0.5, 0.2, 0);
    legB.position.set(0.5, 0.2, 0);
    group.add(seat, legA, legB);
  } else if (type === 'fence') {
    for (const x of [-0.55, 0.55]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 0.9, 5), lambert(0x8a5a34));
      post.position.set(x, 0.45, 0);
      group.add(post);
    }
    for (const y of [0.32, 0.62]) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.08, 0.08), lambert(0xc48a4a));
      rail.position.y = y;
      group.add(rail);
    }
  } else if (type === 'campfire') {
    for (let i = 0; i < 6; i += 1) {
      const stone = new THREE.Mesh(new THREE.DodecahedronGeometry(0.14, 0), lambert(0x8f979e));
      const a = (i / 6) * Math.PI * 2;
      stone.position.set(Math.cos(a) * 0.38, 0.1, Math.sin(a) * 0.38);
      group.add(stone);
    }
    const logA = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.55, 5), lambert(0x7a4e2c));
    const logB = logA.clone();
    logA.rotation.z = Math.PI / 2;
    logB.rotation.x = Math.PI / 2;
    logA.position.y = 0.12;
    logB.position.y = 0.12;
    const flame = new THREE.Mesh(
      new THREE.ConeGeometry(0.18, 0.48, 6),
      new THREE.MeshLambertMaterial({ color: 0xffb14a, emissive: 0xff7a2a, emissiveIntensity: 0.8 }),
    );
    flame.position.y = 0.42;
    flame.name = 'flame';
    group.add(logA, logB, flame);
  } else if (type === 'lamp') {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 1.7, 6), lambert(0x6d7380));
    pole.position.y = 0.85;
    const bulb = new THREE.Mesh(
      new THREE.SphereGeometry(0.16, 10, 10),
      new THREE.MeshLambertMaterial({ color: 0xffe2a0, emissive: 0xffc86a, emissiveIntensity: 0.9 }),
    );
    bulb.position.y = 1.75;
    const light = new THREE.PointLight(0xffd089, 1.1, 8, 2);
    light.position.y = 1.75;
    group.add(pole, bulb, light);
  } else if (type === 'tent') {
    const cloth = new THREE.Mesh(new THREE.ConeGeometry(1.15, 1.35, 4), lambert(0xd9845a));
    cloth.position.y = 0.68;
    cloth.rotation.y = Math.PI / 4;
    group.add(cloth);
  } else if (type === 'cabin') {
    const { apothem, thickness, wallHeight, doorWidth, doorHeight, roofRadius, roofBase, roofHeight, sides } = CABIN;
    const faceWidth = 2 * apothem * Math.tan(Math.PI / sides);
    const wallMat = lambert(0xd4a56c);
    const plankMat = lambert(0xc49258);
    const trimMat = lambert(0x6a3e28);
    const darkWood = lambert(0x5a3424);
    const stoneMat = lambert(0x9aa3a0);
    const floor = new THREE.Mesh(
      new THREE.CylinderGeometry(apothem + 0.01, apothem + 0.01, 0.07, sides),
      lambert(0xc49662),
    );
    floor.position.y = 0.035;
    floor.rotation.y = Math.PI / sides;
    floor.name = 'cabin-floor';
    const rug = new THREE.Mesh(new THREE.CylinderGeometry(0.72, 0.72, 0.02, 10), lambert(0xc46b62));
    rug.position.y = 0.08;
    rug.name = 'cabin-rug';
    group.add(floor, rug);

    const markWall = (mesh, faceYaw) => {
      mesh.name = 'cabin-wall';
      mesh.userData.cabinPart = 'wall';
      mesh.userData.faceYaw = faceYaw;
      group.add(mesh);
    };

    for (let i = 0; i < sides; i += 1) {
      const theta = (i / sides) * Math.PI * 2;
      const corner = new THREE.Mesh(new THREE.BoxGeometry(0.16, wallHeight + 0.04, 0.16), darkWood);
      corner.position.set(Math.sin(theta + Math.PI / sides) * (apothem + 0.02), wallHeight / 2, Math.cos(theta + Math.PI / sides) * (apothem + 0.02));
      markWall(corner, theta);
      const stone = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.16, 0.22), stoneMat);
      stone.position.set(Math.sin(theta + Math.PI / sides) * (apothem + 0.08), 0.08, Math.cos(theta + Math.PI / sides) * (apothem + 0.08));
      stone.rotation.y = theta;
      group.add(stone);
      if (i === 0) {
        const postW = Math.max(0.28, (faceWidth - doorWidth) / 2);
        const left = new THREE.Mesh(new THREE.BoxGeometry(postW, wallHeight, thickness), wallMat);
        const right = new THREE.Mesh(new THREE.BoxGeometry(postW, wallHeight, thickness), wallMat);
        left.position.set(-(doorWidth / 2 + postW / 2), wallHeight / 2, apothem);
        right.position.set(doorWidth / 2 + postW / 2, wallHeight / 2, apothem);
        const lintelH = Math.max(0.22, wallHeight - doorHeight);
        const lintel = new THREE.Mesh(new THREE.BoxGeometry(doorWidth + 0.06, lintelH, thickness), wallMat);
        lintel.position.set(0, doorHeight + lintelH / 2, apothem);
        const frameL = new THREE.Mesh(new THREE.BoxGeometry(0.08, doorHeight, thickness + 0.03), trimMat);
        const frameR = frameL.clone();
        frameL.position.set(-doorWidth / 2, doorHeight / 2, apothem);
        frameR.position.set(doorWidth / 2, doorHeight / 2, apothem);
        const door = new THREE.Mesh(new THREE.BoxGeometry(doorWidth - 0.08, doorHeight - 0.06, 0.05), plankMat);
        door.position.set(0.02, doorHeight / 2 - 0.02, apothem + 0.02);
        door.rotation.y = -0.55;
        const knob = new THREE.Mesh(new THREE.SphereGeometry(0.035, 6, 6), lambert(0xe0c070));
        knob.position.set(0.28, doorHeight / 2, apothem + 0.12);
        const step = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.08, 0.34), stoneMat);
        step.position.set(0, 0.04, apothem + 0.28);
        markWall(left, 0);
        markWall(right, 0);
        markWall(lintel, 0);
        markWall(frameL, 0);
        markWall(frameR, 0);
        markWall(door, 0);
        markWall(knob, 0);
        group.add(step);
      } else {
        const wall = new THREE.Mesh(new THREE.BoxGeometry(faceWidth + 0.05, wallHeight, thickness), wallMat);
        wall.position.set(Math.sin(theta) * apothem, wallHeight / 2, Math.cos(theta) * apothem);
        wall.rotation.y = theta;
        markWall(wall, theta);
        const band = new THREE.Mesh(new THREE.BoxGeometry(faceWidth + 0.02, 0.08, thickness + 0.02), plankMat);
        band.position.set(Math.sin(theta) * apothem, 0.22, Math.cos(theta) * apothem);
        band.rotation.y = theta;
        markWall(band, theta);
        if (i !== 0) {
          const wx = Math.sin(theta) * (apothem + thickness / 2 + 0.02);
          const wz = Math.cos(theta) * (apothem + thickness / 2 + 0.02);
          const windowMesh = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.4, 0.05), lambert(0x9fd4ef));
          windowMesh.position.set(wx, 1.18, wz);
          windowMesh.rotation.y = theta;
          const frame = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.5, 0.04), trimMat);
          frame.position.set(wx, 1.18, wz);
          frame.rotation.y = theta;
          const box = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.1, 0.16), darkWood);
          box.position.set(
            Math.sin(theta) * (apothem + thickness / 2 + 0.12),
            0.9,
            Math.cos(theta) * (apothem + thickness / 2 + 0.12),
          );
          box.rotation.y = theta;
          markWall(windowMesh, theta);
          markWall(frame, theta);
          markWall(box, theta);
          for (let f = 0; f < 3; f += 1) {
            const bloom = new THREE.Mesh(
              new THREE.SphereGeometry(0.045, 5, 5),
              lambert([0xef6b86, 0xf0d36a, 0xf4f0e4][f]),
            );
            bloom.position.set(
              Math.sin(theta) * (apothem + thickness / 2 + 0.12) + Math.cos(theta) * (f - 1) * 0.12,
              1.0,
              Math.cos(theta) * (apothem + thickness / 2 + 0.12) - Math.sin(theta) * (f - 1) * 0.12,
            );
            markWall(bloom, theta);
          }
        }
      }
    }

    const roof = new THREE.Mesh(
      new THREE.ConeGeometry(roofRadius, roofHeight - roofBase, sides),
      lambert(0x8f4a36, { side: THREE.DoubleSide }),
    );
    roof.position.y = (roofBase + roofHeight) / 2;
    roof.rotation.y = Math.PI / sides;
    roof.name = 'cabin-roof';
    roof.userData.cabinPart = 'roof';
    const ridge = new THREE.Mesh(new THREE.SphereGeometry(0.12, 6, 6), lambert(0x6e3828));
    ridge.position.y = roofHeight - 0.02;
    ridge.userData.cabinPart = 'roof';
    const moss = new THREE.Mesh(new THREE.SphereGeometry(0.28, 6, 6), lambert(0x6f9a52));
    moss.scale.set(1.4, 0.35, 1);
    moss.position.set(0.7, roofBase + 0.28, 0.35);
    moss.userData.cabinPart = 'roof';
    const chimney = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.72, 0.28), stoneMat);
    chimney.position.set(-0.72, roofBase + 0.42, -0.18);
    chimney.userData.cabinPart = 'roof';
    const chimneyTop = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.08, 0.36), lambert(0x7d8684));
    chimneyTop.position.set(-0.72, roofBase + 0.8, -0.18);
    chimneyTop.userData.cabinPart = 'roof';
    const ceiling = new THREE.Mesh(
      new THREE.CylinderGeometry(apothem + 0.02, apothem + 0.02, 0.08, sides),
      lambert(0x7a4634, { side: THREE.DoubleSide }),
    );
    ceiling.position.y = roofBase - 0.02;
    ceiling.rotation.y = Math.PI / sides;
    ceiling.name = 'cabin-ceiling';
    ceiling.userData.cabinPart = 'roof';
    const beam = new THREE.Mesh(new THREE.BoxGeometry(apothem * 1.6, 0.08, 0.1), darkWood);
    beam.position.y = roofBase - 0.1;
    beam.userData.cabinPart = 'roof';
    const light = new THREE.PointLight(0xffd7a1, 0.95, 7.5, 2);
    light.position.y = 1.48;
    light.name = 'cabin-light';
    const lantern = new THREE.Mesh(new THREE.SphereGeometry(0.08, 6, 6), lambert(0xffe2a8));
    lantern.position.y = 1.52;
    lantern.name = 'cabin-lantern';
    group.add(roof, ridge, moss, chimney, chimneyTop, ceiling, beam, light, lantern);
  } else if (type === 'dock') {
    const plank = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.1, 2.4), lambert(0xc48a4a));
    plank.position.y = 0.12;
    group.add(plank);
  } else if (type === 'feeder') {
    const trough = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.22, 0.42), lambert(0xb07a4a));
    trough.position.y = 0.28;
    const seed = new THREE.Mesh(new THREE.SphereGeometry(0.12, 6, 6), lambert(0xef6b86));
    seed.position.y = 0.4;
    group.add(trough, seed);
  } else if (type === 'flowers') {
    const soil = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.6, 0.1, 8), lambert(0x6a4a32));
    soil.position.y = 0.05;
    group.add(soil);
    const palette = [0xef6b86, 0xf0d36a, 0xd9a0ef, 0xf4f0e4];
    for (let i = 0; i < 6; i += 1) {
      const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.28, 4), lambert(0x4f9a4a));
      const bloom = new THREE.Mesh(new THREE.SphereGeometry(0.08, 6, 6), lambert(palette[i % palette.length]));
      const a = (i / 6) * Math.PI * 2;
      stem.position.set(Math.cos(a) * 0.22, 0.2, Math.sin(a) * 0.22);
      bloom.position.set(Math.cos(a) * 0.22, 0.36, Math.sin(a) * 0.22);
      stem.userData.bloom = true;
      bloom.userData.bloom = true;
      group.add(stem, bloom);
    }
  } else if (type === 'seeds') {
    const soil = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.44, 0.08, 8), lambert(0x6a4a32));
    soil.position.y = 0.04;
    group.add(soil);
    for (let i = 0; i < 5; i += 1) {
      const seed = new THREE.Mesh(new THREE.SphereGeometry(0.045, 6, 6), lambert(0xc4a46a));
      const a = (i / 5) * Math.PI * 2 + 0.3;
      seed.position.set(Math.cos(a) * 0.16, 0.1, Math.sin(a) * 0.16);
      const sprout = new THREE.Mesh(new THREE.ConeGeometry(0.035, 0.12, 5), lambert(0x7cbc62));
      sprout.position.set(Math.cos(a) * 0.16, 0.16, Math.sin(a) * 0.16);
      group.add(seed, sprout);
    }
  } else if (type === 'chest') {
    const box = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.46, 0.52), lambert(0xb07a4a));
    box.position.y = 0.24;
    const lid = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.12, 0.54), lambert(0x8a5a34));
    lid.position.y = 0.52;
    lid.name = 'lid';
    group.add(box, lid);
  } else if (type === 'bed') {
    const frame = new THREE.Mesh(new THREE.BoxGeometry(1.16, 0.16, 1.92), lambert(0x8a5a34));
    frame.position.y = 0.16;
    const mattress = new THREE.Mesh(new THREE.BoxGeometry(1.04, 0.14, 1.78), lambert(0xf0e2c8));
    mattress.position.y = 0.3;
    const blanket = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.08, 1.12), lambert(0x6f9a62));
    blanket.position.set(0, 0.4, 0.28);
    const pillow = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.12, 0.32), lambert(0xf7f1e4));
    pillow.position.set(0, 0.42, -0.66);
    group.add(frame, mattress, blanket, pillow);
  }
  group.traverse((child) => {
    if (child.isMesh) {
      child.castShadow = true;
      child.receiveShadow = true;
    }
  });
  return group;
}

export function createHighlight() {
  const ring = new THREE.Mesh(
    new THREE.RingGeometry(0.55, 0.72, 20),
    new THREE.MeshBasicMaterial({ color: 0xf4ecd2, transparent: true, opacity: 0.85, side: THREE.DoubleSide }),
  );
  ring.rotation.x = -Math.PI / 2;
  ring.visible = false;
  return ring;
}

export function createGhost(type) {
  const ghost = createPlaceable(type);
  ghost.traverse((child) => {
    if (child.isMesh) {
      child.material = child.material.clone();
      child.material.transparent = true;
      child.material.opacity = 0.72;
      child.castShadow = false;
    }
  });
  ghost.userData.setValid = (ok) => {
    ghost.traverse((child) => {
      if (!child.isMesh || !child.material?.color) return;
      if (!child.userData.baseColor) child.userData.baseColor = child.material.color.getHex();
      child.material.color.setHex(ok ? 0x8dff9a : 0xff8a7a);
      child.material.opacity = ok ? 0.78 : 0.55;
    });
  };
  return ghost;
}

export function createFireflies(count = 58) {
  const positions = new Float32Array(count * 3);
  for (let i = 0; i < count; i += 1) {
    positions[i * 3] = (Math.random() - 0.5) * 84;
    positions[i * 3 + 1] = 0.8 + Math.random() * 2.4;
    positions[i * 3 + 2] = (Math.random() - 0.5) * 84;
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  const points = new THREE.Points(
    geometry,
    new THREE.PointsMaterial({ color: 0xf4e7a0, size: 0.16, transparent: true, opacity: 0.9 }),
  );
  points.userData.base = positions.slice();
  return points;
}

export function createEmojiSprite(text) {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  ctx.font = '84px serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 64, 70);
  const texture = new THREE.CanvasTexture(canvas);
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: texture, transparent: true, depthTest: false }));
  sprite.scale.set(0.9, 0.9, 0.9);
  sprite.position.y = 1.85;
  return sprite;
}
