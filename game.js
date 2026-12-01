import * as THREE from "./node_modules/three/build/three.module.js";

const canvas = document.getElementById("game");
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;

const scene = new THREE.Scene();
scene.background = new THREE.Color("#81bdd6");
scene.fog = new THREE.FogExp2("#a7cbd1", 0.00042);

const camera = new THREE.PerspectiveCamera(52, innerWidth / innerHeight, 0.1, 3000);
camera.position.set(0, 14, 18);

const hemi = new THREE.HemisphereLight("#dffaff", "#58704a", 2.2);
scene.add(hemi);
const sun = new THREE.DirectionalLight("#fff2cb", 3.4);
sun.position.set(-180, 260, -120);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.camera.left = -260;
sun.shadow.camera.right = 260;
sun.shadow.camera.top = 260;
sun.shadow.camera.bottom = -260;
scene.add(sun);

function terrainHeight(x, z) {
  return (
    Math.sin(x * 0.009) * 2.8 +
    Math.cos(z * 0.011) * 2.4 +
    Math.sin((x + z) * 0.004) * 4
  );
}

const terrainGeometry = new THREE.PlaneGeometry(2400, 2400, 180, 180);
terrainGeometry.rotateX(-Math.PI / 2);
const positions = terrainGeometry.attributes.position;
for (let i = 0; i < positions.count; i++) {
  const x = positions.getX(i);
  const z = positions.getZ(i);
  positions.setY(i, terrainHeight(x, z));
}
terrainGeometry.computeVertexNormals();
const terrain = new THREE.Mesh(
  terrainGeometry,
  new THREE.MeshStandardMaterial({ color: "#88bd78", roughness: 0.95 })
);
terrain.receiveShadow = true;
scene.add(terrain);

// Curving stone road across the valley
const roadPoints = [
  new THREE.Vector3(-1100, 4, 780),
  new THREE.Vector3(-600, 3, 400),
  new THREE.Vector3(-300, 3, -80),
  new THREE.Vector3(120, 3, -180),
  new THREE.Vector3(600, 4, -500),
  new THREE.Vector3(1050, 5, -760)
];
const roadCurve = new THREE.CatmullRomCurve3(roadPoints);
const roadGeometry = new THREE.BufferGeometry();
const roadVertices = [];
const roadIndices = [];
for (let i = 0; i <= 180; i++) {
  const t = i / 180;
  const point = roadCurve.getPoint(t);
  const tangent = roadCurve.getTangent(t).normalize();
  const perpendicular = new THREE.Vector3(-tangent.z, 0, tangent.x).normalize();
  for (const side of [-1, 1]) {
    const x = point.x + perpendicular.x * 48 * side;
    const z = point.z + perpendicular.z * 48 * side;
    roadVertices.push(x, terrainHeight(x, z) + 0.8, z);
  }
  if (i < 180) {
    const a = i * 2;
    roadIndices.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
  }
}
roadGeometry.setAttribute("position", new THREE.Float32BufferAttribute(roadVertices, 3));
roadGeometry.setIndex(roadIndices);
roadGeometry.computeVertexNormals();
const road = new THREE.Mesh(
  roadGeometry,
  new THREE.MeshStandardMaterial({ color: "#cabb99", roughness: 1 })
);
road.position.y = 0.4;
road.receiveShadow = true;
scene.add(road);

function seeded(seed) {
  const x = Math.sin(seed * 12.9898) * 43758.5453;
  return x - Math.floor(x);
}

const treeMaterial = new THREE.MeshStandardMaterial({ color: "#4f8b55", roughness: 0.9 });
const trunkMaterial = new THREE.MeshStandardMaterial({ color: "#75634b", roughness: 1 });
for (let i = 0; i < 150; i++) {
  let x = (seeded(i * 7) * 2 - 1) * 1150;
  let z = (seeded(i * 13) * 2 - 1) * 1150;
  if (Math.abs(x) < 180 && Math.abs(z) < 180) continue;
  const y = terrainHeight(x, z);
  const scale = 0.7 + seeded(i * 19) * 0.9;
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(2.2 * scale, 3.2 * scale, 16 * scale, 7), trunkMaterial);
  trunk.position.set(x, y + 8 * scale, z);
  trunk.castShadow = true;
  scene.add(trunk);

  const crown = new THREE.Mesh(new THREE.ConeGeometry(17 * scale, 38 * scale, 9), treeMaterial);
  crown.position.set(x, y + 28 * scale, z);
  crown.castShadow = true;
  scene.add(crown);
  const crown2 = new THREE.Mesh(new THREE.ConeGeometry(13 * scale, 29 * scale, 9), treeMaterial);
  crown2.position.set(x, y + 43 * scale, z);
  crown2.castShadow = true;
  scene.add(crown2);
}

