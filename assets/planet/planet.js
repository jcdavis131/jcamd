// JC Davis — Planet Portfolio (preview)
// Drivable 3D tiny planet. All geometry procedural, no external assets.
// Three.js pinned via importmap in planet.html.
import * as THREE from 'three';

/* ---------------- config ---------------- */
const R = 60;                       // planet radius (world units)
const DEG = Math.PI / 180;
const PAL = {
  paper: 0xf6f1e7, cream: 0xefe7d6, ink: 0x23201b, sand: 0xe6cf9e,
  grass: 0x63b04b, grass2: 0x4f9c40, grass3: 0x7cc25e, teal: 0x1b8a7a,
  water: 0x2fa8a0, accent: 0xe4572e, gold: 0xe9a13b, blue: 0x2e6fd8,
  purple: 0x7a4fd0, pink: 0xe56aa0, red: 0xd64541, wood: 0x9a6b43,
  woodDark: 0x6f4a2c, white: 0xfffcf5, grey: 0x9aa0a6,
};
const SPAWN = { lat: 20, lon: 0 };
const REDUCED_MOTION = matchMedia('(prefers-reduced-motion: reduce)').matches;
/* Motion system (research_notes/motion-upgrade/MOTION-SYSTEM.md):
   small spring overshoot, exits half of entrances, connected elements.
   Springs integrate with fixed params; reduced-motion snaps to target. */
const easeInOutCubic = (t) => t < 0.5 ? 4 * t * t * t
  : 1 - Math.pow(-2 * t + 2, 3) / 2;
function makeSpring(value, stiffness, damping, mass) {
  return { x: value, v: 0, target: value, k: stiffness, c: damping, m: mass,
    step(dt) {
      if (REDUCED_MOTION) { this.x = this.target; this.v = 0; return this.x; }
      const sub = Math.max(1, Math.ceil(dt / (1 / 240)));
      const h = dt / sub;
      for (let i = 0; i < sub; i++) {
        const f = -this.k * (this.x - this.target) - this.c * this.v;
        this.v += (f / this.m) * h;
        this.x += this.v * h;
      }
      return this.x;
    },
    kick(impulse) { if (!REDUCED_MOTION) this.v += impulse; } };
}
const scoutPop = makeSpring(1, 210, 10, 0.7);    // pop: sprite state change
const squash = makeSpring(1, 240, 13, 0.8);      // follow-through: landing
const fovSpring = makeSpring(55, 140, 16, 0.9);  // camera punch, calm settle
const motionExtrema = { squashMin: 1, squashMax: 1, popMax: 1 };
const BAY_DIR_LL = { lat: -46, lon: 20 };
const OCEAN_CAP = 40 * DEG;         // angular radius of the ocean cap

const ZONES = [
  { id: 'plaza', name: 'Austin — Spawn Plaza', tab: 'Start here', lat: 20, lon: 0,
    color: PAL.accent, link: '/', linkLabel: 'Classic portfolio →',
    text: 'JC Davis, Austin, Texas. I turn ambiguous questions into systems that answer them. Drive to a zone — every place here is real work.' },
  { id: 'factory', name: 'The Factory', tab: 'Jev · Agent civilization', lat: 40, lon: -40,
    color: PAL.purple, link: 'https://github.com/jcdavis131/dottie', linkLabel: 'Dottie on GitHub →',
    text: 'Jev, a homegrown router that scores options instead of generating text, and the agent civilization around it: machines watch, specialists work, one orchestrator routes. The robots stamp harnesses; the gauge is calibration.' },
  { id: 'court', name: 'The Court', tab: 'Vector Hoops', lat: 32, lon: 44,
    color: PAL.blue, bbX: 6.6, link: 'https://hoops.dumbmodel.com', linkLabel: 'Play hoops →',
    text: 'Vector Hoops: every NBA player-season as a vector, era twins across decades, daily games on real data. Bump the ball through the hoop.' },
  { id: 'bay', name: 'The Bay', tab: 'Breakwater · Port Aransas', lat: -30, lon: 26,
    color: PAL.teal, link: 'https://dumbmodel.com', linkLabel: 'dumbmodel.com →',
    text: 'Breakwater: a real-world engine — a photorealistic digital twin of Port Aransas fishing water, tide curve and all. Go on, drive in. It is shallow.' },
  { id: 'observatory', name: 'The Observatory', tab: 'Research · eye.jcamd.com', lat: 54, lon: 10,
    color: PAL.gold, link: 'https://eye.jcamd.com', linkLabel: 'Read the research →',
    text: 'The canonical knowledge map: every research thread published as a durable entry — fit-checks, experiments, honest verdicts. Press N; the paper stars come out.' },
  { id: 'lab', name: 'The Lab', tab: 'Small models', lat: 6, lon: -64,
    color: PAL.grass2, link: 'https://github.com/jcdavis131', linkLabel: 'GitHub →',
    text: 'Small-model program: train tiny models from scratch, hill-climb with kill criteria that actually stop builds. The greenhouse model is growing. The hill is the job — verifier at the top.' },
  { id: 'journey', name: 'Journey', tab: 'States lived in', lat: -14, lon: -52,
    color: PAL.pink, link: '/', linkLabel: 'Classic portfolio →',
    text: 'Kansas, Missouri, Louisiana, South Carolina, California, Colorado — and Texas. Follow the milestone signs along the road.' },
  { id: 'firm', name: 'The Firm', tab: 'Alamo St Advisors', lat: 0, lon: 70,
    color: PAL.red, link: 'https://alamost.com', linkLabel: 'alamost.com →',
    text: 'Alamo St Advisors: people analytics plus security — needs assessments, benchmarking workflows that matter, custom solutions. Contact lives on the firm site.' },
];

/* ---------------- boot / fallback ---------------- */
const canvas = document.getElementById('scene');
function showFallback(why) {
  document.getElementById('fallback').classList.add('show');
  document.getElementById('overlay').classList.add('hidden');
  if (why) document.getElementById('fallbackWhy').textContent = why;
}
let renderer;
try {
  const probe = document.createElement('canvas');
  if (!(window.WebGLRenderingContext &&
        (probe.getContext('webgl2') || probe.getContext('webgl')))) {
    throw new Error('no-webgl');
  }
  renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
} catch (e) {
  showFallback('This preview is a drivable 3D planet and needs WebGL, which this browser has disabled. The classic portfolio has everything.');
  throw e;
}
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;

const scene = new THREE.Scene();
const DAY = { sky: new THREE.Color(0xcfe4ee), fog: new THREE.Color(0xe9e2cf),
              hemiSky: 0xfff4dd, hemiGround: 0x8fae6b, hemiInt: 0.95,
              sun: 0xffe3b3, sunInt: 2.1 };
const NIGHT = { sky: new THREE.Color(0x14161f), fog: new THREE.Color(0x1b1e2a),
                hemiSky: 0x8fa3d9, hemiGround: 0x2c3040, hemiInt: 0.42,
                sun: 0xb9c8ff, sunInt: 0.75 };
scene.background = DAY.sky.clone();
scene.fog = new THREE.Fog(DAY.fog.clone(), 130, 320);

const camera = new THREE.PerspectiveCamera(55, innerWidth / innerHeight, 0.1, 600);
const hemi = new THREE.HemisphereLight(DAY.hemiSky, DAY.hemiGround, DAY.hemiInt);
scene.add(hemi);
const sun = new THREE.DirectionalLight(DAY.sun, DAY.sunInt);
sun.position.set(70, 95, 40);
sun.castShadow = true;
sun.shadow.mapSize.set(1024, 1024);
sun.shadow.camera.left = -34; sun.shadow.camera.right = 34;
sun.shadow.camera.top = 34; sun.shadow.camera.bottom = -34;
sun.shadow.camera.near = 20; sun.shadow.camera.far = 260;
sun.shadow.bias = -0.0006;
scene.add(sun); scene.add(sun.target);

/* ---------------- sphere helpers ---------------- */
function dirFromLatLon(lat, lon) {
  const la = lat * DEG, lo = lon * DEG;
  return new THREE.Vector3(
    Math.cos(la) * Math.sin(lo), Math.sin(la), Math.cos(la) * Math.cos(lo));
}
const BUMPS = [ // gaussian height bumps: [lat, lon, amp, sigmaDeg]
  [10, -70, 7.5, 9],     // Lab hill-climb hill
  [46, -18, 2.2, 12], [58, 34, 2.6, 11], [-2, 38, 1.8, 10],
  [-24, -18, 2.0, 12], [24, -84, 2.4, 11], [-38, 62, 1.6, 10],
  [66, -34, 2.2, 12], [-58, -30, 1.8, 12],
].map(([lat, lon, amp, sig]) => ({ dir: dirFromLatLon(lat, lon), amp, sig: sig * DEG }));
const SPAWN_DIR = dirFromLatLon(SPAWN.lat, SPAWN.lon);
const BAY_DIR = dirFromLatLon(BAY_DIR_LL.lat, BAY_DIR_LL.lon);

function heightAt(dir) {
  let h = R;
  for (const b of BUMPS) {
    const ang = Math.acos(THREE.MathUtils.clamp(dir.dot(b.dir), -1, 1));
    h += b.amp * Math.exp(-(ang * ang) / (2 * b.sig * b.sig));
  }
  // flatten near spawn plaza
  const dSpawn = Math.acos(THREE.MathUtils.clamp(dir.dot(SPAWN_DIR), -1, 1));
  const flat = THREE.MathUtils.smoothstep(dSpawn, 0.05, 0.30);
  return R + (h - R) * flat;
}
function surfacePoint(dir, lift = 0) {
  return dir.clone().multiplyScalar(heightAt(dir) + lift);
}
// Group standing on the surface at lat/lon, +Y = surface normal,
// rotated by bearingDeg around the normal.
function placeOnSurface(obj, lat, lon, bearingDeg = 0, lift = 0) {
  const dir = dirFromLatLon(lat, lon);
  obj.position.copy(surfacePoint(dir, lift));
  const east = new THREE.Vector3(Math.cos(lon * DEG), 0, -Math.sin(lon * DEG));
  const south = new THREE.Vector3().crossVectors(east, dir).normalize();
  const eastT = new THREE.Vector3().crossVectors(dir, south).normalize();
  const basis = new THREE.Matrix4().makeBasis(eastT, dir, south);
  obj.quaternion.setFromRotationMatrix(basis);
  obj.rotateY(bearingDeg * DEG);
  scene.add(obj);
  return obj;
}
function hash(n) { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }

