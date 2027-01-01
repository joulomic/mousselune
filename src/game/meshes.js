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
  const geometry = new THREE.PlaneGeometry(112, 112, 72, 72);
  geometry.rotateX(-Math.PI / 2);
  const pos = geometry.attributes.position;
  const colors = [];
  const color = new THREE.Color();
  for (let i = 0; i < pos.count; i += 1) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    const y = terrainHeight(x, z);
    pos.setY(i, y);
    const moss = 0.42 + Math.sin(x * 0.3 + z * 0.2) * 0.05;
    color.setHSL(0.29, 0.38, moss);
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
  const mesh = new THREE.Mesh(
    new THREE.CircleGeometry(6.05, 28),
    new THREE.MeshLambertMaterial({
      color: 0x4f93b5,
      transparent: true,
      opacity: 0.58,
    }),
  );
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.set(15.5, WATER_Y, -11.5);
  return mesh;
}

export function createSky() {
  const mesh = new THREE.Mesh(
    new THREE.SphereGeometry(150, 20, 16),
    new THREE.MeshBasicMaterial({ color: 0x8eb4d4, side: THREE.BackSide }),
  );
  mesh.name = 'sky';
  return mesh;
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
  group.add(trunk, crown, crown2);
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

export function createCharacter({ tunic = 0x5b8f6a, hair = 0x3b2a22, skin = 0xf0c7a4 } = {}) {
  const group = new THREE.Group();
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.28, 0.42, 4, 8), lambert(tunic));
  body.position.y = 0.72;
  body.castShadow = true;
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.24, 10, 10), lambert(skin));
  head.position.y = 1.22;
  head.castShadow = true;
  const hairMesh = new THREE.Mesh(new THREE.SphereGeometry(0.25, 10, 8), lambert(hair));
  hairMesh.position.set(0, 1.3, -0.02);
  hairMesh.scale.set(1, 0.72, 1.05);
  const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.035, 6, 6), lambert(0x2a2420));
  const eyeR = eyeL.clone();
  eyeL.position.set(-0.08, 1.24, 0.2);
  eyeR.position.set(0.08, 1.24, 0.2);
  const armL = new THREE.Mesh(new THREE.CapsuleGeometry(0.07, 0.28, 3, 6), lambert(tunic));
  const armR = armL.clone();
  armL.position.set(-0.36, 0.78, 0);
  armR.position.set(0.36, 0.78, 0);
  const legL = new THREE.Mesh(new THREE.CapsuleGeometry(0.08, 0.22, 3, 6), lambert(0x3f4d62));
  const legR = legL.clone();
  legL.position.set(-0.12, 0.28, 0);
  legR.position.set(0.12, 0.28, 0);
  group.add(body, head, hairMesh, eyeL, eyeR, armL, armR, legL, legR);
  group.userData.legs = [legL, legR];
  group.userData.body = body;
  return group;
}

function addLegs(group, color, y, spread, length) {
  const positions = [
    [-spread, y, spread],
    [spread, y, spread],
    [-spread, y, -spread],
    [spread, y, -spread],
  ];
  for (const [x, ly, z] of positions) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, length, 5), lambert(color));
    leg.position.set(x, ly, z);
    group.add(leg);
  }
}

export function createRabbit() {
  const group = new THREE.Group();
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 8), lambert(0xefe4d4));
  body.scale.set(1.15, 0.9, 1.35);
  body.position.y = 0.24;
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 8), lambert(0xf4eadc));
  head.position.set(0, 0.34, 0.22);
  const earL = new THREE.Mesh(new THREE.CapsuleGeometry(0.035, 0.18, 3, 6), lambert(0xf0d0c4));
  const earR = earL.clone();
  earL.position.set(-0.06, 0.54, 0.2);
  earR.position.set(0.06, 0.54, 0.2);
  group.add(body, head, earL, earR);
  group.traverse((child) => {
    if (child.isMesh) child.castShadow = true;
  });
  return group;
}

export function createDeer() {
  const group = new THREE.Group();
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.22, 0.55, 4, 8), lambert(0xb07a4a));
  body.rotation.z = Math.PI / 2;
  body.position.y = 0.62;
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 8), lambert(0xc08958));
  head.position.set(0, 0.86, 0.42);
  const antlerL = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.28, 4), lambert(0xe8d7b0));
  const antlerR = antlerL.clone();
  antlerL.position.set(-0.08, 1.08, 0.4);
  antlerR.position.set(0.08, 1.08, 0.4);
  group.add(body, head, antlerL, antlerR);
  addLegs(group, 0x8a5a34, 0.28, 0.16, 0.5);
  group.traverse((child) => {
    if (child.isMesh) child.castShadow = true;
  });
  return group;
}