// Windmills
function makeWindmill(x, z) {
  const y = terrainHeight(x, z);
  const group = new THREE.Group();
  const base = new THREE.Mesh(
    new THREE.CylinderGeometry(9, 13, 42, 12),
    new THREE.MeshStandardMaterial({ color: "#ddd6bd", roughness: 0.85 })
  );
  base.position.y = 21;
  base.castShadow = true;
  group.add(base);
  const hub = new THREE.Group();
  hub.position.set(0, 44, 8);
  const hubMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(3, 3, 3, 8),
    new THREE.MeshStandardMaterial({ color: "#9b7955" })
  );
  hubMesh.rotation.x = Math.PI / 2;
  hub.add(hubMesh);
  for (let i = 0; i < 4; i++) {
    const blade = new THREE.Mesh(
      new THREE.BoxGeometry(3, 29, 1),
      new THREE.MeshStandardMaterial({ color: "#efe9d3", side: THREE.DoubleSide })
    );
    blade.position.y = 17;
    blade.rotation.z = i * Math.PI / 2;
    blade.rotation.x = 0;
    hub.add(blade);
  }
  group.add(hub);
  group.position.set(x, y, z);
  scene.add(group);
  return hub;
}
const windmillHubs = [
  makeWindmill(-760, 120),
  makeWindmill(860, -260),
  makeWindmill(520, 680)
];

// Clouds
const cloudMaterial = new THREE.MeshBasicMaterial({ color: "#ffffff", transparent: true, opacity: 0.42 });
for (let i = 0; i < 12; i++) {
  const cloud = new THREE.Group();
  for (let j = 0; j < 4; j++) {
    const puff = new THREE.Mesh(new THREE.SphereGeometry(24 + j * 3, 12, 8), cloudMaterial);
    puff.position.set(j * 25 - 35, j % 2 * 5, 0);
    cloud.add(puff);
  }
  cloud.position.set((seeded(i * 11) - 0.5) * 1900, 180 + seeded(i * 17) * 90, (seeded(i * 21) - 0.5) * 1900);
  scene.add(cloud);
}