/* ---------------- materials ---------------- */
const matCache = new Map();
function mat(color, opts = {}) {
  const key = color + JSON.stringify(opts);
  if (!matCache.has(key)) {
    matCache.set(key, new THREE.MeshStandardMaterial(
      { color, roughness: 0.85, metalness: 0.0, flatShading: true, ...opts }));
  }
  return matCache.get(key);
}
function box(w, h, d, color, x = 0, y = 0, z = 0, opts) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat(color, opts));
  m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true;
  return m;
}
function cyl(rt, rb, h, color, x = 0, y = 0, z = 0, seg = 10, opts) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat(color, opts));
  m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true;
  return m;
}
function sph(r, color, x = 0, y = 0, z = 0, w = 12, h = 9, opts) {
  const m = new THREE.Mesh(new THREE.SphereGeometry(r, w, h), mat(color, opts));
  m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true;
  return m;
}
function cone(r, h, color, x = 0, y = 0, z = 0, seg = 9) {
  const m = new THREE.Mesh(new THREE.ConeGeometry(r, h, seg), mat(color));
  m.position.set(x, y, z); m.castShadow = true;
  return m;
}

/* ---------------- canvas textures ---------------- */
function makeTexture(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}
function signTexture(text, { bg = '#fffcf5', fg = '#23201b', sub = '' } = {}) {
  return makeTexture(512, sub ? 192 : 128, (g, w, h) => {
    g.fillStyle = bg; g.beginPath(); g.roundRect(4, 4, w - 8, h - 8, 26); g.fill();
    g.strokeStyle = 'rgba(35,32,27,.35)'; g.lineWidth = 5;
    g.beginPath(); g.roundRect(4, 4, w - 8, h - 8, 26); g.stroke();
    g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = `700 ${sub ? 58 : 62}px Jost, system-ui, sans-serif`;
    g.fillText(text, w / 2, sub ? h / 2 - 30 : h / 2 + 2);
    if (sub) { g.font = '500 36px ui-monospace, monospace'; g.globalAlpha = 0.75;
      g.fillText(sub, w / 2, h / 2 + 42); }
  });
}
function groundLabel(text, colorCss) {
  return makeTexture(1024, 256, (g, w, h) => {
    g.clearRect(0, 0, w, h);
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = '700 150px Jost, system-ui, sans-serif';
    g.lineWidth = 10; g.strokeStyle = colorCss;
    g.strokeText(text, w / 2, h / 2);
    g.fillStyle = 'rgba(255,252,245,.88)';
    g.fillText(text, w / 2, h / 2);
  });
}
function billboard(title, sub, color) {
  const g = new THREE.Group();
  const postL = cyl(0.14, 0.14, 3.4, PAL.woodDark, -1.7, 1.7, 0);
  const postR = cyl(0.14, 0.14, 3.4, PAL.woodDark, 1.7, 1.7, 0);
  const board = new THREE.Mesh(new THREE.BoxGeometry(5.4, 2.5, 0.18),
    [mat(PAL.wood), mat(PAL.wood), mat(PAL.wood), mat(PAL.wood),
     new THREE.MeshStandardMaterial({ map: signTexture(title, { sub }), roughness: 0.8 }),
     mat(PAL.wood)]);
  board.position.y = 4.1; board.castShadow = true;
  const stripe = box(5.5, 0.34, 0.22, color, 0, 5.5, 0);
  g.add(postL, postR, board, stripe);
  return g;
}
function groundDisc(radius, color, opacity = 1) {
  const m = new THREE.Mesh(new THREE.CircleGeometry(radius, 40),
    new THREE.MeshStandardMaterial({ color, roughness: 1, transparent: opacity < 1,
      opacity, polygonOffset: true, polygonOffsetFactor: -2 }));
  m.rotation.x = -Math.PI / 2; m.receiveShadow = true;
  return m;
}
function groundText(text, colorCss, w = 15) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, w / 4),
    new THREE.MeshBasicMaterial({ map: groundLabel(text, colorCss), transparent: true,
      polygonOffset: true, polygonOffsetFactor: -3, depthWrite: false }));
  m.rotation.x = -Math.PI / 2;
  return m;
}

/* ---------------- planet ---------------- */
{
  const geo = new THREE.SphereGeometry(R, 110, 76).toNonIndexed();
  const pos = geo.attributes.position;
  const colors = new Float32Array(pos.count * 3);
  const cGrass = [new THREE.Color(PAL.grass), new THREE.Color(PAL.grass2),
                  new THREE.Color(PAL.grass3), new THREE.Color(0x8fbf57)];
  const cSand = new THREE.Color(PAL.sand), cDry = new THREE.Color(0xcdb877);
  const v = new THREE.Vector3(), centroid = new THREE.Vector3();
  for (let f = 0; f < pos.count; f += 3) {
    centroid.set(0, 0, 0);
    for (let k = 0; k < 3; k++) {
      v.fromBufferAttribute(pos, f + k);
      const d = v.clone().normalize();
      v.copy(d).multiplyScalar(heightAt(d));
      pos.setXYZ(f + k, v.x, v.y, v.z);
      centroid.add(d);
    }
    centroid.normalize();
    const angBay = Math.acos(THREE.MathUtils.clamp(centroid.dot(BAY_DIR), -1, 1));
    let c;
    if (angBay < OCEAN_CAP - 0.05) c = cSand;                    // under ocean
    else if (angBay < OCEAN_CAP + 0.045) c = cSand;              // beach band
    else if (hash(f) > 0.93) c = cDry;                           // dry patches
    else c = cGrass[Math.floor(hash(f * 1.7) * cGrass.length)];
    const jitter = 0.94 + hash(f * 3.1) * 0.12;
    for (let k = 0; k < 3; k++) {
      colors[(f + k) * 3] = c.r * jitter;
      colors[(f + k) * 3 + 1] = c.g * jitter;
      colors[(f + k) * 3 + 2] = c.b * jitter;
    }
  }
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  const planet = new THREE.Mesh(geo, new THREE.MeshStandardMaterial(
    { vertexColors: true, roughness: 1, flatShading: true }));
  planet.receiveShadow = true;
  scene.add(planet);
}
// Ocean cap (tide-animated)
const ocean = new THREE.Mesh(
  new THREE.SphereGeometry(R + 0.55, 56, 28, 0, Math.PI * 2, 0, OCEAN_CAP),
  new THREE.MeshStandardMaterial({ color: PAL.water, roughness: 0.25,
    transparent: true, opacity: 0.86, flatShading: true }));
ocean.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), BAY_DIR);
scene.add(ocean);

// Paper stars (brighten at night)
const starMat = new THREE.PointsMaterial({ color: 0xfff6d8, size: 1.5,
  sizeAttenuation: true, transparent: true, opacity: 0.12, depthWrite: false });
{
  const n = 700, p = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    const d = new THREE.Vector3(hash(i) * 2 - 1, hash(i + 9e3) * 2 - 1,
      hash(i + 2e4) * 2 - 1).normalize().multiplyScalar(240 + hash(i + 5e4) * 60);
    p.set([d.x, d.y, d.z], i * 3);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(p, 3));
  scene.add(new THREE.Points(g, starMat));
}
// Flat cartoon clouds
const clouds = [];
for (let i = 0; i < 16; i++) {
  const g = new THREE.Group();
  const cm = mat(PAL.white, { roughness: 1 });
  for (let k = 0; k < 4; k++) {
    const s = new THREE.Mesh(new THREE.SphereGeometry(2.2 - k * 0.35, 10, 7), cm);
    s.position.set(k * 2.1 - 3, hash(i * 7 + k) * 0.7, hash(i * 3 + k) * 1.2);
    s.scale.y = 0.55; g.add(s);
  }
  const dir = dirFromLatLon(hash(i + 40) * 110 - 55, hash(i + 80) * 360 - 180);
  g.position.copy(dir).multiplyScalar(R + 17 + hash(i + 120) * 7);
  g.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
  g.userData = { dir, speed: 0.004 + hash(i + 160) * 0.006, r: g.position.length() };
  scene.add(g); clouds.push(g);
}
// Trees + rocks scattered (kept clear of zone centers and the bay)
const zoneDirs = ZONES.map(z => dirFromLatLon(z.lat, z.lon));
function clearOfZones(dir, minAng = 0.17) {
  if (Math.acos(THREE.MathUtils.clamp(dir.dot(BAY_DIR), -1, 1)) < OCEAN_CAP + 0.03) return false;
  return zoneDirs.every(zd =>
    Math.acos(THREE.MathUtils.clamp(dir.dot(zd), -1, 1)) > minAng);
}
const TREE_COLORS = [0x3f8f3a, 0x57a047, 0xe9a13b, 0xe4572e, 0xd98cb3, 0x7cc25e];
for (let i = 0; i < 260; i++) {
  const dir = dirFromLatLon(Math.asin(hash(i + 300) * 2 - 1) / DEG, hash(i + 600) * 360 - 180);
  if (!clearOfZones(dir)) continue;
  const g = new THREE.Group();
  const s = 0.8 + hash(i + 900) * 0.9;
  g.add(cyl(0.16 * s, 0.24 * s, 1.5 * s, PAL.woodDark, 0, 0.75 * s, 0));
  if (hash(i + 1200) > 0.45) {
    g.add(sph(1.25 * s, TREE_COLORS[i % TREE_COLORS.length], 0, 2.3 * s, 0, 9, 7));
    g.add(sph(0.85 * s, TREE_COLORS[(i + 2) % TREE_COLORS.length], 0.7 * s, 3.0 * s, 0.3, 8, 6));
  } else {
    g.add(cone(1.15 * s, 3.1 * s, 0x2f7a4d, 0, 2.9 * s, 0, 8));
  }
  g.position.copy(surfacePoint(dir, -0.1));
  g.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
  g.rotateY(hash(i + 1500) * Math.PI * 2);
  scene.add(g);
}
for (let i = 0; i < 70; i++) {
  const dir = dirFromLatLon(Math.asin(hash(i + 2000) * 2 - 1) / DEG, hash(i + 2300) * 360 - 180);
  if (!clearOfZones(dir, 0.1)) continue;
  const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(0.5 + hash(i + 2600) * 0.8),
    mat(0xb9b0a0));
  rock.position.copy(surfacePoint(dir, 0.1));
  rock.rotation.set(hash(i) * 3, hash(i + 1) * 3, hash(i + 2) * 3);
  rock.castShadow = true; rock.receiveShadow = true;
  scene.add(rock);
}

