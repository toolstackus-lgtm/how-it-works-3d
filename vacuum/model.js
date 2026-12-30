// Vacuum v2 model: every part is procedural geometry. Units = metres, y = 0 at the rug, front = +z.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js';

export function buildVacuum(scene, renderer, HI) {
  let _rs = 20261230; const rnd = () => { _rs = (Math.imul(_rs, 1664525) + 1013904223) >>> 0; return _rs / 4294967296; };
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const PI = Math.PI;

  // ---------- environment ----------
  const pmrem = new THREE.PMREMGenerator(renderer);
  {
    const s = new THREE.Scene();
    s.add(new THREE.Mesh(new THREE.SphereGeometry(20, 32, 16), new THREE.MeshBasicMaterial({ color: 0x0b0e13, side: THREE.BackSide })));
    const P = (w, h, pos, col, k) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(col).multiplyScalar(k), side: THREE.DoubleSide })); m.position.set(...pos); m.lookAt(0, 0, 0); s.add(m); };
    P(7, 4, [4, 7, 5], 0xffffff, 3.4); P(0.7, 11, [-7, 1, 3], 0xffffff, 5.5); P(0.6, 11, [8, 0.5, -3], 0xe6efff, 5);
    P(11, 0.6, [0, 7, -4], 0xffffff, 4); P(8, 4, [0, -6, 4], 0x40382e, 0.5); P(4, 5, [8, 2, 5], 0xf2f6ff, 1.5); P(9, 6, [0, 1.5, 10], 0xe8eef8, 0.7);
    scene.environment = pmrem.fromScene(s, 0.01).texture;
  }
  const roomEnv = pmrem.fromScene(new RoomEnvironment(), 0.03).texture;
  scene.environmentIntensity = 0.85;

  // ---------- lights ----------
  const key = new THREE.DirectionalLight(0xfffaf2, 2.3); key.position.set(2.2, 2.9, 2.3); key.castShadow = true;
  key.shadow.mapSize.set(HI ? 4096 : 2048, HI ? 4096 : 2048); Object.assign(key.shadow.camera, { left: -0.62, right: 0.62, top: 0.62, bottom: -0.62, near: 0.5, far: 8 }); key.shadow.bias = -0.0005; key.shadow.normalBias = 0.0035; key.shadow.radius = 4;
  key.target.position.set(0, .36, 0); scene.add(key); scene.add(key.target);
  const rim = new THREE.DirectionalLight(0xd6e4ff, 0.8); rim.position.set(-2.5, 1.6, -2); scene.add(rim);
  const side = new THREE.DirectionalLight(0xeaf2ff, 0.7); side.position.set(3, 0.1, 0.4); scene.add(side);
  scene.add(new THREE.HemisphereLight(0xc4d2e8, 0x15120e, 0.35));

  // ---------- textures ----------
  function canvasTex(w, h, draw, srgb) { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); draw(g, w, h); const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t; }
  function normalTex(w, h, draw, k) { // height canvas -> normal map
    const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); draw(g, w, h);
    const s = g.getImageData(0, 0, w, h).data, o = g.createImageData(w, h); const at = (x, y) => s[(((y + h) % h) * w + ((x + w) % w)) * 4] / 255;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const dx = (at(x - 1, y) - at(x + 1, y)) * k, dy = (at(x, y + 1) - at(x, y - 1)) * k, l = 1 / Math.hypot(dx, dy, 1), i = (y * w + x) * 4; o.data[i] = (dx * l * .5 + .5) * 255; o.data[i + 1] = (dy * l * .5 + .5) * 255; o.data[i + 2] = (l * .5 + .5) * 255; o.data[i + 3] = 255; }
    g.putImageData(o, 0, 0); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t;
  }
  const holes = (g, w, h, fn) => { const nx = 16, ny = 16, dx = w / nx, dy = h / ny; for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++) fn(x * dx + (y % 2) * dx / 2 + dx / 4, y * dy + dy / 2, dx); };
  const perf = canvasTex(1024, 1024, (g, w, h) => { g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); g.fillStyle = '#000'; holes(g, w, h, (x, y, d) => { g.beginPath(); g.arc(x, y, d * 0.155, 0, 7); g.fill(); }); });
  const emboss = normalTex(1024, 1024, (g, w, h) => {
    g.fillStyle = '#808080'; g.fillRect(0, 0, w, h);
    holes(g, w, h, (x, y, d) => { // raised diamond pillow between holes
      for (const ox of [0, -w]) { const cx = x + d / 2 + ox, gr = g.createRadialGradient(cx, y, 0, cx, y, d * 0.34); gr.addColorStop(0, '#e8e8e8'); gr.addColorStop(0.7, '#a8a8a8'); gr.addColorStop(1, 'rgba(128,128,128,0)'); g.fillStyle = gr; g.beginPath(); g.ellipse(cx, y, d * 0.34, d * 0.44, 0, 0, 7); g.fill(); }
      const g2 = g.createRadialGradient(x, y, d * 0.12, x, y, d * 0.26); g2.addColorStop(0, '#303030'); g2.addColorStop(1, 'rgba(128,128,128,0)'); g.fillStyle = g2; g.beginPath(); g.arc(x, y, d * 0.26, 0, 7); g.fill();
    });
  }, 2.6);
  for (const t of [perf, emboss]) t.repeat.set(7, 1.4);
  const concCol = canvasTex(1024, 1024, (g, w, h) => {
    g.fillStyle = '#a5a198'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 26000; i++) { const v = 110 + rnd() * 105 | 0; g.fillStyle = `rgba(${v},${v - 3},${v - 10},${.25 + rnd() * .4})`; const r = .5 + rnd() * 1.8; g.fillRect(rnd() * w, rnd() * h, r, r); }
    for (let i = 0; i < 260; i++) { const v = 120 + rnd() * 80 | 0; g.fillStyle = `rgba(${v + 6},${v},${v - 12},.55)`; g.beginPath(); g.ellipse(rnd() * w, rnd() * h, 4 + rnd() * 12, 3 + rnd() * 8, rnd() * 7, 0, 7); g.fill(); }
    for (let i = 0; i < 420; i++) { g.fillStyle = `rgba(48,45,40,${.35 + rnd() * .5})`; g.beginPath(); g.arc(rnd() * w, rnd() * h, .8 + rnd() * 4, 0, 7); g.fill(); }
    for (let i = 0; i < 24; i++) { const x = rnd() * w, y = rnd() * h, r = 60 + rnd() * 120, gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, `rgba(70,64,55,${.1 + rnd() * .12})`); gr.addColorStop(1, 'rgba(70,64,55,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); }
  }, true);
  const concN = normalTex(1024, 1024, (g, w, h) => { g.fillStyle = '#909090'; g.fillRect(0, 0, w, h); for (let i = 0; i < 16000; i++) { const v = 110 + rnd() * 70 | 0; g.fillStyle = `rgba(${v},${v},${v},.6)`; const r = 1 + rnd() * 3; g.fillRect(rnd() * w, rnd() * h, r, r); } for (let i = 0; i < 420; i++) { g.fillStyle = '#202020'; g.beginPath(); g.arc(rnd() * w, rnd() * h, 1 + rnd() * 4, 0, 7); g.fill(); } }, 2.2);
  for (const t of [concCol, concN]) t.repeat.set(4.2, 4.2);
  const galv = canvasTex(512, 512, (g, w, h) => { g.fillStyle = '#8b929c'; g.fillRect(0, 0, w, h); for (let i = 0; i < 520; i++) { const v = 118 + rnd() * 50 | 0; g.fillStyle = `rgba(${v},${v + 5},${v + 13},.35)`; const x = rnd() * w, y = rnd() * h, r = 10 + rnd() * 34; g.beginPath(); for (let k = 0; k < 6; k++) { const a = k * PI / 3 + rnd() * .7, q = r * (.5 + rnd() * .6); g.lineTo(x + q * Math.cos(a), y + q * Math.sin(a)); } g.fill(); } }, true);
  galv.repeat.set(2, 2);
  const lam = normalTex(16, 256, (g, w, h) => { for (let y = 0; y < h; y++) { g.fillStyle = (y >> 2) % 2 ? '#c0c0c0' : '#404040'; g.fillRect(0, y, w, 1); } }, 1.5);
  const weave = normalTex(128, 128, (g, w, h) => { for (let y = 0; y < h; y += 8) for (let x = 0; x < w; x += 8) { const o = ((x + y) / 8) % 2; const gr = o ? g.createLinearGradient(x, y, x + 8, y) : g.createLinearGradient(x, y, x, y + 8); gr.addColorStop(0, '#333'); gr.addColorStop(.5, '#ddd'); gr.addColorStop(1, '#333'); g.fillStyle = gr; g.fillRect(x, y, 8, 8); } }, 1.2);
  const plasticN = normalTex(256, 256, (g, w, h) => { g.fillStyle = '#808080'; g.fillRect(0, 0, w, h); for (let i = 0; i < 9000; i++) { const v = 100 + rnd() * 56 | 0; g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(rnd() * w, rnd() * h, 1.5, 1.5); } }, .5); plasticN.repeat.set(6, 6);

  // ---------- clipping ----------
  const cutPlane = new THREE.Plane(V(-1, 0, 0), 2), waterPlane = new THREE.Plane(V(0, -1, 0), -0.15);
  const CLIP = [cutPlane], clothPlane = new THREE.Plane(V(-1, 0, 0), 2), CCLIP = [clothPlane];
  const std = (o, clip = true) => new THREE.MeshPhysicalMaterial({ clippingPlanes: clip ? CLIP : null, clipShadows: true, ...o });
  const flat = c => new THREE.MeshBasicMaterial({ color: c, side: THREE.BackSide, clippingPlanes: CLIP });

  // ---------- materials ----------
  const M = {
    enamel: std({ color: 0xeef0f2, roughness: .3, clearcoat: 1, clearcoatRoughness: .08 }),
    enamelW: std({ color: 0xeef0f2, roughness: .3, clearcoat: 1, clearcoatRoughness: .08 }, false),
    galv: std({ color: 0xb9c0ca, map: galv, roughness: .5, metalness: .25 }),
    base: std({ color: 0x2b3038, roughness: .5, metalness: .6 }, false),
    gloss: std({ color: 0x0c0e12, roughness: .12, clearcoat: 1 }),
    chrome: std({ color: 0xe8ebf0, roughness: .12, metalness: 1, envMap: roomEnv }),
    chromeW: std({ color: 0xe8ebf0, roughness: .14, metalness: 1, envMap: roomEnv }, false),
    steel: std({ color: 0xd3d8de, roughness: .25, metalness: 1, side: THREE.DoubleSide, alphaMap: perf, alphaTest: .5, normalMap: emboss, normalScale: new THREE.Vector2(.55, .55), envMap: roomEnv, envMapIntensity: 1.0 }),
    steelS: std({ color: 0xcdd2d9, roughness: .24, metalness: 1, envMap: roomEnv }),
    paddle: std({ color: 0xdfe4ea, roughness: .35, clearcoat: .4 }),
    tub: std({ color: 0x59636f, roughness: .55, normalMap: plasticN, normalScale: new THREE.Vector2(.25, .25) }),
    rubber: std({ color: 0x3c4148, roughness: .62, sheen: .4, sheenRoughness: .5 }),
    rubberW: std({ color: 0x202329, roughness: .7 }, false),
    conc: std({ color: 0xffffff, map: concCol, normalMap: concN, roughness: .97 }, false),
    copper: std({ color: 0xd07a3c, roughness: .3, metalness: 1, envMap: roomEnv }, false),
    lam: std({ color: 0x8e98a6, roughness: .45, metalness: .85, normalMap: lam }, false),
    alu: std({ color: 0xaeb5be, roughness: .42, metalness: .9, envMap: roomEnv, envMapIntensity: .8 }),
    aluW: std({ color: 0xb4bbc4, roughness: .4, metalness: .9, envMap: roomEnv, envMapIntensity: .85 }, false),
    heater: std({ color: 0x9a9da3, roughness: .32, metalness: .9, emissive: 0xff4a08, emissiveIntensity: 0, envMap: roomEnv }, false),
    blueP: std({ color: 0x2f7fb8, roughness: .4 }, false),
    whiteP: std({ color: 0xe9ebee, roughness: .45 }, false),
    greyP: std({ color: 0x7c8693, roughness: .5 }, false),
    blackP: std({ color: 0x15181d, roughness: .5 }, false),
    clearP: std({ color: 0xcfe2ee, roughness: .12, transparent: true, opacity: .24, side: THREE.DoubleSide, depthWrite: false }, false),
    clearT: std({ color: 0xdfeefa, roughness: .1, transparent: true, opacity: .34, depthWrite: false }, false),
    glass: std({ color: 0xcfe0ee, roughness: .03, transparent: true, opacity: .2, side: THREE.DoubleSide, depthWrite: false, envMapIntensity: 1.8, clearcoat: 1 }),
    water: std({ color: 0x5fb4dc, roughness: .06, transparent: true, opacity: .34, side: THREE.DoubleSide, depthWrite: false, clippingPlanes: [cutPlane, waterPlane] }),
    waterCut: std({ color: 0x4aa9d8, roughness: .2, transparent: true, opacity: .42, side: THREE.DoubleSide, depthWrite: false, emissive: 0x0c4a6e, emissiveIntensity: .35, clippingPlanes: [waterPlane] }),
    waterTop: std({ color: 0xa9daf0, roughness: .04, transparent: true, opacity: .5, side: THREE.DoubleSide, depthWrite: false, envMapIntensity: 1.5 }),
    pcb: std({ color: 0xffffff, roughness: .4, clearcoat: .5 }, false),
    gold: std({ color: 0xd9a441, roughness: .28, metalness: 1, envMap: roomEnv }, false),
    copperCoin: std({ color: 0xb8683a, roughness: .32, metalness: 1, envMap: roomEnv }, false),
  };
  const CUTC = { enamel: flat(0xf4f6f8), tub: flat(0x9aa7b5), rubber: flat(0x6e7782), steelS: flat(0xe9edf2), paddle: flat(0xb9c2cc), alu: flat(0xc3cad3), glass: flat(0x9fd3e8), gloss: flat(0x333a44) };

  // ---------- helpers ----------
  const mesh = (g, m) => { const o = new THREE.Mesh(g, m); o.castShadow = !m.transparent; o.receiveShadow = true; return o; };
  function solid(g, key) { const gr = new THREE.Group(); gr.add(mesh(g, M[key])); if (CUTC[key]) { const b = new THREE.Mesh(g, CUTC[key]); b.userData.noPick = b.userData.noHi = true; gr.add(b); } return gr; }
  const crease = (g, a = .55) => { g.scale(2000, 2000, 2000); const r = toCreasedNormals(g, a); r.scale(1 / 2000, 1 / 2000, 1 / 2000); return r; }; // the helper merges vertices closer than 1 cm, so work in half-millimetres
  function lathe(pts, n = 96, cr = .5) { // closed [r,z] profile, revolved around z
    let A = 0; for (let i = 0; i < pts.length; i++) { const [a, b] = pts[i], [c, d] = pts[(i + 1) % pts.length]; A += a * d - c * b; } if (A < 0) pts = [...pts].reverse();
    const g = new THREE.LatheGeometry([...pts, pts[0]].map(p => new THREE.Vector2(Math.max(p[0], 1e-5), p[1])), n); g.rotateX(PI / 2);
    return crease(g, cr);
  }
  function shell(line, th, smooth = 0) { // thin wall around an open [r,z] polyline
    let L = line.map(p => new THREE.Vector2(...p)); if (smooth) L = new THREE.SplineCurve(L).getPoints(smooth);
    const a = [], b = []; for (let i = 0; i < L.length; i++) { const p = L[Math.max(0, i - 1)], q = L[Math.min(L.length - 1, i + 1)], t = q.clone().sub(p).normalize(); a.push([L[i].x + t.y * th / 2, L[i].y - t.x * th / 2]); b.push([L[i].x - t.y * th / 2, L[i].y + t.x * th / 2]); }
    return [...a, ...b.reverse()];
  }
  function ext(shape, depth, bevel = 0, seg = 3, cs = 24) { return crease(new THREE.ExtrudeGeometry(shape, { depth: depth - 2 * bevel, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelOffset: -bevel, bevelSegments: seg, curveSegments: cs }).translate(0, 0, bevel), .5); }
  function rrect(w, h, r) { const s = new THREE.Shape(), x = -w / 2, y = -h / 2; s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.absarc(x + w - r, y + r, r, -PI / 2, 0); s.lineTo(x + w, y + h - r); s.absarc(x + w - r, y + h - r, r, 0, PI / 2); s.lineTo(x + r, y + h); s.absarc(x + r, y + h - r, r, PI / 2, PI); s.lineTo(x, y + r); s.absarc(x + r, y + r, r, PI, 1.5 * PI); return s; }
  const rbox = (w, h, d, r = .003, b = .0015) => ext(rrect(w, h, r), d, b, 2, 6).translate(0, 0, -d / 2);
  const cyl = (r, h, n = 32, r2 = r) => new THREE.CylinderGeometry(r2, r, h, n);
  const cylZ = (r, h, n = 32, r2 = r) => cyl(r, h, n, r2).rotateX(PI / 2);
  const at = (o, x, y, z) => { o.position.set(x, y, z); return o; };
  function tube(points, r, seg = 80, rad = 12, rib = 0, ribs = 60) { // rib: corrugation depth
    const c = new THREE.CatmullRomCurve3(points.map(p => V(...p)), false, 'centripetal'), g = new THREE.TubeGeometry(c, seg, r, rad, false);
    if (rib) { const p = g.attributes.position, n = g.attributes.normal; for (let i = 0; i <= seg; i++) { const k = rib * Math.sin(i / seg * ribs * 2 * PI); for (let j = 0; j <= rad; j++) { const q = i * (rad + 1) + j; p.setXYZ(q, p.getX(q) + n.getX(q) * k, p.getY(q) + n.getY(q) * k, p.getZ(q) + n.getZ(q) * k); } } g.computeVertexNormals(); }
    return g;
  }
  function screw(r = .004) { const g = new THREE.Group(); g.add(mesh(cylZ(r, r * .7, 20), M.chromeW)); const s = mesh(new THREE.BoxGeometry(r * 1.4, r * .28, r * .2), M.blackP); s.position.z = r * .36; g.add(s); const s2 = s.clone(); s2.rotation.z = PI / 2; g.add(s2); return g; }
  function hexBolt(r) { const g = new THREE.Group(); g.add(mesh(cyl(r * 1.7, r * .35, 32), M.chromeW)); const h = mesh(crease(cyl(r, r * 1.1, 6)), M.chromeW); h.position.y = r * .7; g.add(h); return g; }

  // ---------- registry ----------
  const root = new THREE.Group(); scene.add(root);
  const P = {};
  function part(id, dir, win, pid) { const g = new THREE.Group(); root.add(g); P[id] = { g, dir: V(...dir), win }; g.userData.pid = pid || null; return g; }
  Object.assign(M, {
    body: std({ color: 0xb4bdc8, roughness: .32, metalness: .35, clearcoat: 1, clearcoatRoughness: .12 }),
    bodyW: std({ color: 0x2c333d, roughness: .34, metalness: .15, clearcoat: 1, clearcoatRoughness: .12 }, false),
    clearB: std({ color: 0xe4f1fa, roughness: .04, transparent: true, opacity: .15, side: THREE.DoubleSide, depthWrite: false, envMapIntensity: 2, clearcoat: 1 }, false),
    clearN: std({ color: 0xd4e6f2, roughness: .08, transparent: true, opacity: .26, side: THREE.DoubleSide, depthWrite: false, envMapIntensity: 1.5 }, false),
    shroud: std({ color: 0xc4cad2, roughness: .28, metalness: 1, side: THREE.DoubleSide, alphaMap: perf, alphaTest: .5, envMap: roomEnv }, false),
    steelW: std({ color: 0xcdd2d9, roughness: .24, metalness: 1, envMap: roomEnv }, false),
    filt: std({ color: 0xf3f4f1, roughness: .95, side: THREE.DoubleSide }, false),
    hepa: std({ color: 0xe7edf3, roughness: .95, side: THREE.DoubleSide }, false),
    impl: std({ color: 0xc9d1da, roughness: .3, metalness: .85, side: THREE.DoubleSide, envMap: roomEnv }, false),
    cell: std({ color: 0x2a7f9e, roughness: .32, clearcoat: .8 }, false),
    brA: std({ color: 0xe27a34, roughness: .7 }, false), brB: std({ color: 0x20242b, roughness: .7 }, false),
    dust: std({ color: 0xffffff, roughness: 1 }, false), cone: std({ color: 0xaab4c0, roughness: .3, metalness: .2, clearcoat: .8 }),
    duct: std({ color: 0x9fb4c6, roughness: .15, transparent: true, opacity: .42, side: THREE.DoubleSide, depthWrite: false, clearcoat: 1 }, false),
    red: std({ color: 0xc93a34, roughness: .5 }, false),
  });
  perf.repeat.set(5, 2.4);
  Object.assign(CUTC, { body: flat(0x59636f), cone: flat(0xdde4ec) });
  const latheY = (pts, n = 96, cr = .5) => lathe(pts, n, cr).rotateX(-PI / 2); // profile [r, y]
  const ringY = (r, t, m, y) => { const o = mesh(new THREE.TorusGeometry(r, t, 14, 120), m); o.rotation.x = PI / 2; o.position.y = y; return o; };

  const BR = .060, B0 = .315, B1 = .500, WZ = -.088, WR = .0175, HZ = .115, HY = .040;

  // ---------- floor, rug ----------
  {
    const wood = canvasTex(1024, 1024, (g, w, h) => { for (let r = 0; r < 8; r++) { let x = -rnd() * 300; while (x < w) { const L = 380 + rnd() * 300, b = 34 + rnd() * 16; g.fillStyle = `rgb(${b + 26 | 0},${b + 12 | 0},${b | 0})`; g.fillRect(x, r * 128, L, 128); for (let i = 0; i < 46; i++) { g.strokeStyle = `rgba(${rnd() < .5 ? '10,6,4' : '120,86,58'},${.04 + rnd() * .1})`; g.lineWidth = .6 + rnd() * 1.6; const y = r * 128 + rnd() * 128; g.beginPath(); g.moveTo(x, y); g.bezierCurveTo(x + L * .3, y + rnd() * 12 - 6, x + L * .6, y + rnd() * 12 - 6, x + L, y + rnd() * 8 - 4); g.stroke(); } g.fillStyle = 'rgba(0,0,0,.6)'; g.fillRect(x, r * 128, 2.5, 128); x += L; } g.fillStyle = 'rgba(0,0,0,.6)'; g.fillRect(0, r * 128, w, 2.5); } }, true); wood.repeat.set(1.6, 1.6);
    const fade = canvasTex(512, 512, (g) => { const gr = g.createRadialGradient(256, 256, 60, 256, 256, 256); gr.addColorStop(0, '#fff'); gr.addColorStop(.55, '#777'); gr.addColorStop(1, '#000'); g.fillStyle = gr; g.fillRect(0, 0, 512, 512); });
    const f = mesh(new THREE.CircleGeometry(1.3, 96), std({ map: wood, color: 0x8a8f98, roughness: .62, clearcoat: .12, envMapIntensity: .45, transparent: true, alphaMap: fade }, false)); f.rotation.x = -PI / 2; f.position.set(0, -.012, .05); f.receiveShadow = true; f.userData.noPick = true; scene.add(f);
  }
  const RX = .27, RZ0 = -.17, RZ1 = .38, tmp = new THREE.Matrix4(), q0 = new THREE.Quaternion(), e0 = new THREE.Euler();
  {
    const base = mesh(rbox(RX * 2, RZ1 - RZ0, .010, .012, .003), std({ color: 0x3a4452, roughness: 1 }, false)); base.rotation.x = -PI / 2; base.position.set(0, -.006, (RZ0 + RZ1) / 2); base.userData.noPick = true; scene.add(base);
    const N = HI > 1 ? 150000 : HI ? 80000 : 22000, k = HI > 1 ? .8 : HI ? 1.05 : 2.0, tg = new THREE.CylinderGeometry(.00055 * k, .0011 * k, .0105, 4, 1, true); tg.translate(0, .0048, 0);
    const t = new THREE.InstancedMesh(tg, std({ color: 0xffffff, roughness: 1 }, false), N), c = new THREE.Color();
    for (let i = 0; i < N; i++) {
      const x = (rnd() * 2 - 1) * (RX - .004), z = RZ0 + .004 + rnd() * (RZ1 - RZ0 - .008); e0.set((rnd() - .5) * .5, rnd() * 6.3, (rnd() - .5) * .5); q0.setFromEuler(e0); const s = .9 + rnd() * .18; const under = Math.abs(x) < .125 && z > .06 && z < .165; tmp.compose(V(x, under ? -.004 : -.001, z), q0, V(s, s * (under ? .8 : 1), s)); t.setMatrixAt(i, tmp);
      const ex = RX - Math.abs(x), ez = Math.min(z - RZ0, RZ1 - z), ed = Math.min(ex, ez), dm = (Math.abs(((x * 9 + z * 9) % 1 + 1) % 1 - .5) < .06 || Math.abs(((x * 9 - z * 9) % 1 + 1) % 1 - .5) < .06); c.set(ed > .020 && ed < .030 ? 0xaab4c0 : dm && ed > .04 ? 0x8f9bab : 0x46536a); const v = .86 + rnd() * .24; c.multiplyScalar(v); t.setColorAt(i, c);
    } t.receiveShadow = true; t.frustumCulled = false; scene.add(t);
  }

  // ---------- floor head ----------
  const head = part('head', [0, .07, .20], [.0, .5], 'nozzle');
  {
    const W = .262, prof = new THREE.Shape(); // z-y section of the shell, open at the bottom
    const o = [[-.058, -.026], [-.058, .006], [-.050, .020], [-.030, .027], [.020, .026], [.045, .017], [.057, .000], [.060, -.022]], n = o.map(([z, y], i) => { const k = .93; return [z * k, y * k - .0012]; }).reverse();
    prof.moveTo(...o[0]); const sp = new THREE.SplineCurve(o.map(p => new THREE.Vector2(...p))).getPoints(48), sn = new THREE.SplineCurve(n.map(p => new THREE.Vector2(...p))).getPoints(48); sp.forEach(p => prof.lineTo(p.x, p.y)); sn.forEach(p => prof.lineTo(p.x, p.y)); prof.closePath();
    const g = ext(prof, W, .0008, 1); g.translate(0, 0, -W / 2); g.rotateY(-PI / 2); const s = solid(g, 'body'); at(s, 0, HY, HZ); head.add(s);
    for (const x of [-1, 1]) { const c = new THREE.Shape(sp); const cg = ext(c, .004, .0008, 1); cg.rotateY(-PI / 2); const m = solid(cg, 'body'); at(m, x * (W / 2 - .002) + .002, HY, HZ); head.add(m); }
    const strip = mesh(rbox(W - .01, .006, .003, .002, .001), M.chrome); at(strip, 0, HY + .008, HZ + .0565); strip.rotation.x = -.25; head.add(strip);
    const lip = mesh(rbox(W - .004, .010, .006, .003, .001), M.gloss); at(lip, 0, HY - .024, HZ + .059); head.add(lip);
    for (const x of [-.10, .10]) { const w = mesh(cyl(.012, .012, 32), x < 0 ? M.rubberW : M.gloss); w.rotation.z = PI / 2; at(w, x, .014, HZ - .058); head.add(w); }
    for (let i = 0; i < 6; i++) { const l = new THREE.Mesh(rbox(.010, .0035, .002, .0015, .0005), new THREE.MeshBasicMaterial({ color: 0xeafaff, clippingPlanes: CLIP })); at(l, -.105 + i * .042, HY - .004, HZ + .0598); head.add(l); }
  }
  const brush = part('brush', [0, .0, .33], [.1, .7], 'brush'), roll = new THREE.Group();
  {
    roll.add(mesh(cyl(.0165, .238, 48).rotateZ(PI / 2), M.blackP)); for (const x of [-.122, .122]) { roll.add(at(mesh(cyl(.0095, .008, 32).rotateZ(PI / 2), M.chromeW), x, 0, 0)); }
    const NT = 74, bg = new THREE.CylinderGeometry(.0009, .0013, .0125, 6); for (let h = 0; h < 4; h++) { const I = new THREE.InstancedMesh(bg, h % 2 ? M.brB : M.brA, NT * 3); let n = 0; for (let i = 0; i < NT; i++) for (let k = 0; k < 3; k++) { const x = -.115 + i * .230 / (NT - 1), a = Math.abs(x) * 15 + h * PI / 2 + (k - 1) * .10; e0.set(a + (rnd() - .5) * .12, 0, (rnd() - .5) * .16); q0.setFromEuler(e0); tmp.compose(V(x + (rnd() - .5) * .001, .0222 * Math.cos(a), .0222 * Math.sin(a)), q0, V(1, .92 + rnd() * .16, 1)); I.setMatrixAt(n++, tmp); } I.castShadow = true; roll.add(I); }
    at(roll, 0, .034, HZ + .018); brush.add(roll);
  }
  const bm = part('bmotor', [0, .12, .10], [.1, .7], 'bmotor');
  {
    const m = new THREE.Group(); at(m, -.055, HY + .006, HZ - .034); bm.add(m); m.add(mesh(lathe([[0, -.03], [.0095, -.03], [.012, -.026], [.012, .026], [.0095, .03], [0, .03]], 48).rotateY(PI / 2), M.steelW)); m.add(at(mesh(cyl(.0122, .012, 40).rotateZ(PI / 2), M.copper), .012, 0, 0)); m.add(at(mesh(cyl(.002, .024, 16).rotateZ(PI / 2), M.chromeW), .04, 0, 0)); const pu = mesh(cyl(.0055, .010, 32).rotateZ(PI / 2), M.aluW); at(pu, .050, 0, 0); m.add(pu); bm.userData.pu = pu;
    // toothed belt from the little motor to the roll (at x = -.005)
    const y1 = HY + .006, z1 = HZ - .034, y2 = .034, z2 = HZ + .018, r1 = .0058, r2 = .0172, d = Math.hypot(z2 - z1, y2 - y1), th = Math.atan2(y2 - y1, z2 - z1), be = Math.acos((r1 - r2) / d), pts = []; for (let i = 0; i <= 40; i++) { const a = th + be + (2 * PI - 2 * be) * i / 40; pts.push([0, y1 + r1 * Math.sin(a), z1 + r1 * Math.cos(a)]); } for (let i = 0; i <= 60; i++) { const a = th - be + 2 * be * i / 60; pts.push([0, y2 + r2 * Math.sin(a), z2 + r2 * Math.cos(a)]); }
    const c = new THREE.CatmullRomCurve3(pts.map(p => V(...p)), true), pos = [], uv = [], ix = []; const N = 260, w = .0042, t = .0016; for (let i = 0; i <= N; i++) { const p = c.getPointAt(i / N % 1), tn = c.getTangentAt(i / N % 1), nn = V(0, tn.z, -tn.y); for (const [a, b] of [[-w, 0], [w, 0], [w, t], [-w, t], [-w, 0]]) { pos.push(a, p.y - nn.y * b, p.z - nn.z * b); uv.push(i / N * 40, a > 0 ? 1 : 0); } } for (let i = 0; i < N; i++) for (let k = 0; k < 4; k++) { const a = i * 5 + k; ix.push(a, a + 1, a + 5, a + 1, a + 6, a + 5); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals(); const bt = canvasTex(32, 8, (g) => { g.fillStyle = '#15181d'; g.fillRect(0, 0, 32, 8); g.fillStyle = '#5b6572'; g.fillRect(0, 0, 12, 8); }, true); const b = mesh(g, std({ map: bt, roughness: .8, side: THREE.DoubleSide }, false)); b.position.x = -.005; bm.add(b); bm.userData.bt = bt;
  }

  // ---------- neck + wand (shown shorter) ----------
  const wand = part('wand', [0, .0, -.10], [.15, .7], 'wand');
  const neckC = new THREE.CatmullRomCurve3([[0, .058, HZ - .030], [0, .074, HZ - .066], [0, .092, .010], [0, .122, -.040], [0, .160, WZ + .006], [0, .195, WZ]].map(p => V(...p)));
  {
    wand.add(mesh(new THREE.TubeGeometry(neckC, 80, WR + .001, 40, false), M.clearN)); for (let i = 0; i < 20; i++) { const u = .06 + i / 19 * .74, r = mesh(new THREE.TorusGeometry(WR + .0016, .0011, 8, 48), M.greyP); r.position.copy(neckC.getPointAt(u)); r.quaternion.setFromUnitVectors(V(0, 0, 1), neckC.getTangentAt(u)); wand.add(r); }
    const tb = solid(latheY([[WR - .0018, .185], [WR + .0006, .185], [WR + .0006, .445], [WR - .0018, .445]], 64), 'steelS'); tb.position.z = WZ; wand.add(tb);
    for (const y of [.190, .438]) { const c = solid(latheY([[WR, y - .010], [WR + .0045, y - .010], [WR + .0045, y + .010], [WR, y + .010]], 64), 'body'); c.position.z = WZ; wand.add(c); }
    const bt = mesh(rbox(.012, .018, .006, .003, .001), M.chrome); at(bt, 0, .215, WZ - WR - .003); wand.add(bt);
  }
  // ---------- cyclone inlet: enters along the bin wall ----------
  const inlet = part('inlet', [.03, .05, -.07], [.2, .75], 'inlet');
  const inC = new THREE.CatmullRomCurve3([[0, .440, WZ], [.001, .462, WZ + .001], [.012, .476, WZ + .010], [.030, .480, WZ + .030], [.043, .480, WZ + .056]].map(p => V(...p)));
  { inlet.add(mesh(new THREE.TubeGeometry(inC, 60, .0135, 32, false), M.duct)); for (const u of [.02]) { const r = mesh(new THREE.TorusGeometry(.0143, .0018, 10, 48), M.greyP); r.position.copy(inC.getPointAt(u)); r.quaternion.setFromUnitVectors(V(0, 0, 1), inC.getTangentAt(u)); inlet.add(r); } }

  // ---------- bin, lid ----------
  const bin = part('bin', [.0, 0, .21], [.2, .8], 'bin');
  { bin.add(mesh(new THREE.CylinderGeometry(BR, BR, B1 - B0, 128, 1, true).translate(0, (B0 + B1) / 2, 0), M.clearB)); bin.add(mesh(new THREE.CylinderGeometry(BR - .0022, BR - .0022, B1 - B0, 128, 1, true).translate(0, (B0 + B1) / 2, 0), M.clearB)); bin.add(ringY(BR, .0030, M.bodyW, B1)); bin.add(ringY(BR - .001, .0022, M.clearN, B0 + .002)); const mk = mesh(rbox(.018, .0014, .001, .0006, .0002), M.whiteP); at(mk, 0, B0 + .07, BR + .0005); bin.add(mk); }
  const lid = part('lid', [0, -.07, .21], [.2, .8], 'lid');
  { lid.add(mesh(latheY([[0, B0 - .008], [BR - .002, B0 - .008], [BR + .003, B0 - .004], [BR + .003, B0 + .001], [BR - .003, B0 + .001], [BR - .004, B0 - .002], [0, B0 - .002]], 128), M.bodyW)); lid.add(ringY(BR - .003, .0014, M.rubberW, B0 + .001)); const l = mesh(rbox(.026, .034, .007, .005, .002), M.whiteP); at(l, 0, B0 + .010, BR + .006); lid.add(l); const h = mesh(cyl(.0042, .036, 24).rotateZ(PI / 2), M.chromeW); at(h, 0, B0 - .003, -BR - .004); lid.add(h); }
  // ---------- mesh shroud with skirt, fine dust collector ----------
  const shroud = part('shroud', [0, .02, .075], [.25, .85], 'shroud');
  { shroud.add(mesh(new THREE.CylinderGeometry(.0305, .0305, .088, 96, 1, true).translate(0, .447, 0), M.shroud)); for (const y of [.4925, .4025]) shroud.add(mesh(latheY([[.029, y - .003], [.0325, y - .003], [.0325, y + .003], [.029, y + .003]], 96), M.blackP)); shroud.add(mesh(latheY(shell([[.031, .401], [.036, .392], [.043, .380]], .0016), 96), M.bodyW)); shroud.add(mesh(new THREE.CylinderGeometry(.0135, .0135, .175, 48, 1, true).translate(0, .4035, 0), M.clearN)); }
  // ---------- ring of small cyclones ----------
  const cones = part('cones', [0, .06, .0], [.2, .75], 'cones'); const NCY = 10, CR = .0405, CY1 = .560, CY0 = .503;
  { const g = latheY(shell([[.0030, 0], [.0044, .010], [.0118, .046], [.0118, .057]], .0014), 40); for (let i = 0; i < NCY; i++) { const a = (i + .5) / NCY * 2 * PI, h = new THREE.Group(); h.rotation.y = -a; const c = solid(g, 'cone'); at(c, CR, CY0, 0); c.rotation.z = -.16; h.add(c); cones.add(h); } cones.add(solid(latheY([[0, .497], [.034, .497], [.034, .501], [0, .501]], 96), 'body')); cones.add(solid(latheY([[.0545, .502], [.0575, .502], [.0575, .5665], [.0545, .5665]], 128), 'body')); cones.add(solid(latheY([[.0, .5605], [.0555, .5605], [.0555, .5635], [.0, .5635]], 96), 'body')); }

  // ---------- motor body ----------
  const shellP = part('shell', [-.0, .40, 0], [0, .5]);
  const Y0 = .565, Y1 = .735, SR = .057;
  { shellP.add(solid(latheY([[SR - .003, Y0], [SR, Y0], [SR, Y1 - .034], [SR - .003, Y1 - .034]], 128), 'body')); shellP.add(solid(latheY([[0, Y1 - .002], [SR - .012, Y1 - .002], [SR - .002, Y1 - .008], [SR, Y1 - .012], [SR, Y1 - .006], [SR - .010, Y1 + .004], [0, Y1 + .005]], 128), 'body')); shellP.add(ringY(SR + .0002, .0016, M.chrome, Y0 + .010)); for (let i = 0; i < 40; i++) { const a = i / 40 * 2 * PI, v = mesh(new THREE.BoxGeometry(.003, .024, .0026), M.body); at(v, Math.cos(a) * (SR - .0016), Y1 - .023, Math.sin(a) * (SR - .0016)); v.rotation.y = -a; shellP.add(v); } }
  function pleat(r0, r1, n, h) { const v = [], ix = []; for (let i = 0; i <= n * 2; i++) { const a = i / (n * 2) * 2 * PI, r = i % 2 ? r0 : r1; v.push(r * Math.cos(a), -h / 2, r * Math.sin(a), r * Math.cos(a), h / 2, r * Math.sin(a)); if (i < n * 2) { const k = i * 2; ix.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setIndex(ix); const o = g.toNonIndexed(); o.computeVertexNormals(); return o; }
  const filter = part('filter', [0, .125, 0], [.15, .7], 'filter');
  { const f = mesh(pleat(.030, .048, 46, .020), M.filt); f.position.y = .582; filter.add(f); for (const y of [.5715, .5925]) filter.add(mesh(latheY([[.027, y - .0012], [.0505, y - .0012], [.0505, y + .0012], [.027, y + .0012]], 96), M.whiteP)); const tab = mesh(rbox(.012, .014, .003, .003, .001), M.whiteP); at(tab, .0, .588, .052); filter.add(tab); }
  const fan = part('fan', [0, .175, 0], [.1, .65], 'fan'), spin = new THREE.Group(); fan.add(spin);
  {
    spin.add(mesh(latheY([[0, .607], [.0425, .607], [.0425, .6086], [.014, .6102], [0, .6102]], 96), M.impl)); spin.add(mesh(latheY(shell([[.0425, .5985], [.026, .5975], [.0185, .5955]], .0011), 96), M.clearN)); spin.add(mesh(latheY([[0, .594], [.004, .5945], [.008, .598], [.011, .607], [0, .607]], 48, 1), M.chromeW));
    for (let i = 0; i < 12; i++) { const g = new THREE.PlaneGeometry(1, 1, 24, 2), p = g.attributes.position; for (let k = 0; k < p.count; k++) { const u = p.getX(k) + .5, v = p.getY(k) + .5, r = .0095 + u * .0325, a = i / 12 * 2 * PI - 1.15 * u - .25 * (1 - u) * v; p.setXYZ(k, r * Math.cos(a), .607 - v * (.0112 - .0026 * u), r * Math.sin(a)); } g.computeVertexNormals(); spin.add(mesh(g, M.impl)); }
  }
  const motor = part('motor', [0, .235, 0], [.05, .6], 'motor'), rotor = new THREE.Group(); motor.add(rotor);
  {
    const st = new THREE.Shape(); st.absarc(0, 0, .0345, 0, 2 * PI); const ho = new THREE.Path(); ho.absarc(0, 0, .0285, 0, 2 * PI, true); st.holes.push(ho); const sg = ext(st, .030, 0, 1, 64).rotateX(-PI / 2); const s = mesh(sg, M.lam); s.position.y = .6235; motor.add(s);
    for (let i = 0; i < 6; i++) { const h = new THREE.Group(); h.rotation.y = i * PI / 3 + .3; h.add(at(mesh(new THREE.BoxGeometry(.017, .030, .0058), M.lam), .0215, .6385, 0)); for (let k = 0; k < 9; k++) { const c = mesh(new THREE.TorusGeometry(.0072, .00115, 8, 32), M.copper); c.scale.set(1, 2.6, 1); c.rotation.y = PI / 2; at(c, .0160 + k * .00138, .6385, 0); h.add(c); } motor.add(h); }
    rotor.add(at(mesh(cyl(.0028, .078, 20), M.chromeW), 0, .640, 0)); rotor.add(at(mesh(cyl(.0112, .031, 40), M.steelW), 0, .6385, 0)); for (let i = 0; i < 4; i++) { const m = mesh(new THREE.CylinderGeometry(.0122, .0122, .029, 16, 1, true, i * PI / 2, 1.3), i % 2 ? M.blackP : M.alu); m.material = i % 2 ? M.blackP : M.aluW; m.position.y = .6385; rotor.add(m); }
    for (const y of [.6165, .6605]) { motor.add(mesh(latheY([[.0065, y - .0025], [.0088, y - .0025], [.0088, y + .0025], [.0065, y + .0025]], 48), M.chromeW)); for (let i = 0; i < 8; i++) { const a = i / 8 * 2 * PI; motor.add(at(mesh(new THREE.SphereGeometry(.0013, 12, 8), M.chromeW), .0052 * Math.cos(a), y, .0052 * Math.sin(a))); } }
    motor.add(at(mesh(cyl(.034, .0018, 64), std({ color: 0x0f6b4a, roughness: .45, clearcoat: .5 }, false)), 0, .674, 0)); for (let i = 0; i < 6; i++) { const a = i / 6 * 2 * PI + .2, c = mesh(rbox(.007, .006, .003, .0006, .0003), M.blackP); c.rotation.set(-PI / 2, 0, a); at(c, .0245 * Math.cos(a), .6765, .0245 * Math.sin(a)); motor.add(c); } for (const [x, z] of [[.010, .009], [.010, -.009], [-.010, 0]]) { motor.add(at(mesh(cyl(.0046, .011, 24), M.blackP), x, .6805, z)); motor.add(at(mesh(cyl(.0042, .0006, 24), M.chromeW), x, .6862, z)); }
    [M.red, M.whiteP, M.blackP].forEach((m, i) => motor.add(mesh(tube([[.018 + i * .001, .656, .016 - i * .007], [.031, .664, .018 - i * .008], [.028, .674, .016 - i * .008]], .0011, 24, 8), m)));
  }
  const hepa = part('hepa', [0, .30, 0], [.05, .55], 'hepa');
  { const f = mesh(pleat(.040, .0525, 60, .021), M.hepa); f.position.y = Y1 - .023; hepa.add(f); for (const y of [Y1 - .0345, Y1 - .0115]) hepa.add(mesh(latheY([[.038, y - .001], [.0535, y - .001], [.0535, y + .001], [.038, y + .001]], 96), M.whiteP)); }

  // ---------- handle, trigger, battery ----------
  const handle = part('handle', [0, .14, -.18], [.1, .6]);
  { const hc = [[0, .722, -.045], [0, .752, -.072], [0, .757, -.112], [0, .733, -.150], [0, .685, -.170], [0, .620, -.172], [0, .560, -.168]]; handle.add(mesh(tube(hc, .0135, 120, 28), M.bodyW)); handle.add(mesh(tube([[0, .740, -.158], [0, .690, -.1805], [0, .620, -.183], [0, .572, -.179]], .0068, 60, 16), M.rubberW)); const tr = mesh(rbox(.010, .030, .010, .003, .001), M.whiteP); at(tr, 0, .668, -.154); tr.rotation.x = .1; handle.add(tr); const arm = solid(rbox(.034, .026, .096, .008, .003), 'body'); at(arm, 0, .583, -.103); handle.add(arm); }
  const batt = part('battery', [0, .02, -.20], [.15, .7], 'battery');
  {
    const BZ = -.170, bs = solid(ext(rrect(.066, .056, .012), .118, .003, 3).rotateX(-PI / 2), 'body'); // lower half stays open: a clear window case
    const win = mesh(ext(rrect(.066, .056, .012), .100, .002, 2).rotateX(-PI / 2), M.clearN); at(win, 0, .448, BZ); batt.add(win); const cap = solid(ext(rrect(.068, .058, .012), .012, .003, 2).rotateX(-PI / 2), 'body'); at(cap, 0, .545, BZ); batt.add(cap); const bot = mesh(ext(rrect(.068, .058, .012), .010, .003, 2).rotateX(-PI / 2), M.bodyW); at(bot, 0, .440, BZ); batt.add(bot);
    for (const x of [-.0205, 0, .0205]) for (const z of [-.0112, .0112]) { batt.add(at(mesh(cyl(.0092, .066, 40), M.cell), x, .486, BZ + z)); batt.add(at(mesh(cyl(.0088, .0016, 40), M.whiteP), x, .5195, BZ + z)); batt.add(at(mesh(cyl(.0034, .0018, 24), M.chromeW), x, .521, BZ + z)); }
    for (const z of [-.0112, .0112]) batt.add(at(mesh(rbox(.050, .0062, .0007, .002, .0002).rotateX(-PI / 2), M.steelW), 0, .5224, BZ + z)); const pb = mesh(rbox(.054, .040, .0016, .002, .0003).rotateX(-PI / 2), std({ color: 0x0f6b4a, roughness: .45, clearcoat: .5 }, false)); at(pb, 0, .530, BZ); batt.add(pb); for (let i = 0; i < 5; i++) { const c = mesh(rbox(.006, .005, .0026, .0005, .0002).rotateX(-PI / 2), M.blackP); at(c, -.018 + i * .009, .532, BZ + (i % 2 ? .008 : -.008)); batt.add(c); }
    const led = new THREE.Mesh(rbox(.024, .003, .001, .0014, .0003), new THREE.MeshBasicMaterial({ color: 0x35D6FF })); at(led, 0, .552, BZ + .030); batt.add(led);
    [[M.red, .005], [M.blackP, -.001]].forEach(([m, x]) => batt.add(mesh(tube([[x, .532, BZ + .014], [x, .560, BZ + .030], [x, .592, -.11], [x, .610, -.062], [x + .004, .650, -.0425], [x + .006, .672, -.032]], .0017, 80, 10), m)));
  }

  // ---------- dust pile ----------
  const pile = new THREE.Group(); lid.add(pile); pile.position.y = B0 + .001; const pcol = [0xb0a89c, 0x9a9287, 0xc4bcb0, 0x857d73, 0xcfc8bc, 0x9da1a6];
  const R = BR - .0035, nz = (x, z) => .5 + .22 * Math.sin(x * 130 + 1) * Math.cos(z * 110) + .16 * Math.sin(x * 260 + z * 210) + .12 * Math.cos(z * 330 - x * 90);
  {
    const felt = canvasTex(1024, 512, (g, w, h) => { g.fillStyle = '#a49d93'; g.fillRect(0, 0, w, h); for (let i = 0; i < 90; i++) { const x = rnd() * w, y = rnd() * h, q = 20 + rnd() * 90, v = 120 + rnd() * 90 | 0, gr = g.createRadialGradient(x, y, 0, x, y, q); gr.addColorStop(0, `rgba(${v},${v - 6},${v - 14},.35)`); gr.addColorStop(1, `rgba(${v},${v - 6},${v - 14},0)`); g.fillStyle = gr; g.fillRect(0, 0, w, h); } for (let i = 0; i < 30000; i++) { const v = 95 + rnd() * 130 | 0; g.fillStyle = `rgba(${v},${v - 4},${v - 11},${.2 + rnd() * .5})`; g.fillRect(rnd() * w, rnd() * h, 1 + rnd() * 1.4, 1 + rnd()); } for (let i = 0; i < 2600; i++) { const v = 130 + rnd() * 100 | 0; g.strokeStyle = rnd() < .05 ? 'rgba(50,38,30,.7)' : `rgba(${v},${v - 3},${v - 9},${.25 + rnd() * .4})`; g.lineWidth = .6 + rnd() * .8; let x = rnd() * w, y = rnd() * h, q = rnd() * 6.283; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 6; k++) { q += (rnd() - .5) * 1.4; x += Math.cos(q) * 9; y += Math.sin(q) * 6; g.lineTo(x, y); } g.stroke(); } }, true);
    const feltN = normalTex(512, 512, (g, w, h) => { g.fillStyle = '#707070'; g.fillRect(0, 0, w, h); for (let i = 0; i < 9000; i++) { const v = 60 + rnd() * 150 | 0; g.strokeStyle = `rgba(${v},${v},${v},.4)`; g.lineWidth = 1 + rnd() * 1.5; const x = rnd() * w, y = rnd() * h, q = rnd() * 6.283; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(q) * 12, y + Math.sin(q) * 12); g.stroke(); } }, 1.8);
    const side = felt.clone(); side.needsUpdate = true; side.repeat.set(4, .5); const topT = felt.clone(); topT.needsUpdate = true; topT.repeat.set(1.3, 2.6); const sN = feltN.clone(); sN.needsUpdate = true; sN.repeat.set(9, 1); const tN = feltN.clone(); tN.needsUpdate = true; tN.repeat.set(3, 3);
    const g = new THREE.CylinderGeometry(R, R, 1, 128, 1, true).translate(0, .5, 0); pile.userData.side = mesh(g, std({ color: 0xa8a39c, map: side, normalMap: sN, roughness: 1 }, false)); pile.add(pile.userData.side);
    const tg = new THREE.RingGeometry(.0002, R, 128, 48).rotateX(-PI / 2), p = tg.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i); p.setY(i, .015 * (nz(x, z) - .5) + .0011 * Math.sin(x * 620 + 2 * Math.sin(z * 500)) * Math.cos(z * 560)); } tg.computeVertexNormals(); const topG = new THREE.Group(); pile.add(topG); pile.userData.top = topG; topG.add(mesh(tg, std({ color: 0xa8a39c, map: topT, normalMap: tN, roughness: 1 }, false)));
    const c = new THREE.Color(), NB = HI ? 5200 : 2200, b = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(.00055, 0), std({ color: 0xffffff, roughness: 1 }, false), NB); for (let i = 0; i < NB; i++) { const rr = R * Math.sqrt(rnd()) * .99, a = rnd() * 2 * PI, s = .5 + Math.pow(rnd(), 4) * 2, x = rr * Math.cos(a), z = rr * Math.sin(a); tmp.compose(V(x, .015 * (nz(x, z) - .5) + .0012, z), q0, V(s, s, s)); b.setMatrixAt(i, tmp); c.set(pcol[i % 6]).multiplyScalar(.72 + rnd() * .3); b.setColorAt(i, c); } topG.add(b); pile.userData.topG = topG;
    const hm = [0x3a2a20, 0x6d4d33, 0xb79a6c].map(h => std({ color: h, roughness: .8 }, false)); for (let i = 0; i < 26; i++) { const a = rnd() * 2 * PI, r = R * .85 * Math.sqrt(rnd()); let x = r * Math.cos(a), z = r * Math.sin(a), d = rnd() * 6; const pts = []; for (let k = 0; k < 7; k++) { pts.push([x, .015 * (nz(x, z) - .5) + .002 + rnd() * .003, z]); d += (rnd() - .5) * 1.7; x += Math.cos(d) * .008; z += Math.sin(d) * .008; const l = Math.hypot(x, z); if (l > R * .94) { x *= R * .94 / l; z *= R * .94 / l; } } topG.add(mesh(tube(pts, .00014, 30, 4), hm[i % 3])); }
  }
  pile.traverse(o => o.userData.noHi = true);

  // ---------- moving dirt ----------
  const ND = HI > 1 ? 7000 : HI ? 5000 : 2600, dG = new THREE.IcosahedronGeometry(.00042, 0), dust = new THREE.InstancedMesh(dG, M.dust, ND), dcol = [0xb9b0a3, 0xa39b90, 0xcfc7ba, 0x8c857c, 0xddd5c8, 0xa9adb3]; dust.frustumCulled = false; scene.add(dust); dust.userData.noPick = true;
  const ds = Array.from({ length: ND }, () => ({ ph: rnd(), x0: (rnd() * 2 - 1) * .115, z0: HZ + .085 + rnd() * .15, r: rnd(), s: .55 + Math.pow(rnd(), 4) * 2.2, w: rnd() * 6.283, q: new THREE.Quaternion().setFromEuler(new THREE.Euler(rnd() * 6, rnd() * 6, rnd() * 6)), sx: .6 + rnd() * .8, clog: rnd() })); { const c = new THREE.Color(); for (let i = 0; i < ND; i++) { c.set(dcol[i % 6]); dust.setColorAt(i, c); } }
  // dust, lint and hair on the rug and in the air
  const blobs = Array.from({ length: 9 }, () => [(rnd() * 2 - 1) * .11, HZ + .085 + rnd() * .14, .014 + rnd() * .03]);
  const patch = () => { if (rnd() < .25) return { x: (rnd() * 2 - 1) * .14, z: HZ + .072 + rnd() * .17 }; const b = blobs[Math.floor(rnd() * 9)], a = rnd() * 6.283, q = b[2] * Math.sqrt(-2 * Math.log(1 - rnd() * .95)) * .55; return { x: Math.max(-.2, Math.min(.2, b[0] + q * Math.cos(a) * 1.4)), z: Math.max(HZ + .066, b[1] + q * Math.sin(a)) }; };
  const lintTex = canvasTex(256, 256, (g) => { g.clearRect(0, 0, 256, 256); const gr = g.createRadialGradient(128, 128, 4, 128, 128, 92); gr.addColorStop(0, 'rgba(198,194,188,.8)'); gr.addColorStop(.5, 'rgba(188,184,178,.36)'); gr.addColorStop(1, 'rgba(185,181,175,0)'); g.fillStyle = gr; g.fillRect(0, 0, 256, 256); for (let i = 0; i < 260; i++) { const v = 165 + rnd() * 80 | 0; g.strokeStyle = `rgba(${v},${v - 3},${v - 9},${.25 + rnd() * .5})`; g.lineWidth = .7 + rnd() * .9; let a = rnd() * 6.283, d = rnd() * 60, x = 128 + d * Math.cos(a), y = 128 + d * Math.sin(a), h = rnd() * 6.283; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 7; k++) { h += (rnd() - .5) * 1.7; x += Math.cos(h) * 11; y += Math.sin(h) * 11; g.lineTo(x, y); } g.stroke(); } }, true);
  const lintM = std({ color: 0xffffff, map: lintTex, transparent: true, alphaTest: .06, depthWrite: false, side: THREE.DoubleSide, roughness: 1, envMapIntensity: .8 }, false), lintG = new THREE.PlaneGeometry(1, 1, 4, 4); { const p = lintG.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, .16 * Math.sin(p.getX(i) * 5) * Math.cos(p.getY(i) * 4)); lintG.computeVertexNormals(); }
  const hairG = tube([[-.011, 0, 0], [-.005, .0022, .003], [.001, -.0008, .001], [.006, .001, -.003], [.012, 0, .001]], .00013, 24, 4), hairM = std({ color: 0xffffff, roughness: .7 }, false), hcol = [0x3a2a20, 0x6d4d33, 0xb79a6c, 0x1f1b19];
  const NL = 70, NH = 60, lintI = new THREE.InstancedMesh(lintG, lintM, NL), hairI = new THREE.InstancedMesh(hairG, hairM, NH); for (const o of [lintI, hairI]) { o.frustumCulled = false; o.userData.noPick = true; scene.add(o); } { const c = new THREE.Color(); for (let i = 0; i < NH; i++) hairI.setColorAt(i, c.set(hcol[i % 4])); }
  const mk = (n, k) => Array.from({ length: n }, (_, i) => ({ fly: i < k, ...patch(), ph: rnd(), x0: (rnd() * 2 - 1) * .10, z0: HZ + .09 + rnd() * .12, r: rnd(), w: rnd() * 6.283, s: .7 + rnd() * .8, a: rnd() * 6.283, k: rnd(), clog: rnd() })), ls = mk(NL, 34), hs = mk(NH, 26);
  const NR = HI > 1 ? 9000 : HI ? 6500 : 3000, rugD = new THREE.InstancedMesh(dG, M.dust, NR), rs = Array.from({ length: NR }, (_, i) => ({ ...patch(), s: .6 + Math.pow(rnd(), 4) * 2.6, q: new THREE.Quaternion().setFromEuler(new THREE.Euler(rnd() * 6, rnd() * 6, rnd() * 6)), k: rnd() })); rugD.frustumCulled = false;  rugD.userData.noPick = true; scene.add(rugD); { const c = new THREE.Color(); for (let i = 0; i < NR; i++) { c.set(dcol[(i * 5 + 1) % 6]); rugD.setColorAt(i, c); } }
  { // soft lint lying on the pile
    const L = new THREE.InstancedMesh(lintG, lintM, 170); for (let i = 0; i < 170; i++) { const rr = R * .86 * Math.sqrt(rnd()), a = rnd() * 6.283, x = rr * Math.cos(a), z = rr * Math.sin(a), s = .012 + rnd() * .016; e0.set(-PI / 2 + (rnd() - .5) * 1.3, (rnd() - .5) * 1.3, rnd() * 6.283); q0.setFromEuler(e0); tmp.compose(V(x, .015 * (nz(x, z) - .5) + .003 + rnd() * .003, z), q0, V(s, s, s)); L.setMatrixAt(i, tmp); } L.userData.noPick = true; pile.userData.topG.add(L);
  }
  // air: glowing dashes that run along the real path
  const airTex = canvasTex(256, 4, (g, w, h) => { const gr = g.createLinearGradient(0, 0, w, 0); gr.addColorStop(0, 'rgba(0,0,0,1)'); gr.addColorStop(.42, 'rgba(0,0,0,1)'); gr.addColorStop(.94, '#ffffff'); gr.addColorStop(1, 'rgba(0,0,0,1)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); });
  const airs = []; function air(pts, r, rep, sp, grp, k = 1, n = 160) { const t = airTex.clone(); t.needsUpdate = true; t.repeat.set(rep, 1); t.offset.x = rnd(); const m = mesh(tube(pts, r, n, 8), new THREE.MeshBasicMaterial({ color: 0x35D6FF, map: t, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false })); m.castShadow = false; m.userData.noPick = m.userData.noHi = true; P[grp].g.add(m); airs.push({ m, t, sp, k, grp, o: t.offset.x }); }
  for (let i = 0; i < 22; i++) { const a = -PI * .02 + (PI * 1.04) * (i + .5) / 22, r = .16 + (i % 3) * .035, y = .018 + (i % 4) * .012, x = Math.cos(a) * r, z = HZ + .05 + Math.sin(a) * r; air([[x * 1.15, y * 1.25, z * 1.0 + Math.sin(a) * .03], [x * .8, y * .62, HZ + .05 + Math.sin(a) * r * .72], [x * .55, .020, HZ + .058 + Math.sin(a) * r * .28], [x * .38, .012, HZ + .035], [x * .28, .022, HZ - .01]], .0008, 1.2, 1.5, 'head', 1, 60); }
  for (let i = 0; i < 3; i++) { const o = i * 2.1, pts = []; for (let k = 0; k <= 16; k++) { const u = k / 16, p = neckC.getPointAt(u), t = neckC.getTangentAt(u), n1 = V(1, 0, 0), n2 = t.clone().cross(n1); const a = o + u * 5; pts.push(p.clone().addScaledVector(n1, .009 * Math.cos(a)).addScaledVector(n2, .009 * Math.sin(a)).toArray()); } for (let k = 1; k <= 10; k++) { const a = o + 5 + k * .55; pts.push([.009 * Math.cos(a), .195 + k * .024, WZ + .009 * Math.sin(a)]); } air(pts, .0010, 3, 1.7, 'wand'); }
  for (let i = 0; i < 4; i++) { const pts = []; const A0 = .10 * i; for (let k = 0; k <= 90; k++) { const u = k / 90, a = -.62 + A0 + u * 2 * PI * 3.4, r = BR - .007 - .004 * (i % 2) - u * .006; pts.push([r * Math.cos(a), .482 - .004 * i - u * .125, r * Math.sin(a)]); } air(pts, .0010, 7, 1.25, 'bin', .9, 420); }
  for (let i = 0; i < NCY; i++) { const a = (i + .5) / NCY * 2 * PI, c = Math.cos(a), s = Math.sin(a), pts = []; pts.push([.028 * c, .45, .028 * s], [.024 * c, .485, .024 * s], [.030 * c, .535, .030 * s]); for (let k = 0; k <= 22; k++) { const u = k / 22, r = .0085 * (1 - u * .75), b = u * 2 * PI * 3; pts.push([(CR + .006 * (1 - u)) * c + r * Math.cos(b) * c - r * Math.sin(b) * s, .553 - u * .04, (CR + .006 * (1 - u)) * s + r * Math.cos(b) * s + r * Math.sin(b) * c]); } air(pts, .0006, 3, 1.3, 'cones', .8, 160); }
  for (let i = 0; i < 12; i++) { const a = i / 12 * 2 * PI, c = Math.cos(a), s = Math.sin(a); air([[.040 * c, .562, .040 * s], [.051 * c, .582, .051 * s], [.030 * c, .5835, .030 * s], [.012 * c, .590, .012 * s], [.012 * c, .598, .012 * s]], .0007, 1, 1.2, 'filter', .9, 60); air([[.040 * c, .606, .040 * s], [.050 * c, .612, .050 * s], [.046 * c, .64, .046 * s], [.036 * c, .69, .036 * s], [.040 * c, .712, .040 * s], [.062 * c, .713, .062 * s], [.105 * c, .722, .105 * s]], .0008, 1.6, 1.2, 'shell', .8, 90); }

  // ---------- highlight overlays ----------
  const hiA = new THREE.MeshBasicMaterial({ color: 0x35D6FF, transparent: true, opacity: 0, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, clippingPlanes: null });
  const hiB = new THREE.MeshBasicMaterial({ color: 0x35D6FF, transparent: true, opacity: 0, depthWrite: false, depthTest: false });
  const hiAc = hiA.clone(), hiBc = hiB.clone(); hiAc.clippingPlanes = hiBc.clippingPlanes = CLIP;
  const HI_ = {}; const pickables = [];
  scene.updateMatrixWorld(true);
  root.traverse(o => { if (!o.isMesh || o.isInstancedMesh) return; let q = o, pid = null, bad = false; while (q) { if (q.userData.pid && !pid) pid = q.userData.pid; if (q.userData.noHi) bad = true; q = q.parent; } o.userData.part = pid; const m = Array.isArray(o.material) ? o.material[0] : o.material; o.userData.clipped = !!(m.clippingPlanes && m.clippingPlanes.includes(cutPlane)); if (!o.userData.noPick) pickables.push(o); if (pid && !bad && !(o.parent && o.parent.userData.noHi)) (HI_[pid] ??= []).push(o); });
  const hiMesh = {}; for (const id in HI_) hiMesh[id] = HI_[id].flatMap(o => [o.userData.clipped ? hiAc : hiA, o.userData.clipped ? hiBc : hiB].map(m => { const h = new THREE.Mesh(o.geometry, m); h.visible = false; h.renderOrder = 20; h.raycast = () => { }; o.add(h); return h; }));
  let hiOn = null; function highlight(id) { if (hiOn === id) return; if (hiOn && hiMesh[hiOn]) hiMesh[hiOn].forEach(h => h.visible = false); hiOn = id; if (id && hiMesh[id]) hiMesh[id].forEach(h => h.visible = true); }
  // ---------- state ----------
  const S = { time: 0, flow: 1, power: 1, roll: 0, rotor: 0, pile: .35, clog: 0, clean: 0, exp: 0, cutX: .2, hi: 0, air: 1, wall: 1 };
  const ease = x => x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x), seg = (t, a, b) => ease((t - a) / (b - a));
  const vP = V(0, 0, 0), vQ = V(0, 0, 0), vS = V(0, 0, 0), WX = V(1, 0, 0);
  const pathC = new THREE.CurvePath(); pathC.add(neckC); pathC.add(new THREE.LineCurve3(V(0, .195, WZ), V(0, .440, WZ))); pathC.add(inC);
  const PATH = pathC.getSpacedPoints(220), pileTop = () => .010 + S.pile * .062;
  function route(u, d, out) { // u 0..1 along the real way of the dirt; returns a scale
    if (u < .16) { const k = u / .16, e = k * k; out.set(d.x0 * (1 - .72 * e), .006 + .010 * Math.sin(k * 2.2) + .012 * e, d.z0 + (HZ + .012 - d.z0) * e); return Math.min(1, k * 6); }
    if (u < .42) { const k = (u - .16) / .26, f = k * 220, i = Math.min(219, f | 0); out.lerpVectors(PATH[i], PATH[i + 1], f - i); const r = .0105 * Math.sqrt(d.r), a = d.w + k * 9; const q = Math.min(1, k * 8); out.x += r * Math.cos(a) * q; out.z += r * Math.sin(a) * q * .8; if (k < .12) out.x += d.x0 * .28 * (1 - k / .12); return 1; }
    const k = (u - .42) / .58, y1 = B0 + .002 + pileTop(), a = -.64 + 2 * PI * 5.2 * (1 - Math.pow(1 - k, 1.35)) + (d.w - 3.14) * .10, r = BR - .0045 - .010 * d.r * (1 - k * .8), fall = k * k * (1.15 - .15 * k);
    out.set(r * Math.cos(a), .482 + (d.r - .5) * .012 - (.482 - y1) * fall, r * Math.sin(a)); return k > .97 ? (1 - k) / .03 : 1;
  }
  const filtA = new THREE.Color(0xf3f4f1), filtB = new THREE.Color(0x5d5148);
  function apply() {
    const t = S.time, f = S.flow;
    roll.rotation.x = S.roll; bm.userData.pu.rotation.x = S.roll * 2.9; bm.userData.bt.offset.x = -S.roll * .28; spin.rotation.y = S.rotor; rotor.rotation.y = S.rotor;
    // dirt
    for (let i = 0; i < ND; i++) {
      const d = ds[i], u = ((t * .30 * (.9 + .2 * d.r) + d.ph) % 1 + 1) % 1; let s = route(u, d, vP) * Math.min(1, Math.max(0, (f - d.clog * .92) * 9)); if (S.exp > .04) s *= Math.max(0, 1 - S.exp * 6); s *= d.s;
      vS.set(s * d.sx, s, s); tmp.compose(vP, d.q, vS); dust.setMatrixAt(i, tmp);
    } dust.instanceMatrix.needsUpdate = true;
    for (let i = 0; i < NR; i++) { const r = rs[i], k = Math.min(1, Math.max(0, (r.k - S.clean) * 12)); const j = f > .3 && r.z < HZ + .11 ? .0009 * Math.sin(t * 50 + i) : 0; vP.set(r.x + j, .0098, r.z); vS.setScalar(r.s * k); tmp.compose(vP, r.q, vS); rugD.setMatrixAt(i, tmp); } rugD.instanceMatrix.needsUpdate = true;
    for (const [I, L, k] of [[lintI, ls, .013], [hairI, hs, 1]]) { L.forEach((d, i) => { let s; if (d.fly) { const u = ((t * .30 * (.9 + .2 * d.r) + d.ph) % 1 + 1) % 1; s = route(u, d, vP) * Math.min(1, Math.max(0, (f - d.clog * .92) * 9)) * Math.max(0, 1 - S.exp * 6); e0.set(d.a + t * 5, d.w + t * 4, d.a * 2); } else { s = Math.min(1, Math.max(0, (d.k - S.clean) * 12)); vP.set(d.x, .0105, d.z); if (k < 1) e0.set(-PI / 2 + .25 * Math.sin(d.a), .25 * Math.cos(d.a), d.w); else e0.set(0, d.w, 0); } q0.setFromEuler(e0); vS.setScalar(Math.max(1e-6, s * d.s * k)); tmp.compose(vP, q0, vS); I.setMatrixAt(i, tmp); }); I.instanceMatrix.needsUpdate = true; }
    const h = pileTop(); pile.userData.side.scale.y = Math.max(.002, h - .006); pile.userData.top.position.y = h; pile.visible = S.exp < .02 || true;
    M.filt.color.copy(filtA).lerp(filtB, S.clog);
    for (const a of airs) { a.t.offset.x = a.o - t * a.sp * .9; const e = ['bin', 'wand', 'head'].includes(a.grp) ? Math.max(0, 1 - S.exp * 5) : Math.max(0, 1 - S.exp * 5); a.m.material.opacity = .85 * a.k * S.air * f * f * e; a.m.visible = a.m.material.opacity > .01; }
    cutPlane.constant = S.cutX;
    for (const id in P) { const p = P[id], e = seg(S.exp, p.win[0], p.win[1]); p.g.position.copy(p.dir).multiplyScalar(e); }
    for (const m of [hiA, hiAc]) m.opacity = .5 * S.hi; for (const m of [hiB, hiBc]) m.opacity = .2 * S.hi;
  }

  // anchor points for the numbered dots (part-local, metres)
  const ANCH = { nozzle: ['head', [-.09, .062, HZ + .03]], brush: ['brush', [.10, .036, HZ + .040]], bmotor: ['bmotor', [-.06, HY + .018, HZ - .034]], wand: ['wand', [0, .30, WZ + WR]], inlet: ['inlet', [.030, .480, WZ + .030]], bin: ['bin', [.045, .42, .040]], lid: ['lid', [.02, B0 - .004, BR]], shroud: ['shroud', [.018, .455, .026]], cones: ['cones', [.034, .535, .034]], filter: ['filter', [.034, .582, .034]], fan: ['fan', [.03, .602, .024]], motor: ['motor', [.022, .640, .026]], hepa: ['hepa', [.037, Y1 - .022, .037]], battery: ['battery', [.033, .490, -.170]] };
  function anchor(id, out) { const [k, p] = ANCH[id]; out.set(...p); return P[k].g.localToWorld(out); }
  return { S, M, P, apply, highlight, anchor, pickables, cutPlane, ease, seg };
}