// Player
const player = new THREE.Group();
const playerRig = new THREE.Group();
player.add(playerRig);
const characterMaterials = {
  skin: new THREE.MeshStandardMaterial({ color: "#f0cbaa", roughness: 0.82 }),
  hair: new THREE.MeshStandardMaterial({ color: "#56445f", roughness: 0.76 }),
  hairLight: new THREE.MeshStandardMaterial({ color: "#80627d", roughness: 0.8 }),
  coat: new THREE.MeshStandardMaterial({ color: "#e8e4d3", roughness: 0.82 }),
  blue: new THREE.MeshStandardMaterial({ color: "#4b8fa6", roughness: 0.76 }),
  blueLight: new THREE.MeshStandardMaterial({ color: "#78bdc8", roughness: 0.72 }),
  deepBlue: new THREE.MeshStandardMaterial({ color: "#315f78", roughness: 0.72 }),
  coral: new THREE.MeshStandardMaterial({ color: "#d58d83", roughness: 0.68 }),
  gold: new THREE.MeshStandardMaterial({ color: "#e6bc69", metalness: 0.45, roughness: 0.38 }),
  leather: new THREE.MeshStandardMaterial({ color: "#624d50", roughness: 0.9 }),
  eye: new THREE.MeshStandardMaterial({ color: "#47384f", roughness: 0.42 }),
  white: new THREE.MeshStandardMaterial({ color: "#fff8e6", roughness: 0.45 }),
  crystal: new THREE.MeshStandardMaterial({ color: "#9df4f1", emissive: "#56c9ce", emissiveIntensity: 0.6, roughness: 0.2 })
};
function characterPart(parent, geometry, material, position, rotation = null) {
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.set(...position);
  if (rotation) mesh.rotation.set(...rotation);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

// Layered coat and cape
characterPart(playerRig, new THREE.CylinderGeometry(3.2, 8.5, 18, 9), characterMaterials.blue, [0, 17, -2]);
characterPart(playerRig, new THREE.CapsuleGeometry(5.2, 8, 5, 10), characterMaterials.coat, [0, 26, 0]);
characterPart(playerRig, new THREE.CylinderGeometry(4.4, 8.8, 2, 9), characterMaterials.gold, [0, 8.5, -2]);
characterPart(playerRig, new THREE.CylinderGeometry(4.8, 4.8, 1.2, 12), characterMaterials.leather, [0, 20, 0]);
characterPart(playerRig, new THREE.BoxGeometry(2.4, 2.4, 1.2), characterMaterials.gold, [0, 20, 4.8]);
characterPart(playerRig, new THREE.CapsuleGeometry(1.2, 8, 4, 8), characterMaterials.deepBlue, [0, 26, 5]);
for (const y of [22.5, 25.5, 28.5]) {
  characterPart(playerRig, new THREE.SphereGeometry(0.65, 8, 6), characterMaterials.gold, [0, y, 5.9]);
}
const scarf = characterPart(playerRig, new THREE.TorusGeometry(4.1, 1.15, 8, 16), characterMaterials.coral, [0, 32, 0]);
scarf.rotation.x = Math.PI / 2;
const scarfTail = new THREE.Group();
scarfTail.position.set(0, 32, -4.5);
playerRig.add(scarfTail);
characterPart(scarfTail, new THREE.BoxGeometry(4, 14, 1.1), characterMaterials.coral, [0, -6.5, -1.5], [0.24, 0, 0]);
characterPart(scarfTail, new THREE.ConeGeometry(2.1, 4, 4), characterMaterials.coral, [0, -15.2, -1.5], [0, 0, Math.PI]);
const cape = new THREE.Group();
cape.position.set(0, 29, -3.4);
playerRig.add(cape);
characterPart(cape, new THREE.CylinderGeometry(2.6, 9, 23, 8), characterMaterials.blue, [0, -11, -1]);
characterPart(cape, new THREE.ConeGeometry(9, 7, 8), characterMaterials.blueLight, [0, -23, -1]);
characterPart(cape, new THREE.BoxGeometry(0.8, 17, 0.6), characterMaterials.gold, [0, -11, 8.2]);

// Arms, cuffs, and gloves
const leftArm = new THREE.Group();
leftArm.position.set(-5.4, 29, 0);
playerRig.add(leftArm);
const rightArm = new THREE.Group();
rightArm.position.set(5.4, 29, 0);
playerRig.add(rightArm);
for (const [arm, sign] of [[leftArm, -1], [rightArm, 1]]) {
  const shoulder = characterPart(arm, new THREE.SphereGeometry(3, 10, 8), sign < 0 ? characterMaterials.blue : characterMaterials.deepBlue, [sign * 0.4, -1.1, 0]);
  shoulder.scale.set(1.15, 0.72, 1.1);
  characterPart(arm, new THREE.SphereGeometry(1.5, 8, 6), characterMaterials.gold, [sign * 1.2, -1.1, 1.9]);
  characterPart(arm, new THREE.CapsuleGeometry(2.1, 6, 4, 8), characterMaterials.coat, [sign * 0.7, -4.8, 0], [0, 0, -sign * 0.08]);
  characterPart(arm, new THREE.CylinderGeometry(1.8, 1.9, 2, 8), characterMaterials.blueLight, [sign * 0.7, -8.5, 0]);
  characterPart(arm, new THREE.TorusGeometry(1.8, 0.35, 6, 10), characterMaterials.gold, [sign * 0.7, -8.4, 0]);
  characterPart(arm, new THREE.SphereGeometry(1.9, 9, 7), characterMaterials.leather, [sign * 0.7, -10.3, 0.4]);
}
characterPart(playerRig, new THREE.SphereGeometry(6.3, 10, 7), characterMaterials.blueLight, [0, 30, -0.5], [0, 0, Math.PI]);
characterPart(playerRig, new THREE.SphereGeometry(1.2, 8, 6), characterMaterials.gold, [0, 29, 5.3]);
characterPart(playerRig, new THREE.OctahedronGeometry(1.8, 0), characterMaterials.crystal, [0, 27.1, 6.3]);

// Articulated legs and boots
const leftLeg = new THREE.Group();
leftLeg.position.set(-2.6, 12, 0);
playerRig.add(leftLeg);
const rightLeg = new THREE.Group();
rightLeg.position.set(2.6, 12, 0);
playerRig.add(rightLeg);
for (const leg of [leftLeg, rightLeg]) {
  characterPart(leg, new THREE.CapsuleGeometry(1.9, 7, 4, 8), characterMaterials.coat, [0, -3.5, 0]);
  characterPart(leg, new THREE.CylinderGeometry(2.2, 2.1, 2.5, 8), characterMaterials.leather, [0, -8.3, 0]);
  characterPart(leg, new THREE.CapsuleGeometry(2, 2.5, 3, 7), characterMaterials.leather, [0, -10.2, 1.3], [0.2, 0, 0]);
  characterPart(leg, new THREE.BoxGeometry(4.4, 0.8, 4.8), characterMaterials.gold, [0, -11.2, 1]);
  characterPart(leg, new THREE.BoxGeometry(2.2, 1.1, 0.7), characterMaterials.blueLight, [0, -8.3, 2.05]);
}

// Face, eyes, fringe, and long side locks
characterPart(playerRig, new THREE.CylinderGeometry(1.8, 2, 3.2, 8), characterMaterials.skin, [0, 34, 0]);
const head = new THREE.Group();
head.position.set(0, 40, 0);
playerRig.add(head);
characterPart(head, new THREE.SphereGeometry(5.3, 16, 12), characterMaterials.skin, [0, 0, 0]);
characterPart(head, new THREE.SphereGeometry(5.6, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.44), characterMaterials.hair, [0, 1.8, -0.1]);
characterPart(head, new THREE.SphereGeometry(2.7, 10, 7), characterMaterials.hairLight, [0, 3.9, 3]);
for (const side of [-1, 1]) {
  characterPart(head, new THREE.SphereGeometry(1.25, 8, 6), characterMaterials.skin, [side * 5, -0.3, -0.3]);
  characterPart(head, new THREE.SphereGeometry(0.65, 8, 6), characterMaterials.white, [side * 2.05, -0.65, 4.62]);
  characterPart(head, new THREE.SphereGeometry(0.38, 8, 6), characterMaterials.eye, [side * 2.05, -0.68, 5.12]);
  characterPart(head, new THREE.SphereGeometry(0.13, 6, 5), characterMaterials.white, [side * 2.15, -0.48, 5.38]);
  const brow = characterPart(head, new THREE.CapsuleGeometry(0.28, 1.2, 3, 6), characterMaterials.hair, [side * 2.05, 0.45, 4.95]);
  brow.rotation.z = side * 0.15;
  const lock = characterPart(head, new THREE.CapsuleGeometry(1.25, 6, 4, 8), side < 0 ? characterMaterials.hairLight : characterMaterials.hair, [side * 4.1, -3.2, 0.5]);
  lock.rotation.z = side * -0.12;
}
characterPart(head, new THREE.ConeGeometry(1.3, 3.4, 5), characterMaterials.hairLight, [-1.6, 4.2, 2.2], [0.1, 0, -0.35]);
characterPart(head, new THREE.ConeGeometry(1.5, 3.8, 5), characterMaterials.hair, [1.4, 4, 2.3], [0.1, 0, 0.32]);
characterPart(head, new THREE.ConeGeometry(1.3, 3.7, 5), characterMaterials.hairLight, [0, 1.5, 4.7], [0.1, 0, Math.PI]);
const smileCurve = new THREE.CatmullRomCurve3([
  new THREE.Vector3(-0.75, -2.4, 4.95),
  new THREE.Vector3(0, -2.75, 5.18),
  new THREE.Vector3(0.75, -2.4, 4.95)
]);
characterPart(head, new THREE.TubeGeometry(smileCurve, 8, 0.12, 5, false), characterMaterials.coral, [0, 0, 0]);
const ponytail = new THREE.Group();
ponytail.position.set(0, -2, -4);
head.add(ponytail);
characterPart(ponytail, new THREE.CapsuleGeometry(2.2, 7, 4, 8), characterMaterials.hair, [0, -5.2, -0.5], [0.42, 0, 0]);
characterPart(ponytail, new THREE.ConeGeometry(1.7, 7, 7), characterMaterials.hairLight, [0, -11.5, -1], [0.42, 0, 0]);
const hairTie = characterPart(ponytail, new THREE.TorusGeometry(2.2, 0.55, 6, 10), characterMaterials.gold, [0, -0.4, -0.4]);
hairTie.rotation.x = Math.PI / 2;

scene.add(player);

const playerState = { x: 0, z: 0, angle: 0, hp: 100, stamina: 100, collected: 0 };
const characterMotion = { phase: 0 };

const playerShadow = new THREE.Mesh(
  new THREE.CircleGeometry(11, 24),
  new THREE.MeshBasicMaterial({ color: "#344b52", transparent: true, opacity: 0.32, depthWrite: false })
);
playerShadow.rotation.x = -Math.PI / 2;
playerShadow.renderOrder = 2;
scene.add(playerShadow);

function makeCrystal(x, z) {
  const group = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({
    color: "#82edf2", emissive: "#49bcc3", emissiveIntensity: 0.8,
    roughness: 0.15, metalness: 0.15
  });
  for (let i = 0; i < 5; i++) {
    const shard = new THREE.Mesh(new THREE.ConeGeometry(5, 28, 6), mat);
    shard.position.set(Math.cos(i * 1.256) * 5, 14 + (i % 2) * 5, Math.sin(i * 1.256) * 5);
    shard.rotation.z = (i - 2) * 0.12;
    group.add(shard);
  }
  const y = terrainHeight(x, z);
  group.position.set(x, y, z);
  group.userData.collected = false;
  scene.add(group);
  return group;
}
const crystals = [
  makeCrystal(-620, -390), makeCrystal(-180, -700), makeCrystal(480, -520),
  makeCrystal(760, 180), makeCrystal(230, 620)
];

function makeNpc() {
  const group = new THREE.Group();
  const dress = new THREE.Mesh(
    new THREE.CylinderGeometry(7, 11, 25, 8),
    new THREE.MeshStandardMaterial({ color: "#79a8b8" })
  );
  dress.position.y = 12;
  group.add(dress);
  const head = new THREE.Mesh(
    new THREE.SphereGeometry(6, 12, 8),
    new THREE.MeshStandardMaterial({ color: "#efd5ae" })
  );
  head.position.y = 29;
  group.add(head);
  group.position.set(-120, terrainHeight(-120, -40), -40);
  scene.add(group);
  return group;
}
const npc = makeNpc();

const enemies = [];
function makeEnemy(i) {
  const angle = i * 2.399 + seeded(i) * 2;
  const radius = 280 + seeded(i + 30) * 900;
  const group = new THREE.Group();
  const material = new THREE.MeshStandardMaterial({ color: "#686981", roughness: 0.75 });
  const core = new THREE.Mesh(new THREE.SphereGeometry(11, 10, 8), material);
  core.position.y = 13;
  core.castShadow = true;
  group.add(core);
  const crystal = new THREE.Mesh(
    new THREE.ConeGeometry(5, 18, 5),
    new THREE.MeshStandardMaterial({ color: "#ace9ec", emissive: "#82cfd7", emissiveIntensity: 0.5 })
  );
  crystal.position.y = 31;
  group.add(crystal);
  const x = Math.cos(angle) * radius;
  const z = Math.sin(angle) * radius;
  group.position.set(x, terrainHeight(x, z), z);
  group.userData.hp = 3;
  scene.add(group);
  enemies.push(group);
}
for (let i = 0; i < 18; i++) makeEnemy(i);

const keys = {};
let running = false;
let inputMode = "keyboard";
const touchMove = { x: 0, z: 0 };
let attackTime = 0;
let skillTime = 0;
let invincible = 0;
const clock = new THREE.Clock();
const cameraOrbit = { yaw: 0, pitch: 0.55, distance: 148, dragging: false, lastX: 0, lastY: 0 };
const cameraPointers = new Map();
let pinchDistance = null;

function startGame() {
  document.getElementById("start").classList.add("hidden");
  running = true;
  showToast("風の高原へようこそ");
}

function updatePlayer(dt) {
  let dx = 0, dz = 0;
  if (inputMode === "touch") {
    dx = touchMove.x;
    dz = touchMove.z;
  } else {
    if (keys.w || keys.arrowup) dz -= 1;
    if (keys.s || keys.arrowdown) dz += 1;
    if (keys.a || keys.arrowleft) dx -= 1;
    if (keys.d || keys.arrowright) dx += 1;
  }
  const inputX = dx;
  const inputZ = dz;
  const cosYaw = Math.cos(cameraOrbit.yaw);
  const sinYaw = Math.sin(cameraOrbit.yaw);
  dx = inputX * cosYaw + inputZ * sinYaw;
  dz = -inputX * sinYaw + inputZ * cosYaw;
  const magnitude = Math.hypot(dx, dz);
  const strength = Math.min(1, magnitude);
  const moving = strength > 0.08;
  if (moving) {
    dx /= magnitude;
    dz /= magnitude;
    const dashing = keys.shift && playerState.stamina > 2;
    const speed = (dashing ? 58 : 36) * strength;
    if (dashing) playerState.stamina = Math.max(0, playerState.stamina - dt * 24);
    playerState.x += dx * speed * dt;
    playerState.z += dz * speed * dt;
    playerState.angle = Math.atan2(dx, dz);
  } else {
    playerState.stamina = Math.min(100, playerState.stamina + dt * 18);
  }
  playerState.x = THREE.MathUtils.clamp(playerState.x, -1160, 1160);
  playerState.z = THREE.MathUtils.clamp(playerState.z, -1160, 1160);
  const y = terrainHeight(playerState.x, playerState.z);
  player.position.set(playerState.x, y, playerState.z);
  player.rotation.y = playerState.angle;
  if (moving) characterMotion.phase += dt * (keys.shift ? 13 : 8) * strength;
  const stride = moving ? Math.sin(characterMotion.phase) * 0.62 * strength : 0;
  leftLeg.rotation.x = stride;
  rightLeg.rotation.x = -stride;
  leftArm.rotation.x = -stride * 0.8;
  rightArm.rotation.x = stride * 0.8;
  playerRig.position.y = moving
    ? Math.abs(Math.sin(characterMotion.phase * 2)) * strength * 0.8
    : Math.sin(clock.elapsedTime * 1.8) * 0.25;
  cape.rotation.x = moving ? -0.06 + Math.abs(stride) * 0.12 : Math.sin(clock.elapsedTime * 1.4) * 0.035;
  scarfTail.rotation.x = moving ? 0.18 + Math.abs(stride) * 0.16 : Math.sin(clock.elapsedTime * 1.7) * 0.035;
  scarfTail.rotation.z = Math.sin(characterMotion.phase * 0.5) * 0.08;
  ponytail.rotation.x = moving ? -0.08 - Math.abs(stride) * 0.12 : Math.sin(clock.elapsedTime * 1.5) * 0.025;
  ponytail.rotation.z = moving ? Math.sin(characterMotion.phase) * 0.1 : Math.sin(clock.elapsedTime) * 0.025;
  head.rotation.y = Math.sin(clock.elapsedTime * 0.7) * 0.025;
  head.rotation.x = moving ? -Math.abs(stride) * 0.05 : Math.sin(clock.elapsedTime * 1.3) * 0.025;
  playerShadow.position.set(playerState.x, y + 0.18, playerState.z);

  attackTime = Math.max(0, attackTime - dt);
  skillTime = Math.max(0, skillTime - dt);
  invincible = Math.max(0, invincible - dt);

  crystals.forEach((crystal) => {
    if (!crystal.userData.collected) {
      crystal.rotation.y += dt * 0.8;
      crystal.position.y = terrainHeight(crystal.position.x, crystal.position.z) + 4 + Math.sin(clock.elapsedTime * 2 + crystal.position.x) * 3;
      if (crystal.position.distanceTo(player.position) < 18) {
        crystal.userData.collected = true;
        crystal.visible = false;
        playerState.collected++;
        showToast(`星のしずくを獲得　${playerState.collected} / 5`);
        document.getElementById("questProgress").textContent = `しずく ${playerState.collected} / 5`;
        if (playerState.collected === 5) {
          document.getElementById("questTitle").textContent = "風の祠を目指せ";
          showToast("クエスト達成！　風の祠へ向かおう");
        }
      }
    }
  });

  enemies.forEach((enemy) => {
    if (enemy.userData.hp <= 0) return;
    const dx = playerState.x - enemy.position.x;
    const dz = playerState.z - enemy.position.z;
    const distance = Math.hypot(dx, dz);
    if (distance < 190 && distance > 24) {
      enemy.position.x += dx / distance * dt * 7;
      enemy.position.z += dz / distance * dt * 7;
      enemy.position.y = terrainHeight(enemy.position.x, enemy.position.z);
    }
    if (distance < 28 && invincible <= 0) {
      playerState.hp = Math.max(0, playerState.hp - 12);
      invincible = 1;
      showToast("ダメージを受けた");
    }
  });

  document.getElementById("hpBar").style.width = playerState.hp + "%";
  document.getElementById("staminaBar").style.width = playerState.stamina + "%";

  let region = "風の高原";
  if (playerState.x > 400 && playerState.z < -400) region = "星降る丘";
  else if (playerState.x > 500 && playerState.z > 400) region = "緑風の谷";
  else if (playerState.x < -500 && playerState.z > 250) region = "古代の森";
  document.getElementById("region").textContent = region;

  const interaction = document.getElementById("interaction");
  interaction.classList.toggle("show", player.position.distanceTo(npc.position) < 55);
}

function attack() {
  if (!running || attackTime > 0.1) return;
  attackTime = 0.5;
  enemies.forEach((enemy) => {
    if (enemy.userData.hp <= 0) return;
    const dx = enemy.position.x - player.position.x;
    const dz = enemy.position.z - player.position.z;
    const distance = Math.hypot(dx, dz);
    const targetAngle = Math.atan2(dx, dz);
    const angleDiff = Math.abs(Math.atan2(Math.sin(targetAngle - playerState.angle), Math.cos(targetAngle - playerState.angle)));
    if (distance < 42 && angleDiff < 1.5) {
      enemy.userData.hp--;
      enemy.scale.setScalar(enemy.userData.hp <= 0 ? 0.01 : 1);
      if (enemy.userData.hp <= 0) showToast("敵を倒した");
    }
  });
}

function skill() {
  if (!running || skillTime > 0.2) return;
  skillTime = 1.2;
  enemies.forEach((enemy) => {
    if (enemy.userData.hp <= 0) return;
    if (enemy.position.distanceTo(player.position) < 90) {
      enemy.userData.hp -= 2;
      enemy.scale.setScalar(enemy.userData.hp <= 0 ? 0.01 : 1);
      if (enemy.userData.hp <= 0) showToast("敵を倒した");
    }
  });
  showToast("風の旋律");
}

function drawMinimap() {
  const mini = document.getElementById("minimap");
  const mctx = mini.getContext("2d");
  const size = 180;
  mctx.clearRect(0, 0, size, size);
  mctx.save();
  mctx.beginPath(); mctx.arc(90, 90, 84, 0, Math.PI * 2); mctx.clip();
  mctx.fillStyle = "rgba(104,168,150,.72)"; mctx.fillRect(0, 0, size, size);
  mctx.strokeStyle = "rgba(220,215,178,.7)"; mctx.lineWidth = 10;
  mctx.beginPath(); mctx.moveTo(10, 150); mctx.bezierCurveTo(55, 110, 75, 75, 105, 60); mctx.bezierCurveTo(125, 46, 145, 20, 170, 10); mctx.stroke();
  crystals.forEach((crystal) => {
    if (crystal.userData.collected) return;
    const x = 90 + (crystal.position.x - playerState.x) / 12;
    const z = 90 + (crystal.position.z - playerState.z) / 12;
    if (Math.hypot(x - 90, z - 90) < 75) {
      mctx.fillStyle = "#baffff"; mctx.beginPath(); mctx.arc(x, z, 4, 0, Math.PI * 2); mctx.fill();
    }
  });
  mctx.save(); mctx.translate(90, 90); mctx.rotate(-playerState.angle);
  mctx.fillStyle = "#fff"; mctx.beginPath(); mctx.moveTo(0, -8); mctx.lineTo(6, 7); mctx.lineTo(0, 4); mctx.lineTo(-6, 7); mctx.closePath(); mctx.fill();
  mctx.restore(); mctx.restore();
  mctx.strokeStyle = "rgba(255,255,255,.55)"; mctx.lineWidth = 2;
  mctx.beginPath(); mctx.arc(90, 90, 85, 0, Math.PI * 2); mctx.stroke();
}

function updateCamera(dt) {
  const target = player.position.clone();
  const horizontalDistance = cameraOrbit.distance * Math.cos(cameraOrbit.pitch);
  const desired = target.clone().add(new THREE.Vector3(
    Math.sin(cameraOrbit.yaw) * horizontalDistance,
    cameraOrbit.distance * Math.sin(cameraOrbit.pitch),
    Math.cos(cameraOrbit.yaw) * horizontalDistance
  ));
  camera.position.lerp(desired, 1 - Math.pow(0.025, dt));
  camera.lookAt(target.x, target.y + 7, target.z);
}

function setInputMode(mode) {
  inputMode = mode;
  for (const key of Object.keys(keys)) keys[key] = false;
  touchMove.x = 0;
  touchMove.z = 0;
  stickPointerId = null;
  stickKnob.style.transform = "translate(0, 0)";
  document.body.classList.toggle("touch-mode", mode === "touch");
  const button = document.getElementById("inputModeBtn");
  button.textContent = mode === "touch" ? "操作: タッチ (V)" : "操作: キーボード (V)";
  button.setAttribute("aria-pressed", String(mode === "touch"));
  document.getElementById("attackBtn").textContent = mode === "touch" ? "攻撃" : "Z";
  document.getElementById("skillBtn").textContent = mode === "touch" ? "スキル" : "X";
  document.getElementById("dashBtn").textContent = mode === "touch" ? "ダッシュ" : "Shift";
  document.getElementById("interactBtn").textContent = mode === "touch" ? "会話" : "E";
}

function interact() {
  if (player.position.distanceTo(npc.position) < 55) {
    showToast("星巡りの少女：「風が囁いているわ。丘の上で耳をすませて」");
  }
}

function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), 0.033);
  if (running) updatePlayer(dt);
  windmillHubs.forEach((hub) => hub.rotation.z -= dt * 0.7);
  updateCamera(dt);
  drawMinimap();
  renderer.render(scene, camera);
}
animate();