/* ---------------- spawn plaza ---------------- */
const plaza = new THREE.Group();
{
  // mandala disc painted on the ground
  const mandalaTex = makeTexture(1024, 1024, (g, w, h) => {
    const cx = w / 2, cy = h / 2;
    g.fillStyle = '#e8dcc0'; g.beginPath(); g.arc(cx, cy, 508, 0, 7); g.fill();
    const rings = ['#e4572e', '#e9a13b', '#1b8a7a', '#2e6fd8', '#7a4fd0'];
    rings.forEach((c, i) => {
      g.strokeStyle = c; g.lineWidth = 13;
      g.beginPath(); g.arc(cx, cy, 470 - i * 62, 0, 7); g.stroke();
    });
    g.fillStyle = '#23201b';
    for (let i = 0; i < 24; i++) {           // petal ticks
      const a = (i / 24) * Math.PI * 2;
      g.save(); g.translate(cx + Math.cos(a) * 330, cy + Math.sin(a) * 330);
      g.rotate(a + Math.PI / 2);
      g.beginPath(); g.ellipse(0, 0, 17, 44, 0, 0, 7); g.fill(); g.restore();
    }
    g.fillStyle = '#e4572e'; g.beginPath(); g.arc(cx, cy, 88, 0, 7); g.fill();
    g.fillStyle = '#fffcf5'; g.font = '700 92px Jost, sans-serif';
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('JC', cx, cy + 4);
  });
  const disc = new THREE.Mesh(new THREE.CircleGeometry(13, 48),
    new THREE.MeshStandardMaterial({ map: mandalaTex, roughness: 1,
      polygonOffset: true, polygonOffsetFactor: -2 }));
  disc.rotation.x = -Math.PI / 2; disc.position.y = 0.06; disc.receiveShadow = true;
  plaza.add(disc);

  // Chunky voxel letters: JC DAVIS, one project color each
  const FONT = {
    J: ['00111', '00010', '00010', '00010', '10010', '10010', '01100'],
    C: ['01110', '10001', '10000', '10000', '10000', '10001', '01110'],
    D: ['11110', '10001', '10001', '10001', '10001', '10001', '11110'],
    A: ['01110', '10001', '10001', '11111', '10001', '10001', '10001'],
    V: ['10001', '10001', '10001', '10001', '10001', '01010', '00100'],
    I: ['01110', '00100', '00100', '00100', '00100', '00100', '01110'],
    S: ['01111', '10000', '10000', '01110', '00001', '00001', '11110'],
    ' ': ['00000', '00000', '00000', '00000', '00000', '00000', '00000'],
  };
  const word = 'JC DAVIS';
  const letterColors = [PAL.accent, PAL.teal, PAL.blue, PAL.gold,
                        PAL.purple, PAL.pink, PAL.grass2, PAL.red];
  const px = 0.62, letterW = 5 * px + 0.6;
  const totalW = word.length * letterW - 0.55;
  const voxels = [];
  [...word].forEach((ch, li) => {
    FONT[ch].forEach((row, ry) => [...row].forEach((bit, rx) => {
      if (bit === '1') voxels.push({
        x: -totalW / 2 + li * letterW + rx * px, y: (6 - ry) * px,
        color: letterColors[li], li });
    }));
  });
  const inst = new THREE.InstancedMesh(new THREE.BoxGeometry(px * 0.94, px * 0.94, px * 0.94),
    new THREE.MeshStandardMaterial({ roughness: 0.7, flatShading: true }), voxels.length);
  const m4 = new THREE.Matrix4(), col = new THREE.Color();
  voxels.forEach((v, i) => {
    m4.makeTranslation(v.x, v.y + px / 2, 0);
    inst.setMatrixAt(i, m4);
    inst.setColorAt(i, col.setHex(v.color));
  });
  inst.castShadow = true;
  const letters = new THREE.Group();
  letters.add(inst);
  letters.position.set(0, 0, -9.8);
  plaza.add(letters);
  plaza.userData.letters = letters;

  const hello = groundText('HELLO', '#e4572e', 13);
  hello.position.set(0, 0.1, 3.4); plaza.add(hello);

  // Wooden signpost with zone arrows
  const post = new THREE.Group();
  post.add(cyl(0.17, 0.2, 5.6, PAL.woodDark, 0, 2.8, 0));
  post.add(sph(0.34, PAL.accent, 0, 5.85, 0));
  const arrows = [['Factory', 40, -40], ['Court', 32, 44], ['Bay', -30, 26],
                  ['Observatory', 54, 10], ['Lab', 6, -64], ['Journey', -14, -52],
                  ['Firm', 0, 70]];
  arrows.forEach(([label, lat, lon], i) => {
    // bearing from spawn in plaza tangent frame (x=east, z=south)
    const to = dirFromLatLon(lat, lon);
    const east = new THREE.Vector3(1, 0, 0);
    const north = new THREE.Vector3().crossVectors(SPAWN_DIR, east).normalize();
    const eastT = new THREE.Vector3().crossVectors(north, SPAWN_DIR).normalize();
    const bearing = Math.atan2(to.dot(eastT), to.dot(north));
    const boardG = new THREE.Group();
    const board = new THREE.Mesh(new THREE.BoxGeometry(3.1, 0.62, 0.1),
      [mat(PAL.wood), mat(PAL.wood), mat(PAL.wood), mat(PAL.wood),
       new THREE.MeshStandardMaterial({ map: signTexture(label), roughness: 0.85 }),
       mat(PAL.wood)]);
    board.position.x = 1.15; board.castShadow = true;
    const tip = cone(0.34, 0.7, PAL.wood, 2.95, 0, 0, 4);
    tip.rotation.z = -Math.PI / 2;
    boardG.add(board, tip);
    boardG.position.y = 5.15 - i * 0.68;
    boardG.rotation.y = -bearing + Math.PI / 2;
    post.add(boardG);
  });
  post.position.set(6.4, 0, -2.5);
  plaza.add(post);
}
placeOnSurface(plaza, SPAWN.lat, SPAWN.lon, 0, 0.02);

/* ---------------- zones ---------------- */
const billboards = [];   // {zone, worldPos} for bump-to-open
const animated = { robots: [], gaugeNeedle: null, plant: null, telescope: null,
                   stars: [], buoys: [] };
function zoneBase(zone, label, labelColorCss, discColor, discR = 10.5) {
  const g = new THREE.Group();
  const disc = groundDisc(discR, discColor);
  disc.position.y = 0.05; g.add(disc);
  const txt = groundText(label, labelColorCss, 15);
  txt.position.set(0, 0.12, 6.8); g.add(txt);
  const bb = billboard(zone.name.replace('The ', '').toUpperCase(),
    new URL(zone.link.startsWith('http') ? zone.link : 'https://jcamd.com').hostname,
    zone.color);
  bb.position.set(zone.bbX ?? -6.2, 0, -4.6); bb.rotation.y = zone.bbX ? -0.7 : 0.7;
  g.add(bb);
  placeOnSurface(g, zone.lat, zone.lon, zone.bearing || 0, 0.02);
  g.updateMatrixWorld(true);
  billboards.push({ zone, pos: bb.getWorldPosition(new THREE.Vector3()) });
  return g;
}
const zoneById = Object.fromEntries(ZONES.map(z => [z.id, z]));

// --- The Factory: conveyor, stamping robots, calibration gauge
{
  const g = zoneBase(zoneById.factory, 'FACTORY', '#7a4fd0', 0xd9d2c2);
  const hall = box(11, 4.6, 7, 0xe8e0cc, 1.5, 2.3, -3.4);
  const roof = box(11.8, 0.5, 7.8, PAL.purple, 1.5, 4.85, -3.4);
  const door = box(3.2, 3.4, 0.2, PAL.ink, 1.5, 1.7, 0.16);
  g.add(hall, roof, door);
  for (let i = 0; i < 4; i++) g.add(box(1.5, 1.5, 0.16, 0xbfd9e8, -2.6 + i * 2.7, 3.3, 0.16));
  // conveyor with harness crates
  const belt = box(10.5, 0.35, 1.7, 0x3c3833, 0.5, 1.05, 3.6);
  g.add(belt);
  for (let i = 0; i < 5; i++) g.add(cyl(0.16, 0.16, 1.0, PAL.grey, -4 + i * 2.3, 0.5, 3.6));
  const crates = [];
  for (let i = 0; i < 5; i++) {
    const crate = box(1.05, 0.8, 1.05, [PAL.gold, PAL.teal, PAL.accent, PAL.blue, PAL.pink][i],
      -4.4 + i * 2.2, 1.65, 3.6);
    g.add(crate); crates.push(crate);
  }
  animated.crates = crates;
  // three tiny robots stamping
  for (let i = 0; i < 3; i++) {
    const bot = new THREE.Group();
    bot.add(box(1.15, 1.5, 0.95, 0xd8dce2, 0, 1.45, 0));
    bot.add(sph(0.52, 0xeef1f5, 0, 2.62, 0, 10, 8));
    bot.add(sph(0.13, PAL.ink, -0.2, 2.7, 0.46, 8, 6));
    bot.add(sph(0.13, PAL.ink, 0.2, 2.7, 0.46, 8, 6));
    bot.add(cyl(0.05, 0.05, 0.6, PAL.grey, 0, 3.35, 0));
    bot.add(sph(0.14, PAL.accent, 0, 3.72, 0, 8, 6));
    bot.add(box(0.5, 0.75, 0.5, PAL.purple, -0.32, 0.38, 0));
    bot.add(box(0.5, 0.75, 0.5, PAL.purple, 0.32, 0.38, 0));
    const arm = new THREE.Group();
    arm.position.set(0.68, 2.0, 0);
    arm.add(box(0.34, 1.5, 0.34, 0xb9c0ca, 0, -0.7, 0));
    arm.add(box(0.85, 0.3, 0.85, PAL.accent, 0, -1.5, 0));   // stamp pad
    bot.add(arm);
    bot.position.set(-3.4 + i * 3.4, 0, 5.6);
    bot.rotation.y = Math.PI;
    g.add(bot);
    animated.robots.push({ arm, phase: i * 2.1 });
  }
  // calibration gauge on a post
  const gauge = new THREE.Group();
  gauge.add(cyl(0.14, 0.14, 3.0, PAL.woodDark, 0, 1.5, 0));
  const faceTex = makeTexture(256, 256, (c2) => {
    c2.fillStyle = '#fffcf5'; c2.beginPath(); c2.arc(128, 128, 122, 0, 7); c2.fill();
    c2.strokeStyle = '#23201b'; c2.lineWidth = 7;
    c2.beginPath(); c2.arc(128, 128, 118, 0, 7); c2.stroke();
    c2.strokeStyle = '#1b8a7a'; c2.lineWidth = 16;
    c2.beginPath(); c2.arc(128, 128, 96, -2.35, -0.8); c2.stroke();
    c2.fillStyle = '#23201b'; c2.font = '700 34px ui-monospace, monospace';
    c2.textAlign = 'center'; c2.fillText('ECE', 128, 196);
  });
  const face = new THREE.Mesh(new THREE.CylinderGeometry(1.25, 1.25, 0.22, 24),
    [mat(PAL.woodDark), new THREE.MeshStandardMaterial({ map: faceTex, roughness: 0.7 }),
     mat(PAL.woodDark)]);
  face.rotation.x = Math.PI / 2; face.position.y = 3.9; face.castShadow = true;
  const needle = box(0.09, 0.95, 0.06, PAL.accent, 0, 0.42, 0);
  const needlePivot = new THREE.Group();
  needlePivot.position.set(0, 3.9, 0.16); needlePivot.add(needle);
  gauge.add(face, needlePivot);
  gauge.position.set(6.8, 0, 3.2); gauge.rotation.y = -0.5;
  g.add(gauge);
  animated.gaugeNeedle = needlePivot;
}