export function createBird() {
  const group = new THREE.Group();
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 8), lambert(0x6aa0d8));
  body.position.y = 0.16;
  const beak = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.1, 5), lambert(0xf0b24a));
  beak.rotation.x = Math.PI / 2;
  beak.position.set(0, 0.16, 0.14);
  group.add(body, beak);
  return group;
}

export function createFox() {
  const group = new THREE.Group();
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.16, 0.38, 4, 8), lambert(0xe07a3d));
  body.rotation.z = Math.PI / 2;
  body.position.y = 0.34;
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 8), lambert(0xe8884c));
  head.position.set(0, 0.42, 0.32);
  const earL = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.14, 5), lambert(0xc45b28));
  const earR = earL.clone();
  earL.position.set(-0.07, 0.56, 0.3);
  earR.position.set(0.07, 0.56, 0.3);
  const tail = new THREE.Mesh(new THREE.CapsuleGeometry(0.07, 0.22, 3, 6), lambert(0xf0c8a0));
  tail.rotation.x = 0.8;
  tail.position.set(0, 0.38, -0.34);
  group.add(body, head, earL, earR, tail);
  addLegs(group, 0xc45b28, 0.16, 0.1, 0.28);
  group.traverse((child) => {
    if (child.isMesh) child.castShadow = true;
  });
  return group;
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
    const wallMat = lambert(0xc9a06a);
    const trimMat = lambert(0x6a3e28);
    const floor = new THREE.Mesh(
      new THREE.CylinderGeometry(apothem + 0.01, apothem + 0.01, 0.07, sides),
      lambert(0xb88858),
    );
    floor.position.y = 0.035;
    floor.rotation.y = Math.PI / sides;
    floor.name = 'cabin-floor';
    group.add(floor);

    const markWall = (mesh, faceYaw) => {
      mesh.name = 'cabin-wall';
      mesh.userData.cabinPart = 'wall';
      mesh.userData.faceYaw = faceYaw;
      group.add(mesh);
    };

    for (let i = 0; i < sides; i += 1) {
      const theta = (i / sides) * Math.PI * 2;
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
        markWall(left, 0);
        markWall(right, 0);
        markWall(lintel, 0);
        markWall(frameL, 0);
        markWall(frameR, 0);
      } else {
        const wall = new THREE.Mesh(new THREE.BoxGeometry(faceWidth + 0.05, wallHeight, thickness), wallMat);
        wall.position.set(Math.sin(theta) * apothem, wallHeight / 2, Math.cos(theta) * apothem);
        wall.rotation.y = theta;
        markWall(wall, theta);
        if (i === 3) {
          const windowMesh = new THREE.Mesh(
            new THREE.BoxGeometry(0.46, 0.4, 0.05),
            lambert(0x9fd4ef),
          );
          windowMesh.position.set(
            Math.sin(theta) * (apothem + thickness / 2 + 0.02),
            1.18,
            Math.cos(theta) * (apothem + thickness / 2 + 0.02),
          );
          windowMesh.rotation.y = theta;
          markWall(windowMesh, theta);
        }
      }
    }

    const roof = new THREE.Mesh(
      new THREE.ConeGeometry(roofRadius, roofHeight - roofBase, sides),
      lambert(0x8a4e38, { side: THREE.DoubleSide }),
    );
    roof.position.y = (roofBase + roofHeight) / 2;
    roof.rotation.y = Math.PI / sides;
    roof.name = 'cabin-roof';
    roof.userData.cabinPart = 'roof';
    const ceiling = new THREE.Mesh(
      new THREE.CylinderGeometry(apothem + 0.02, apothem + 0.02, 0.08, sides),
      lambert(0x7a4634, { side: THREE.DoubleSide }),
    );
    ceiling.position.y = roofBase - 0.02;
    ceiling.rotation.y = Math.PI / sides;
    ceiling.name = 'cabin-ceiling';
    ceiling.userData.cabinPart = 'roof';
    const light = new THREE.PointLight(0xffd7a1, 0.9, 7.5, 2);
    light.position.y = 1.48;
    light.name = 'cabin-light';
    group.add(roof, ceiling, light);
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

export function createFireflies(count = 40) {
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
    new THREE.PointsMaterial({ color: 0xf4e7a0, size: 0.12, transparent: true, opacity: 0.9 }),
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