addEventListener("resize", () => {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
});
canvas.addEventListener("contextmenu", (event) => event.preventDefault());
canvas.addEventListener("pointerdown", (event) => {
  const isTouchCamera = inputMode === "touch" && event.pointerType === "touch";
  if (isTouchCamera) {
    cameraPointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
    canvas.setPointerCapture(event.pointerId);
    if (cameraPointers.size === 2) {
      const [a, b] = cameraPointers.values();
      pinchDistance = Math.hypot(a.x - b.x, a.y - b.y);
      cameraOrbit.dragging = false;
    } else {
      cameraOrbit.dragging = true;
      cameraOrbit.lastX = event.clientX;
      cameraOrbit.lastY = event.clientY;
    }
    event.preventDefault();
    return;
  }
  if (event.button !== 2) return;
  cameraOrbit.dragging = true;
  cameraOrbit.lastX = event.clientX;
  cameraOrbit.lastY = event.clientY;
  event.preventDefault();
  canvas.setPointerCapture(event.pointerId);
});
canvas.addEventListener("pointermove", (event) => {
  if (cameraPointers.has(event.pointerId)) {
    cameraPointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
    if (cameraPointers.size >= 2) {
      const [a, b] = cameraPointers.values();
      const distance = Math.hypot(a.x - b.x, a.y - b.y);
      if (pinchDistance !== null) {
        cameraOrbit.distance = THREE.MathUtils.clamp(cameraOrbit.distance + (pinchDistance - distance) * 0.2, 35, 260);
      }
      pinchDistance = distance;
      return;
    }
  }
  if (!cameraOrbit.dragging) return;
  const dx = event.clientX - cameraOrbit.lastX;
  const dy = event.clientY - cameraOrbit.lastY;
  cameraOrbit.lastX = event.clientX;
  cameraOrbit.lastY = event.clientY;
  cameraOrbit.yaw -= dx * 0.005;
  cameraOrbit.pitch = THREE.MathUtils.clamp(cameraOrbit.pitch + dy * 0.004, 0.12, 1.15);
});
function releaseCameraPointer(event) {
  cameraPointers.delete(event.pointerId);
  pinchDistance = null;
  if (cameraPointers.size === 1) {
    const [pointer] = cameraPointers.values();
    cameraOrbit.lastX = pointer.x;
    cameraOrbit.lastY = pointer.y;
    cameraOrbit.dragging = true;
  } else {
    cameraOrbit.dragging = false;
  }
}
canvas.addEventListener("pointerup", releaseCameraPointer);
canvas.addEventListener("pointercancel", releaseCameraPointer);
canvas.addEventListener("wheel", (event) => {
  event.preventDefault();
  cameraOrbit.distance = THREE.MathUtils.clamp(cameraOrbit.distance + event.deltaY * 0.12, 35, 260);
}, { passive: false });
addEventListener("keydown", (event) => {
  const key = event.key.toLowerCase();
  if (key === "v" && !event.repeat) {
    event.preventDefault();
    setInputMode(inputMode === "keyboard" ? "touch" : "keyboard");
    return;
  }
  if (inputMode !== "keyboard") return;
  keys[key] = true;
  if (["w", "a", "s", "d", "arrowup", "arrowleft", "arrowdown", "arrowright", "shift"].includes(key)) {
    event.preventDefault();
    if (!running) startGame();
  }
  if (key === "z") attack();
  if (key === "x") skill();
  if (key === "e") interact();
});
addEventListener("keyup", (event) => {
  if (inputMode === "keyboard") keys[event.key.toLowerCase()] = false;
});
document.getElementById("inputModeBtn").addEventListener("click", () => {
  setInputMode(inputMode === "keyboard" ? "touch" : "keyboard");
});
document.getElementById("attackBtn").addEventListener("pointerdown", () => {
  if (inputMode === "touch") attack();
});
document.getElementById("skillBtn").addEventListener("pointerdown", () => {
  if (inputMode === "touch") skill();
});
document.getElementById("dashBtn").addEventListener("pointerdown", (event) => {
  if (inputMode !== "touch") return;
  event.preventDefault();
  keys.shift = true;
  event.currentTarget.setPointerCapture(event.pointerId);
});
const releaseDash = () => keys.shift = false;
document.getElementById("dashBtn").addEventListener("pointerup", releaseDash);
document.getElementById("dashBtn").addEventListener("pointercancel", releaseDash);
document.getElementById("dashBtn").addEventListener("lostpointercapture", releaseDash);
document.getElementById("interactBtn").addEventListener("pointerdown", () => {
  if (inputMode === "touch") interact();
});
const moveStick = document.getElementById("moveStick");
const stickBase = moveStick.querySelector(".stick-base");
const stickKnob = document.getElementById("stickKnob");
let stickPointerId = null;
function updateStick(event) {
  const rect = stickBase.getBoundingClientRect();
  const centerX = rect.left + rect.width / 2;
  const centerY = rect.top + rect.height / 2;
  const maxRadius = rect.width * 0.34;
  const dx = event.clientX - centerX;
  const dy = event.clientY - centerY;
  const distance = Math.hypot(dx, dy);
  const scale = distance > maxRadius ? maxRadius / distance : 1;
  const stickX = dx * scale;
  const stickY = dy * scale;
  touchMove.x = stickX / maxRadius;
  touchMove.z = stickY / maxRadius;
  stickKnob.style.transform = `translate(${stickX}px, ${stickY}px)`;
}
function releaseStick(event) {
  if (event.pointerId !== stickPointerId) return;
  stickPointerId = null;
  touchMove.x = 0;
  touchMove.z = 0;
  stickKnob.style.transform = "translate(0, 0)";
}
stickBase.addEventListener("pointerdown", (event) => {
  if (inputMode !== "touch") return;
  event.preventDefault();
  if (!running) startGame();
  stickPointerId = event.pointerId;
  stickBase.setPointerCapture(event.pointerId);
  updateStick(event);
});
stickBase.addEventListener("pointermove", (event) => {
  if (inputMode === "touch" && event.pointerId === stickPointerId) updateStick(event);
});
stickBase.addEventListener("pointerup", releaseStick);
stickBase.addEventListener("pointercancel", releaseStick);
stickBase.addEventListener("lostpointercapture", releaseStick);
if (matchMedia("(pointer: coarse)").matches) setInputMode("touch");
document.getElementById("startBtn").addEventListener("click", () => {
  startGame();
});

let toastTimer;
function showToast(text) {
  const toast = document.getElementById("toast");
  toast.textContent = text;
  toast.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove("show"), 2200);
}