// --- The Court: painted court, hoop, bumpable ball
let ball, rimWorld = new THREE.Vector3(), rimDir = new THREE.Vector3();
{
  const g = zoneBase(zoneById.court, 'COURT', '#2e6fd8', 0xd8b98a);
  const courtTex = makeTexture(512, 512, (c2, w, h) => {
    c2.fillStyle = '#c98d54'; c2.fillRect(0, 0, w, h);
    c2.strokeStyle = 'rgba(255,252,245,.92)'; c2.lineWidth = 7;
    c2.strokeRect(26, 26, w - 52, h - 52);
    c2.beginPath(); c2.arc(w / 2, h / 2, 74, 0, 7); c2.stroke();
    c2.beginPath(); c2.moveTo(w / 2, 26); c2.lineTo(w / 2, h - 26); c2.stroke();
    c2.strokeRect(26, h / 2 - 92, 128, 184);
    c2.strokeRect(w - 154, h / 2 - 92, 128, 184);
  });
  const court = new THREE.Mesh(new THREE.PlaneGeometry(17, 17),
    new THREE.MeshStandardMaterial({ map: courtTex, roughness: 0.95,
      polygonOffset: true, polygonOffsetFactor: -2 }));
  court.rotation.x = -Math.PI / 2; court.position.y = 0.09;
  court.receiveShadow = true;
  g.add(court);
  // hoop
  const hoop = new THREE.Group();
  hoop.add(cyl(0.17, 0.2, 5.6, PAL.ink, 0, 2.8, 0));
  hoop.add(box(0.16, 0.16, 1.5, PAL.ink, 0, 5.45, 0.75));
  const boardM = box(2.5, 1.7, 0.14, PAL.white, 0, 5.55, 1.5);
  hoop.add(boardM);
  hoop.add(box(1.05, 0.8, 0.05, PAL.accent, 0, 5.32, 1.59));
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.07, 8, 20), mat(PAL.accent));
  rim.rotation.x = Math.PI / 2; rim.position.set(0, 4.78, 2.25); rim.castShadow = true;
  hoop.add(rim);
  for (let i = 0; i < 8; i++) {  // net strands
    const a = (i / 8) * Math.PI * 2;
    const strand = cyl(0.025, 0.025, 0.85, PAL.white,
      Math.cos(a) * 0.5, 4.36, 2.25 + Math.sin(a) * 0.5, 4);
    strand.rotation.z = Math.cos(a) * 0.28; strand.rotation.x = -Math.sin(a) * 0.28;
    hoop.add(strand);
  }
  hoop.position.set(-7.2, 0, 0); hoop.rotation.y = Math.PI / 2;
  g.add(hoop);
  g.updateMatrixWorld(true);
  rim.getWorldPosition(rimWorld);
  rimDir.copy(rimWorld).normalize();
  // ball (world-space physics)
  ball = new THREE.Mesh(new THREE.SphereGeometry(0.62, 16, 12), mat(0xe06a2c));
  ball.castShadow = true;
  const seam = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.035, 6, 24), mat(PAL.ink));
  ball.add(seam);
  const ballDir = dirFromLatLon(zoneById.court.lat + 2, zoneById.court.lon + 3);
  ball.position.copy(surfacePoint(ballDir, 0.62));
  ball.userData = { vel: new THREE.Vector3(), home: ball.position.clone() };
  scene.add(ball);
}

// --- The Bay: dock, buoys, fishing rings, little boat
{
  const g = zoneBase(zoneById.bay, 'THE BAY', '#1b8a7a', PAL.sand, 9.5);
  // dock planks heading toward deeper water (local -z after bearing)
  const dock = new THREE.Group();
  for (let i = 0; i < 9; i++) {
    dock.add(box(3.0, 0.22, 1.15, i % 2 ? PAL.wood : 0xab7c50, 0, 0.85, -i * 1.25));
    if (i % 2 === 0) {
      dock.add(cyl(0.14, 0.14, 1.7, PAL.woodDark, -1.35, 0.2, -i * 1.25));
      dock.add(cyl(0.14, 0.14, 1.7, PAL.woodDark, 1.35, 0.2, -i * 1.25));
    }
  }
  dock.position.set(2.5, 0, -3); dock.rotation.y = 0.35;
  g.add(dock);
  // fishing spot rings + buoys (bob with tide)
  [[-4, -9], [3, -13], [8.5, -7]].forEach(([x, z], i) => {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(1.5, 0.09, 6, 26),
      mat(PAL.gold, { emissive: 0x664411 }));
    ring.rotation.x = Math.PI / 2; ring.position.set(x, 0.75, z);
    g.add(ring);
    const buoy = new THREE.Group();
    buoy.add(sph(0.5, PAL.red, 0, 0, 0, 10, 8));
    buoy.add(cyl(0.05, 0.05, 0.9, PAL.white, 0, 0.7, 0));
    buoy.add(sph(0.16, PAL.gold, 0, 1.2, 0, 8, 6));
    buoy.position.set(x + 1.9, 0.7, z + 0.6);
    g.add(buoy);
    animated.buoys.push({ obj: buoy, ring, phase: i * 2.2, baseY: 0.7 });
  });
  // little boat
  const boat = new THREE.Group();
  boat.add(box(2.2, 0.8, 4.4, PAL.teal, 0, 0.4, 0));
  boat.add(box(1.8, 0.7, 1.4, PAL.white, 0, 1.05, -0.7));
  boat.add(cyl(0.06, 0.06, 3.4, PAL.woodDark, 0, 2.2, 0.9));
  const sail = new THREE.Mesh(new THREE.BufferGeometry(), mat(PAL.white,
    { side: THREE.DoubleSide }));
  sail.geometry.setAttribute('position', new THREE.BufferAttribute(
    new Float32Array([0, 3.8, 0.9, 0, 1.0, 0.9, 0, 1.0, 2.6]), 3));
  sail.geometry.computeVertexNormals();
  boat.add(sail);
  boat.position.set(-6.5, 0.55, -11); boat.rotation.y = 0.8;
  g.add(boat);
  animated.buoys.push({ obj: boat, phase: 4.1, baseY: 0.55, boat: true });
  // beach umbrella + cooler
  g.add(cyl(0.07, 0.07, 3.0, PAL.white, 5.6, 1.5, 3.4));
  const umb = cone(2.1, 0.85, PAL.accent, 5.6, 3.25, 3.4, 10);
  g.add(umb, box(1.1, 0.75, 0.75, PAL.blue, 6.7, 0.38, 2.6));
}

// --- The Observatory: dome, telescope, paper stars
{
  const g = zoneBase(zoneById.observatory, 'OBSERVATORY', '#b97a1e', 0xcfd4c8);
  g.add(cyl(3.6, 3.9, 3.4, 0xe8e0cc, 0, 1.7, -2.5, 14));
  const dome = new THREE.Mesh(new THREE.SphereGeometry(3.7, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2),
    mat(PAL.blue));
  dome.position.set(0, 3.4, -2.5); dome.castShadow = true;
  g.add(dome);
  g.add(box(1.5, 2.6, 0.18, PAL.ink, 0, 1.3, 1.15));
  const scope = new THREE.Group();
  scope.add(cyl(0.22, 0.3, 1.9, PAL.ink, 0, 0.95, 0));
  const tube = cyl(0.52, 0.62, 4.6, PAL.gold, 0, 0, 0, 12);
  tube.rotation.z = 0.85; tube.position.set(0.9, 2.9, 0);
  scope.add(tube);
  scope.position.set(5.6, 0, 2.2); scope.rotation.y = -0.7;
  g.add(scope);
  animated.telescope = scope;
  // paper stars on sticks + floating
  const starShape = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2 - Math.PI / 2;
    const r = i % 2 ? 0.34 : 0.8;
    const x = Math.cos(a) * r, y = Math.sin(a) * r;
    i ? starShape.lineTo(x, y) : starShape.moveTo(x, y);
  }
  starShape.closePath();
  const starGeo = new THREE.ExtrudeGeometry(starShape, { depth: 0.12, bevelEnabled: false });
  for (let i = 0; i < 9; i++) {
    const star = new THREE.Mesh(starGeo, mat(PAL.gold,
      { emissive: 0x553d08, roughness: 0.6 }));
    const a = hash(i + 77) * Math.PI * 2, rr = 5.5 + hash(i + 99) * 4;
    star.position.set(Math.cos(a) * rr, 2.6 + hash(i + 55) * 3.4, Math.sin(a) * rr - 1);
    star.castShadow = true;
    g.add(star);
    animated.stars.push({ obj: star, phase: i * 1.37, baseY: star.position.y });
  }
}

// --- The Lab: greenhouse with growing model + hill-climb sign
{
  const g = zoneBase(zoneById.lab, 'THE LAB', '#4f9c40', 0xdce6c8);
  const glass = new THREE.MeshStandardMaterial({ color: 0xbfe3dd, transparent: true,
    opacity: 0.34, roughness: 0.15, side: THREE.DoubleSide });
  const house = new THREE.Group();
  const walls = new THREE.Mesh(new THREE.BoxGeometry(7.5, 3.6, 5.5), glass);
  walls.position.y = 1.8; house.add(walls);
  const roofL = new THREE.Mesh(new THREE.BoxGeometry(7.9, 0.14, 3.4), glass);
  roofL.position.set(0, 4.35, -1.42); roofL.rotation.x = 0.62; house.add(roofL);
  const roofR = roofL.clone(); roofR.position.z = 1.42; roofR.rotation.x = -0.62;
  house.add(roofR);
  for (const sx of [-3.75, 3.75]) for (const sz of [-2.75, 2.75])
    house.add(box(0.18, 3.6, 0.18, PAL.teal, sx, 1.8, sz));
  house.add(box(7.7, 0.22, 5.7, PAL.teal, 0, 3.62, 0));
  house.add(box(7.7, 0.3, 5.7, 0x8a6a48, 0, 0.15, 0));
  // the growing tiny model: sprout with cube "weights" for leaves
  const plant = new THREE.Group();
  plant.add(cyl(0.55, 0.42, 0.8, 0xb85c38, 0, 0.4, 0, 10));
  plant.add(cyl(0.09, 0.13, 1.7, 0x3f8f3a, 0, 1.55, 0));
  const leafColors = [PAL.grass2, PAL.teal, PAL.gold, PAL.accent, PAL.blue];
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2;
    plant.add(box(0.62, 0.62, 0.62, leafColors[i % leafColors.length],
      Math.cos(a) * 0.75, 2.35 + (i % 3) * 0.42, Math.sin(a) * 0.75));
  }
  plant.add(sph(0.5, PAL.gold, 0, 3.35, 0, 10, 8));
  plant.position.set(0, 0.3, 0);
  house.add(plant);
  animated.plant = plant;
  house.position.set(-1.5, 0, -3);
  g.add(house);
  // hill-climb flag + verifier sign (hill itself is the height bump west of lab)
  const flagPost = new THREE.Group();
  flagPost.add(cyl(0.09, 0.09, 4.4, PAL.white, 0, 2.2, 0));
  const flag = box(1.7, 1.0, 0.06, PAL.accent, 0.88, 3.85, 0);
  flagPost.add(flag);
  animated.flag = flag;
  placeOnSurface(flagPost, 10, -70, 0, 0);          // summit of the bump
  const vsign = new THREE.Group();
  vsign.add(cyl(0.13, 0.13, 2.6, PAL.woodDark, 0, 1.3, 0));
  const vboard = new THREE.Mesh(new THREE.BoxGeometry(4.4, 1.7, 0.16),
    [mat(PAL.wood), mat(PAL.wood), mat(PAL.wood), mat(PAL.wood),
     new THREE.MeshStandardMaterial({
       map: signTexture('VERIFIER ≥ 8.0', { sub: 'hill-climb summit' }), roughness: 0.8 }),
     mat(PAL.wood)]);
  vboard.position.y = 3.3; vboard.castShadow = true;
  vsign.add(vboard);
  placeOnSurface(vsign, 8.2, -68.2, 125, 0);
}

// --- Journey: milestone signs along an arc
{
  const g = zoneBase(zoneById.journey, 'JOURNEY', '#c24d84', 0xe6dcc4, 9);
  const states = ['Kansas', 'Missouri', 'Louisiana', 'South Carolina',
                  'California', 'Colorado', 'Texas'];
  states.forEach((state, i) => {
    const t = i / (states.length - 1);
    const lat = -4 - t * 20, lon = -38 - t * 30;
    const sign = new THREE.Group();
    sign.add(cyl(0.13, 0.16, 3.1, PAL.woodDark, 0, 1.55, 0));
    const board = new THREE.Mesh(new THREE.BoxGeometry(3.9, 1.05, 0.14),
      [mat(PAL.wood), mat(PAL.wood), mat(PAL.wood), mat(PAL.wood),
       new THREE.MeshStandardMaterial({
         map: signTexture(state, { bg: i === states.length - 1 ? '#fdeeda' : '#fffcf5' }),
         roughness: 0.85 }),
       mat(PAL.wood)]);
    board.position.y = 3.35; board.castShadow = true;
    sign.add(board);
    if (i === states.length - 1) sign.add(sph(0.3, PAL.accent, 0, 4.25, 0, 9, 7));
    placeOnSurface(sign, lat, lon, 38, 0);
  });
  // dashed road dots between signs
  for (let i = 0; i <= 40; i++) {
    const t = i / 40;
    const dot = groundDisc(0.55, PAL.white, 0.85);
    const holder = new THREE.Group(); holder.add(dot);
    placeOnSurface(holder, -4 - t * 20 + 1.6, -38 - t * 30, 0, 0.04);
  }
}

// --- The Firm: alamost office
{
  const g = zoneBase(zoneById.firm, 'THE FIRM', '#d64541', 0xe2d8c4);
  const office = new THREE.Group();
  office.add(box(8.5, 5.2, 6.5, 0xf1e7d2, 0, 2.6, 0));
  office.add(box(9.3, 0.55, 7.3, PAL.red, 0, 5.45, 0));
  office.add(box(2.0, 3.6, 0.2, PAL.ink, 0, 1.8, 3.32));
  for (const sx of [-2.9, 2.9]) {
    office.add(box(1.9, 1.9, 0.16, 0xbfd9e8, sx, 3.4, 3.32));
    office.add(box(1.9, 1.4, 0.16, 0xbfd9e8, sx, 1.35, 3.32));
  }
  const signBoard = new THREE.Mesh(new THREE.BoxGeometry(6.4, 1.35, 0.18),
    [mat(PAL.wood), mat(PAL.wood), mat(PAL.wood), mat(PAL.wood),
     new THREE.MeshStandardMaterial({
       map: signTexture('ALAMO ST', { sub: 'ADVISORS' }), roughness: 0.8 }),
     mat(PAL.wood)]);
  signBoard.position.set(0, 6.55, 1.2); signBoard.castShadow = true;
  office.add(signBoard);
  office.add(box(4.6, 0.22, 1.7, PAL.teal, 0, 3.85, 3.9));   // awning
  office.position.set(1.2, 0, -3.2);
  g.add(office);
  // mailbox + bench
  const mail = new THREE.Group();
  mail.add(cyl(0.09, 0.09, 1.5, PAL.woodDark, 0, 0.75, 0));
  mail.add(box(1.25, 0.7, 0.75, PAL.blue, 0, 1.75, 0));
  mail.add(box(0.12, 0.55, 0.3, PAL.red, 0.68, 2.1, 0));
  mail.position.set(5.4, 0, 3.6); mail.rotation.y = -0.5;
  g.add(mail);
  const bench = new THREE.Group();
  bench.add(box(2.8, 0.16, 0.85, PAL.wood, 0, 0.85, 0));
  bench.add(box(2.8, 0.8, 0.14, PAL.wood, 0, 1.45, -0.42));
  bench.add(box(0.16, 0.85, 0.8, PAL.ink, -1.2, 0.42, 0));
  bench.add(box(0.16, 0.85, 0.8, PAL.ink, 1.2, 0.42, 0));
  bench.position.set(-4.6, 0, 4.2); bench.rotation.y = 0.4;
  g.add(bench);
}

/* ---------------- vehicle + Scout ---------------- */
const vehicle = new THREE.Group();
const rig = new THREE.Group();
rig.rotation.y = Math.PI;   // model built nose +z; travel is local -z
vehicle.add(rig);
const wheels = [];
const scoutAnim = { atlas: null, tex: null, sprite: null, ready: false,
  state: 'idle_front', frame: 0, t: 0, meowT: 0, celebrateT: 0, lastFrame: null };
function syncScoutVisibility() {
  // Show the co-pilot only once texture AND atlas frames are in hand;
  // otherwise the raw atlas sheet (or a blank quad) rides in the seat.
  if (scoutAnim.sprite)
    scoutAnim.sprite.visible = scoutAnim.ready && !!scoutAnim.atlas;
}
const SCOUT_FPS = { idle_front: 5, wave: 7, meow: 7, celebrate: 7, sleep: 3 };
function setScoutFrame(name) {
  if (name === scoutAnim.lastFrame) return;   // no per-rAF texture writes
  const a = scoutAnim.atlas; if (!a || !scoutAnim.tex) return;
  scoutAnim.lastFrame = name;
  const f = a.frames[name]; if (!f) return;
  const W = a.meta.width, H = a.meta.height;
  scoutAnim.tex.repeat.set(f.w / W, f.h / H);
  scoutAnim.tex.offset.set(f.x / W, 1 - (f.y + f.h) / H);
  if (scoutAnim.sprite)
    scoutAnim.sprite.scale.set(1.85 * f.w / f.h * scoutPop.x,
      1.85 * scoutPop.x, 1);
}
function stepScout(dt) {
  if (scoutAnim.meowT > 0) scoutAnim.meowT -= dt;
  if (scoutAnim.celebrateT > 0) scoutAnim.celebrateT -= dt;
  const want = scoutAnim.celebrateT > 0 ? 'celebrate'
    : scoutAnim.meowT > 0 ? 'meow'
    : drive.waveT > 0 ? 'wave'
    : (drive.night && Math.abs(drive.speed) < 0.5) ? 'sleep'
    : 'idle_front';
  if (want !== scoutAnim.state) {
    scoutAnim.state = want; scoutAnim.frame = 0; scoutAnim.t = 0;
    scoutPop.kick(2.4);            // pop-in on state change, one settle
  }
  scoutPop.step(dt);
  motionExtrema.popMax = Math.max(motionExtrema.popMax, scoutPop.x);
  scoutAnim.lastFrame = null;      // re-apply scale while spring moves
  const frames = scoutAnim.atlas?.animations[scoutAnim.state];
  if (!frames) return;
  if (REDUCED_MOTION) {           // state still flips; frame holds still
    scoutAnim.frame = 0;
    setScoutFrame(frames[0]);
    return;
  }
  scoutAnim.t += dt;
  const step = 1 / (SCOUT_FPS[scoutAnim.state] || 6);
  while (scoutAnim.t >= step) {
    scoutAnim.t -= step;
    scoutAnim.frame = (scoutAnim.frame + 1) % frames.length;
  }
  setScoutFrame(frames[scoutAnim.frame]);
}
{
  const body = box(2.3, 0.85, 3.6, PAL.accent, 0, 0.85, 0);
  const hood = box(2.05, 0.55, 1.15, 0xc74a24, 0, 1.28, 1.28);
  const cab = box(2.1, 0.5, 1.7, PAL.cream, 0, 1.42, -0.55);
  const windshield = box(1.95, 0.95, 0.1, 0xbfd9e8, 0, 2.05, 0.32);
  windshield.rotation.x = -0.28;
  const roofBar = box(2.15, 0.16, 0.3, PAL.ink, 0, 2.62, -1.35);
  const seatL = box(0.85, 0.75, 0.8, PAL.teal, -0.52, 1.75, -0.75);
  const seatR = box(0.85, 0.75, 0.8, PAL.teal, 0.52, 1.75, -0.75);
  const lightL = sph(0.21, 0xffe9a8, -0.78, 1.12, 1.86, 9, 7, { emissive: 0x776622 });
  const lightR = sph(0.21, 0xffe9a8, 0.78, 1.12, 1.86, 9, 7, { emissive: 0x776622 });
  rig.add(body, hood, cab, windshield, roofBar, seatL, seatR, lightL, lightR);
  for (const [x, z] of [[-1.18, 1.25], [1.18, 1.25], [-1.18, -1.25], [1.18, -1.25]]) {
    const wheel = new THREE.Group();
    const tire = cyl(0.58, 0.58, 0.42, 0x2b2823, 0, 0, 0, 14);
    tire.rotation.z = Math.PI / 2;
    const hub = cyl(0.26, 0.26, 0.46, PAL.cream, 0, 0, 0, 10);
    hub.rotation.z = Math.PI / 2;
    wheel.add(tire, hub);
    wheel.position.set(x, 0.58, z);
    rig.add(wheel); wheels.push(wheel);
  }
  // Scout co-pilot: animated sprite from the game-asset-factory pack
  // (assets/planet/scout-atlas.webp + .json, half-scale export copy).
  // States: idle_front default, wave on zone enter, meow on honk,
  // celebrate on a made basket, sleep parked at night.
  const scoutTex = new THREE.TextureLoader().load(
    '/assets/planet/scout-atlas.webp',
    () => { scoutAnim.ready = true; syncScoutVisibility(); },
    undefined,
    () => { scoutAnim.ready = false; syncScoutVisibility(); });
  scoutTex.colorSpace = THREE.SRGBColorSpace;
  const scoutMat = new THREE.SpriteMaterial({
    map: scoutTex, transparent: true, depthWrite: false });
  const scoutSprite = new THREE.Sprite(scoutMat);
  scoutSprite.center.set(0.5, 0);            // bottom-center anchor
  scoutSprite.position.set(-0.52, 1.72, -0.72);
  scoutSprite.scale.set(1.35, 1.85, 1);
  scoutSprite.visible = false;   // until syncScoutVisibility() passes
  rig.add(scoutSprite);
  scoutAnim.sprite = scoutSprite;
  scoutAnim.tex = scoutTex;
  fetch('/assets/planet/scout-atlas.json')
    .then(r => { if (!r.ok) throw new Error('atlas ' + r.status); return r.json(); })
    .then(atlas => { scoutAnim.atlas = atlas; syncScoutVisibility(); })
    .catch(() => { scoutAnim.atlas = null; syncScoutVisibility(); });
  // driver seat: simple steering wheel (Scout supervises)
  const wheelCol = cyl(0.05, 0.05, 0.7, PAL.ink, 0.52, 1.85, 0.05);
  wheelCol.rotation.x = 0.7;
  const steer = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.055, 7, 18), mat(PAL.ink));
  steer.position.set(0.52, 2.12, -0.12); steer.rotation.x = -0.5;
  rig.add(wheelCol, steer);
  vehicle.userData.steer = steer;
}
scene.add(vehicle);

/* ---------------- sparkles ---------------- */
const SPARK_N = 700;
const sparkPos = new Float32Array(SPARK_N * 3);
const sparkCol = new Float32Array(SPARK_N * 3);
const sparks = Array.from({ length: SPARK_N }, () => ({
  life: 0, vel: new THREE.Vector3(), pos: new THREE.Vector3(0, -999, 0) }));
const sparkGeo = new THREE.BufferGeometry();
sparkGeo.setAttribute('position', new THREE.BufferAttribute(sparkPos, 3));
sparkGeo.setAttribute('color', new THREE.BufferAttribute(sparkCol, 3));
const sparkPoints = new THREE.Points(sparkGeo, new THREE.PointsMaterial({
  size: 0.55, vertexColors: true, transparent: true, opacity: 0.95,
  depthWrite: false, blending: THREE.AdditiveBlending }));
sparkPoints.frustumCulled = false;
scene.add(sparkPoints);
let sparkCursor = 0;
const _c = new THREE.Color();
function spawnSparkles(origin, up, count, colorHex, spread = 3.2, upSpeed = 4.5) {
  if (REDUCED_MOTION) return;
  _c.setHex(colorHex);
  for (let i = 0; i < count; i++) {
    const s = sparks[sparkCursor]; sparkCursor = (sparkCursor + 1) % SPARK_N;
    s.life = 0.7 + Math.random() * 0.8;
    s.pos.copy(origin);
    s.vel.set((Math.random() - 0.5) * spread, (Math.random() - 0.5) * spread,
              (Math.random() - 0.5) * spread).addScaledVector(up, upSpeed * (0.5 + Math.random()));
    const idx = sparks.indexOf(s);
    sparkCol[idx * 3] = _c.r; sparkCol[idx * 3 + 1] = _c.g; sparkCol[idx * 3 + 2] = _c.b;
  }
  sparkGeo.attributes.color.needsUpdate = true;
}
function updateSparkles(dt, gravityDir) {
  for (let i = 0; i < SPARK_N; i++) {
    const s = sparks[i];
    if (s.life > 0) {
      s.life -= dt;
      s.vel.addScaledVector(gravityDir, -6.5 * dt);
      s.pos.addScaledVector(s.vel, dt);
      if (s.life <= 0) s.pos.set(0, -999, 0);
    }
    sparkPos[i * 3] = s.pos.x; sparkPos[i * 3 + 1] = s.pos.y; sparkPos[i * 3 + 2] = s.pos.z;
  }
  sparkGeo.attributes.position.needsUpdate = true;
}

/* ---------------- audio: synth meow ---------------- */
let audioCtx = null;
function meow() {
  try {
    audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
    if (audioCtx.state === 'suspended') audioCtx.resume();
    const t = audioCtx.currentTime;
    const osc = audioCtx.createOscillator(); osc.type = 'sawtooth';
    const vib = audioCtx.createOscillator(); vib.frequency.value = 26;
    const vibGain = audioCtx.createGain(); vibGain.gain.value = 0;
    vib.connect(vibGain); vibGain.connect(osc.frequency);
    osc.frequency.setValueAtTime(590, t);
    osc.frequency.exponentialRampToValueAtTime(1010, t + 0.13);
    osc.frequency.exponentialRampToValueAtTime(880, t + 0.24);
    osc.frequency.exponentialRampToValueAtTime(470, t + 0.48);
    vibGain.gain.setValueAtTime(0, t);
    vibGain.gain.linearRampToValueAtTime(34, t + 0.18);
    const filter = audioCtx.createBiquadFilter();
    filter.type = 'bandpass'; filter.Q.value = 2.2;
    filter.frequency.setValueAtTime(1150, t);
    filter.frequency.exponentialRampToValueAtTime(760, t + 0.48);
    const gain = audioCtx.createGain();
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(0.16, t + 0.05);
    gain.gain.setValueAtTime(0.16, t + 0.3);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.52);
    osc.connect(filter); filter.connect(gain); gain.connect(audioCtx.destination);
    osc.start(t); vib.start(t); osc.stop(t + 0.55); vib.stop(t + 0.55);
  } catch (e) { /* audio is a garnish, never a blocker */ }
}

/* ---------------- driving state + input ---------------- */
const drive = {
  dir: SPAWN_DIR.clone(),
  fwd: new THREE.Vector3(0, 0, 1),       // tangent heading (toward letters = -z local… set below)
  speed: 0, jumpH: 0, jumpV: 0, started: false, night: false, nightMix: 0,
  waveT: 0, zoneId: null, bumpCooldown: 0, scoreCooldown: 0,
};
{ // initial heading: face the letters (north, -z in plaza frame)
  const north = new THREE.Vector3().crossVectors(SPAWN_DIR, new THREE.Vector3(1, 0, 0)).normalize();
  drive.fwd.copy(north);
  // start a little south of plaza center so letters + signpost are in frame
  const axis = new THREE.Vector3().crossVectors(drive.dir, drive.fwd).normalize();
  drive.dir.applyAxisAngle(axis, -7.5 / R).normalize();
  drive.fwd.applyAxisAngle(axis, -7.5 / R);
  drive.fwd.addScaledVector(drive.dir, -drive.fwd.dot(drive.dir)).normalize();
}
const keys = {};
let joyVec = { x: 0, y: 0 };
const touchFlags = { boost: false, jump: false };
addEventListener('keydown', (e) => {
  if (e.repeat) { keys[e.code] = true; return; }
  keys[e.code] = true;
  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
  if (!drive.started && ['KeyW', 'ArrowUp', 'Space'].includes(e.code)) startDriving();
  if (e.code === 'KeyH') honk();
  if (e.code === 'KeyN') toggleNight();
  if (e.code === 'KeyR') resetVehicle();
  if (e.code === 'Enter') {
    if (!drive.started) startDriving(); else openCurrentZoneLink();
  }
});
addEventListener('keyup', (e) => { keys[e.code] = false; });

// touch joystick
{
  const joy = document.getElementById('joy');
  const knob = document.getElementById('joyKnob');
  let joyId = null;
  const setKnob = (dx, dy) => {
    knob.style.transform = `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px))`;
  };
  joy.addEventListener('pointerdown', (e) => {
    joyId = e.pointerId; joy.setPointerCapture(joyId); startDriving(); move(e);
  });
  joy.addEventListener('pointermove', (e) => { if (e.pointerId === joyId) move(e); });
  const end = (e) => {
    if (e.pointerId !== joyId) return;
    joyId = null; joyVec = { x: 0, y: 0 }; setKnob(0, 0);
  };
  joy.addEventListener('pointerup', end);
  joy.addEventListener('pointercancel', end);
  function move(e) {
    const r = joy.getBoundingClientRect();
    let dx = e.clientX - (r.left + r.width / 2);
    let dy = e.clientY - (r.top + r.height / 2);
    const len = Math.hypot(dx, dy), max = r.width / 2 - 8;
    if (len > max) { dx *= max / len; dy *= max / len; }
    setKnob(dx, dy);
    joyVec = { x: dx / max, y: dy / max };
  }
  const bindBtn = (id, on, off) => {
    const el = document.getElementById(id);
    el.addEventListener('pointerdown', (e) => { e.preventDefault(); startDriving(); on(); });
    el.addEventListener('pointerup', off);
    el.addEventListener('pointercancel', off);
    el.addEventListener('pointerleave', off);
  };
  bindBtn('tBoost', () => touchFlags.boost = true, () => touchFlags.boost = false);
  bindBtn('tJump', () => touchFlags.jump = true, () => touchFlags.jump = false);
  bindBtn('tHorn', () => honk(), () => {});
}

/* ---------------- HUD / card / toast ---------------- */
const $ = (id) => document.getElementById(id);
let typeTimer = null;
function showCard(zone) {
  $('cardTab').textContent = zone.tab;
  $('cardTab').style.background = '#' + zone.color.toString(16).padStart(6, '0');
  $('cardTitle').textContent = zone.name;
  const link = $('cardLink');
  link.href = zone.link; link.textContent = zone.linkLabel;
  $('cardHint').textContent = zone.id === 'court'
    ? 'bump the ball through the hoop · or the billboard to open'
    : 'or bump the billboard to open it';
  $('card').classList.add('show');
  clearInterval(typeTimer);
  const el = $('cardText'); el.textContent = '';
  if (REDUCED_MOTION) { el.textContent = zone.text; return; }
  let i = 0;
  typeTimer = setInterval(() => {
    el.textContent = zone.text.slice(0, ++i);
    if (i >= zone.text.length) clearInterval(typeTimer);
  }, 14);
}
function hideCard() { $('card').classList.remove('show'); clearInterval(typeTimer); }
let toastTimer = null;
function toast(msg) {
  const t = $('toast'); t.textContent = msg; t.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove('show'), 2600);
}
function honk() {
  meow();
  spawnSparkles(vehicle.position.clone().addScaledVector(drive.dir, 2.6),
    drive.dir, 10, PAL.gold, 2.2, 2.6);
  scoutAnim.meowT = 0.9;
}
function toggleNight() {
  drive.night = !drive.night;
  document.body.classList.toggle('night', drive.night);
  toast(drive.night ? 'Night board — paper stars out' : 'Drafting board — daylight');
}
function resetVehicle() {
  drive.dir.copy(SPAWN_DIR);
  const north = new THREE.Vector3().crossVectors(SPAWN_DIR, new THREE.Vector3(1, 0, 0)).normalize();
  drive.fwd.copy(north);
  const axis = new THREE.Vector3().crossVectors(drive.dir, drive.fwd).normalize();
  drive.dir.applyAxisAngle(axis, -7.5 / R).normalize();
  drive.fwd.applyAxisAngle(axis, -7.5 / R);
  drive.fwd.addScaledVector(drive.dir, -drive.fwd.dot(drive.dir)).normalize();
  drive.speed = 0; drive.jumpH = 0; drive.jumpV = 0;
  toast('Back at the plaza');
}
function openCurrentZoneLink() {
  const zone = zoneById[drive.zoneId];
  if (zone && drive.bumpCooldown <= 0) {
    drive.bumpCooldown = 2.5;
    window.open(zone.link, '_blank', 'noopener');
  }
}
$('btnNight').addEventListener('click', toggleNight);
$('btnHorn').addEventListener('click', honk);
$('btnReset').addEventListener('click', resetVehicle);

let introBlend = 0;   // 0 = orbit, 1 = chase cam
function startDriving() {
  if (drive.started) return;
  drive.started = true;
  $('overlay').classList.add('hidden');
  $('controls').classList.add('dim');
  meow();
  toast('WASD to drive — follow the signpost');
}
$('overlay').addEventListener('click', startDriving);

/* ---------------- main loop ---------------- */
const clock = new THREE.Clock();
const _v1 = new THREE.Vector3(), _v2 = new THREE.Vector3(), _v3 = new THREE.Vector3();
const _m = new THREE.Matrix4();
let elapsed = 0, fpsFrames = 0, fpsTime = 0, fps = 0;
const camPos = new THREE.Vector3(0, R + 46, R + 66);

function vehicleWorldPos(out) {
  return out.copy(drive.dir).multiplyScalar(heightAt(drive.dir) + 0.12 + drive.jumpH);
}
function stepDrive(dt) {
  const throttle = (keys.KeyW || keys.ArrowUp ? 1 : 0) - (keys.KeyS || keys.ArrowDown ? 1 : 0)
    - joyVec.y;
  const steerIn = (keys.KeyA || keys.ArrowLeft ? 1 : 0) - (keys.KeyD || keys.ArrowRight ? 1 : 0)
    - joyVec.x;
  const boost = keys.ShiftLeft || keys.ShiftRight || touchFlags.boost;
  const angBay = Math.acos(THREE.MathUtils.clamp(drive.dir.dot(BAY_DIR), -1, 1));
  const inWater = angBay < OCEAN_CAP - 0.02 && drive.jumpH < 0.4;
  const maxSpeed = (boost ? 26 : 15) * (inWater ? 0.45 : 1);
  const accel = throttle > 0 ? 17 : 22;
  if (drive.started) {
    drive.speed += THREE.MathUtils.clamp(throttle, -1, 1) * accel * dt;
    if (!throttle) drive.speed -= drive.speed * Math.min(1, 1.6 * dt);   // drag
    drive.speed = THREE.MathUtils.clamp(drive.speed, -9, maxSpeed);
    const steerAuthority = THREE.MathUtils.clamp(Math.abs(drive.speed) / 7, 0, 1)
      * Math.sign(drive.speed || 1);
    drive.fwd.applyAxisAngle(drive.dir, steerIn * 1.85 * steerAuthority * dt);
    drive.fwd.addScaledVector(drive.dir, -drive.fwd.dot(drive.dir)).normalize();
    if (Math.abs(drive.speed) > 0.01) {
      const axis = _v1.crossVectors(drive.dir, drive.fwd).normalize();
      const ang = (drive.speed * dt) / R;
      drive.dir.applyAxisAngle(axis, ang).normalize();
      drive.fwd.applyAxisAngle(axis, ang);
      drive.fwd.addScaledVector(drive.dir, -drive.fwd.dot(drive.dir)).normalize();
    }
    if ((keys.Space || touchFlags.jump) && drive.jumpH <= 0.01) {
      drive.jumpV = 10.5; squash.kick(2.4);   // stretch on launch
    }
  }
  if (drive.jumpH > 0 || drive.jumpV > 0) {
    drive.jumpV -= 26 * dt;
    drive.jumpH += drive.jumpV * dt;
    if (drive.jumpH <= 0) {
      drive.jumpH = 0; drive.jumpV = 0;
      squash.kick(-3.4);           // squash on landing, follow-through
      spawnSparkles(vehicleWorldPos(_v2), drive.dir, inWater ? 26 : 8,
        inWater ? 0xbfeef2 : PAL.sand, 4, 3);
    }
  }
  // place vehicle mesh
  vehicleWorldPos(vehicle.position);
  const xAxis = _v1.crossVectors(drive.dir, drive.fwd).normalize().negate();
  const zAxis = _v2.copy(drive.fwd).negate();
  _m.makeBasis(xAxis, drive.dir, zAxis);
  vehicle.quaternion.setFromRotationMatrix(_m);
  // lean into steering + bounce
  vehicle.rotateZ(steerIn * THREE.MathUtils.clamp(Math.abs(drive.speed) / 26, 0, 1) * 0.1);
  squash.step(dt);
  motionExtrema.squashMin = Math.min(motionExtrema.squashMin, squash.x);
  motionExtrema.squashMax = Math.max(motionExtrema.squashMax, squash.x);
  const sq = THREE.MathUtils.clamp(squash.x, 0.82, 1.14);
  const inv = THREE.MathUtils.clamp(2 - sq, 0.9, 1.12);
  rig.scale.set(inv, sq, inv);
  vehicle.position.addScaledVector(drive.dir,
    Math.abs(Math.sin(elapsed * 9)) * 0.05 * Math.min(1, Math.abs(drive.speed) / 12));
  for (const w of wheels) w.rotation.x += (drive.speed * dt) / 0.58;
  vehicle.userData.steer.rotation.z = -steerIn * 0.9;
  // boost sparkle trail / water spray
  if (drive.started && boost && Math.abs(drive.speed) > 8) {
    const rear = vehicle.position.clone()
      .addScaledVector(drive.fwd, -2.1).addScaledVector(drive.dir, 0.7);
    spawnSparkles(rear, drive.dir, 3, PAL.gold, 1.6, 1.6);
  }
  if (inWater && Math.abs(drive.speed) > 3 && drive.jumpH < 0.2) {
    spawnSparkles(vehicle.position.clone(), drive.dir, 2, 0xbfeef2, 3.4, 3.2);
  }
  return { inWater };
}
function stepBall(dt) {
  const b = ball.userData;
  const dir = _v1.copy(ball.position).normalize();
  b.vel.addScaledVector(dir, -24 * dt);
  ball.position.addScaledVector(b.vel, dt);
  const nd = _v2.copy(ball.position).normalize();
  const floor = heightAt(nd) + 0.62;
  if (ball.position.length() < floor) {
    ball.position.copy(nd).multiplyScalar(floor);
    const radial = b.vel.dot(nd);
    if (radial < 0) b.vel.addScaledVector(nd, -radial * 1.55);
    b.vel.multiplyScalar(0.86);
    if (b.vel.length() < 0.4) b.vel.set(0, 0, 0);
  }
  // vehicle bump
  const dist = ball.position.distanceTo(vehicle.position);
  if (dist < 2.5 && drive.started) {
    const push = _v3.copy(ball.position).sub(vehicle.position).normalize();
    b.vel.addScaledVector(push, 7 + Math.abs(drive.speed) * 0.85);
    b.vel.addScaledVector(drive.dir, 4.2);
    spawnSparkles(ball.position.clone(), drive.dir, 8, PAL.gold, 2.4, 3);
  }
  ball.rotation.x += b.vel.length() * dt * 0.6;
  // score: crossing rim plane downward inside rim radius
  drive.scoreCooldown -= dt;
  if (drive.scoreCooldown <= 0) {
    const toBall = _v3.copy(ball.position).sub(rimWorld);
    const radialDist = toBall.dot(rimDir);
    const tangentDist = Math.sqrt(Math.max(0, toBall.lengthSq() - radialDist ** 2));
    if (tangentDist < 0.55 && Math.abs(radialDist) < 0.5 && b.vel.dot(rimDir) < -1) {
      drive.scoreCooldown = 3;
      spawnSparkles(rimWorld.clone(), rimDir, 60, PAL.gold, 5, 6);
      spawnSparkles(rimWorld.clone(), rimDir, 40, PAL.accent, 4, 5);
      toast('SPLASH! Era twins approve. 🏀');
      scoutAnim.celebrateT = 1.8;
      meow();
    }
  }
}
function stepZones() {
  if (!drive.started) return;
  let nearest = null, nearestAng = 1e9;
  for (const zone of ZONES) {
    const zd = dirFromLatLon(zone.lat, zone.lon);
    const ang = Math.acos(THREE.MathUtils.clamp(drive.dir.dot(zd), -1, 1));
    if (ang < nearestAng) { nearestAng = ang; nearest = zone; }
  }
  const inZone = nearestAng < 0.185 ? nearest : null;   // ~11 units
  if ((inZone?.id || null) !== drive.zoneId) {
    drive.zoneId = inZone?.id || null;
    if (inZone) {
      showCard(inZone);
      drive.waveT = 2.2;
      spawnSparkles(vehicle.position.clone().addScaledVector(drive.dir, 3),
        drive.dir, 22, inZone.color, 4.5, 4);
    } else hideCard();
  }
  // billboard bump opens the real link
  drive.bumpCooldown -= 1 / 60;
  if (drive.started && Math.abs(drive.speed) > 3.2 && drive.bumpCooldown <= 0) {
    for (const bb of billboards) {
      if (vehicle.position.distanceTo(bb.pos) < 3.1) {
        drive.bumpCooldown = 4;
        spawnSparkles(bb.pos.clone(), drive.dir, 26, bb.zone.color, 4, 5);
        toast('Opening ' + bb.zone.name + '…');
        window.open(bb.zone.link, '_blank', 'noopener');
        break;
      }
    }
  }
}
function stepCamera(dt) {
  if (drive.started) introBlend = Math.min(1, introBlend + dt / 1.6);
  const t = elapsed * 0.045;
  const orbitPos = _v1.set(Math.sin(t) * (R + 52), R * 0.72, Math.cos(t) * (R + 52));
  // chase: behind + above vehicle along the surface
  const backAxis = _v2.crossVectors(drive.dir, drive.fwd).normalize();
  const camDir = drive.dir.clone().applyAxisAngle(backAxis, -15.5 / R);
  const chasePos = camDir.multiplyScalar(heightAt(camDir) + 6.0);
  const desired = orbitPos.clone().lerp(chasePos, easeInOutCubic(introBlend));
  const boosting = drive.started && (keys.ShiftLeft || keys.ShiftRight ||
    touchFlags.boost) && Math.abs(drive.speed) > 8;
  fovSpring.target = boosting ? 61 : 55;   // punch-in, never random drift
  const fov = fovSpring.step(dt);
  if (Math.abs(fov - camera.fov) > 0.01) {
    camera.fov = fov; camera.updateProjectionMatrix();
  }
  camPos.lerp(desired, 1 - Math.exp(-dt * (drive.started ? 4.2 : 1.2)));
  camera.position.copy(camPos);
  const lookTarget = drive.started
    ? vehicle.position.clone().addScaledVector(drive.fwd, 6.5).addScaledVector(drive.dir, 2.0)
    : new THREE.Vector3(0, R * 0.35, 0);
  camera.up.copy(drive.started ? drive.dir : new THREE.Vector3(0, 1, 0));
  camera.lookAt(lookTarget);
  // sun shadow follows vehicle
  sun.position.copy(vehicle.position).addScaledVector(
    new THREE.Vector3(0.55, 0.75, 0.35).normalize(), 120);
  sun.target.position.copy(vehicle.position);
}
function stepAmbient(dt) {
  // tide
  const tide = Math.sin(elapsed * 0.32) * 0.34;
  ocean.scale.setScalar((R + 0.55 + tide) / (R + 0.55));
  for (const b of animated.buoys) {
    b.obj.position.y = b.baseY + Math.sin(elapsed * 1.15 + b.phase) * 0.22 + tide * 0.7;
    b.obj.rotation.z = Math.sin(elapsed * 0.9 + b.phase) * (b.boat ? 0.05 : 0.14);
    if (b.ring) b.ring.position.y = 0.72 + tide * 0.7;
  }
  for (const r of animated.robots)
    r.arm.rotation.x = -Math.max(0, Math.sin(elapsed * 3.4 + r.phase)) * 0.85;
  if (animated.gaugeNeedle)
    animated.gaugeNeedle.rotation.z = -0.85 + Math.sin(elapsed * 0.8) * 0.3
      + Math.sin(elapsed * 7.3) * 0.03;
  if (animated.crates) for (const crate of animated.crates) {
    crate.position.x += dt * 1.55;
    if (crate.position.x > 5.4) crate.position.x = -4.6;
  }
  if (animated.plant) {
    const grow = 0.82 + (Math.sin(elapsed * 0.24) * 0.5 + 0.5) * 0.4;
    animated.plant.scale.setScalar(grow);
    animated.plant.rotation.y = elapsed * 0.25;
  }
  if (animated.telescope) animated.telescope.rotation.y = -0.7 + Math.sin(elapsed * 0.14) * 0.4;
  for (const s of animated.stars) {
    s.obj.position.y = s.baseY + Math.sin(elapsed * 1.3 + s.phase) * 0.35;
    s.obj.rotation.y = elapsed * 0.8 + s.phase;
  }
  if (animated.flag) animated.flag.rotation.y = Math.sin(elapsed * 5.2) * 0.28;
  plaza.userData.letters.position.y = Math.abs(Math.sin(elapsed * 1.7)) * 0.14;
  for (const cloud of clouds) {
    cloud.userData.dir.applyAxisAngle(new THREE.Vector3(0, 1, 0),
      cloud.userData.speed * dt);
    cloud.position.copy(cloud.userData.dir).multiplyScalar(cloud.userData.r);
    cloud.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), cloud.userData.dir);
  }
  // Scout life: sprite state machine (wave timer ticks here)
  if (drive.waveT > 0) drive.waveT -= dt;
  stepScout(dt);
  // day/night blend: 1.1s ease-in-out, one connected element
  const target = drive.night ? 1 : 0;
  if (REDUCED_MOTION) drive.nightMix = target;
  else {
    const stepN = dt / 1.1;
    drive.nightMix += THREE.MathUtils.clamp(target - drive.nightMix,
      -stepN, stepN);
  }
  const mRaw = drive.nightMix;
  const m = easeInOutCubic(mRaw);
  scene.background.copy(DAY.sky).lerp(NIGHT.sky, m);
  scene.fog.color.copy(DAY.fog).lerp(NIGHT.fog, m);
  hemi.intensity = THREE.MathUtils.lerp(DAY.hemiInt, NIGHT.hemiInt, m);
  hemi.color.setHex(DAY.hemiSky).lerp(new THREE.Color(NIGHT.hemiSky), m);
  hemi.groundColor.setHex(DAY.hemiGround).lerp(new THREE.Color(NIGHT.hemiGround), m);
  sun.intensity = THREE.MathUtils.lerp(DAY.sunInt, NIGHT.sunInt, m);
  sun.color.setHex(DAY.sun).lerp(new THREE.Color(NIGHT.sun), m);
  starMat.opacity = 0.12 + m * 0.85;
}
function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), 0.1);
  elapsed += dt;
  fpsFrames++; fpsTime += dt;
  if (fpsTime >= 0.5) { fps = Math.round(fpsFrames / fpsTime); fpsFrames = 0; fpsTime = 0; }
  const sub = dt > 0.034 ? 3 : 1;   // substep physics on slow frames
  for (let i = 0; i < sub; i++) { stepDrive(dt / sub); stepBall(dt / sub); }
  stepZones();
  stepAmbient(dt);
  updateSparkles(dt, drive.dir);
  stepCamera(dt);
  renderer.render(scene, camera);
}
addEventListener('resize', () => {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
});

/* ---------------- boot + QA hooks ---------------- */
vehicleWorldPos(vehicle.position);
stepDrive(0);
animate();
window.__planetReady = true;
clearTimeout(window.__planetBootTimer);
$('overlayBig').textContent = 'CLICK TO START';
$('overlayArrow').style.display = 'block';
$('overlaySub').textContent =
  'JC Davis — a drivable planet of real work. W/A/S/D or arrows to drive, Shift to boost, H to meow.';
window.__planet = {
  ready: true,
  state: () => ({ zone: drive.zoneId, speed: drive.speed, night: drive.night,
                  started: drive.started, fps, scout: scoutAnim.state,
                  scoutReady: scoutAnim.ready && !!scoutAnim.atlas,
                  scoutFrame: scoutAnim.frame,
                  scoutVisible: !!scoutAnim.sprite?.visible,
                  fov: camera.fov, squash: squash.x, scoutPop: scoutPop.x, extrema: { ...motionExtrema },
                  nightMix: drive.nightMix, reducedMotion: REDUCED_MOTION,
                  dir: drive.dir.toArray(), pos: vehicle.position.toArray() }),
  teleport: (zoneId) => {
    const zone = zoneById[zoneId];
    if (!zone) return false;
    startDriving();
    drive.dir.copy(dirFromLatLon(zone.lat, zone.lon));
    const north = new THREE.Vector3().crossVectors(drive.dir, new THREE.Vector3(1, 0, 0)).normalize();
    drive.fwd.copy(north);
    const axis = new THREE.Vector3().crossVectors(drive.dir, drive.fwd).normalize();
    drive.dir.applyAxisAngle(axis, -8 / R).normalize();
    drive.fwd.applyAxisAngle(axis, -8 / R);
    drive.fwd.addScaledVector(drive.dir, -drive.fwd.dot(drive.dir)).normalize();
    drive.speed = 0; introBlend = 1;
    camPos.copy(vehicleWorldPos(new THREE.Vector3()))
      .addScaledVector(drive.fwd, -14).addScaledVector(drive.dir, 8);
    return true;
  },
  setNight: (v) => { if (drive.night !== v) toggleNight(); },
  start: startDriving,
};
