// Washer v2 model: every part is procedural geometry. Units = metres, tub axis = z, front = +z.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js';

export function buildWasher(scene, renderer, HI) {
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
  key.shadow.mapSize.set(HI ? 4096 : 2048, HI ? 4096 : 2048); Object.assign(key.shadow.camera, { left: -0.95, right: 0.95, top: 0.95, bottom: -0.95, near: 0.5, far: 8 }); key.shadow.bias = -0.0005; key.shadow.normalBias = 0.0035; key.shadow.radius = 4;
  scene.add(key);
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

  const coinN = normalTex(512, 512, (g) => { // struck face: raised rim, beads, a plain star
    g.fillStyle = '#707070'; g.fillRect(0, 0, 512, 512); g.strokeStyle = '#f0f0f0'; g.lineWidth = 22; g.beginPath(); g.arc(256, 256, 238, 0, 7); g.stroke();
    g.fillStyle = '#d8d8d8'; for (let i = 0; i < 48; i++) { const a = i / 48 * 2 * PI; g.beginPath(); g.arc(256 + 206 * Math.cos(a), 256 + 206 * Math.sin(a), 7, 0, 7); g.fill(); }
    g.filter = 'blur(3px)'; g.beginPath(); for (let i = 0; i < 10; i++) { const a = -PI / 2 + i * PI / 5, q = i % 2 ? 58 : 142; g.lineTo(256 + q * Math.cos(a), 256 + q * Math.sin(a)); } g.closePath(); g.fillStyle = '#e4e4e4'; g.fill(); g.filter = 'none';
  }, 3);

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
    copperCoin: std({ color: 0x9c4a26, roughness: .27, metalness: 1, envMap: roomEnv, envMapIntensity: 1.05, normalMap: coinN, normalScale: new THREE.Vector2(2, 2) }, false),
    silverCoin: std({ color: 0x858c95, roughness: .25, metalness: 1, envMap: roomEnv, envMapIntensity: 1.05, normalMap: coinN, normalScale: new THREE.Vector2(2, 2) }, false),
    clearTrap: std({ color: 0xcfe2ee, roughness: .08, transparent: true, opacity: .10, side: THREE.DoubleSide, depthWrite: false, clearcoat: 1 }, false),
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
  const susp = new THREE.Group(); root.add(susp);
  const P = {};         // id -> {g, base, dir, win}
  function part(id, parent, dir, win, pid) { const g = new THREE.Group(); parent.add(g); P[id] = { g, dir: V(...dir), win }; g.userData.pid = pid || null; return g; }

  const CW = .60, CH = .85, CD = .58, Y0 = -.44, YT = .41;

  // ---------- cabinet ----------
  const cabL = part('cabL', root, [-.42, 0, 0], [.0, .35]), cabR = part('cabR', root, [.42, 0, 0], [0, .35]), top = part('top', root, [0, .42, 0], [0, .3]), back = part('back', root, [-.1, 0, -.62], [.05, .5]), front = part('front', root, [0, 0, .74], [.1, .6]), base = part('base', root, [0, 0, 0], [0, 1]);
  {
    const sideG = new THREE.BoxGeometry(.008, CH - .02, CD - .01);
    const L = mesh(sideG, [M.galv, M.enamel, M.enamel, M.enamel, M.enamel, M.enamel]); at(L, -CW / 2 + .004, Y0 + CH / 2, 0); cabL.add(L);
    const R = mesh(sideG, [M.enamel, M.galv, M.enamel, M.enamel, M.enamel, M.enamel]); at(R, CW / 2 - .004, Y0 + CH / 2, 0); cabR.add(R);
    for (const [y, l] of [[.2, .42], [0, .42], [-.2, .42]]) { const r = mesh(rbox(.42, .022, .006, .011, .002), M.galv); r.rotation.y = PI / 2; at(r, -CW / 2 + .010, y, 0); cabL.add(r); }
    const rail = mesh(rbox(.5, .03, .02, .004), M.galv); rail.rotation.y = PI / 2; at(rail, -CW / 2 + .02, .385, 0); cabL.add(rail);
    const tp = solid(rbox(CW + .004, .022, CD + .022, .006, .004), 'enamel'); at(tp, 0, YT, .006); top.add(tp);
    const B = mesh(new THREE.BoxGeometry(CW - .016, CH - .02, .007), [M.enamel, M.enamel, M.enamel, M.enamel, M.galv, M.enamel]); at(B, 0, Y0 + CH / 2, -CD / 2 + .004); back.add(B);
    for (const x of [-.2, 0, .2]) { const r = mesh(rbox(.024, .5, .006, .012, .002), M.galv); at(r, x, .02, -CD / 2 + .009); back.add(r); }
    const pan = mesh(rbox(CW - .004, .024, CD - .004, .008), M.base); at(pan, 0, Y0 + .012, 0); base.add(pan);
    for (const x of [-.25, .25]) for (const z of [-.23, .23]) { const f = mesh(cyl(.022, .02, 32), M.rubberW); at(f, x, Y0 - .009, z); base.add(f); const n = mesh(cyl(.008, .012, 6), M.chromeW); at(n, x, Y0 + .004, z); base.add(n); }
    // pressed ribs of the base pan
    for (const z of [-.12, .0, .12]) { const r = mesh(rbox(.46, .006, .02, .003, .001), M.base); at(r, 0, Y0 + .026, z); base.add(r); }
    // front panel with door hole and service flap
    const s = rrect(CW, CH - .125, .008); const cy = Y0 + .01 + (CH - .125) / 2; const hole = new THREE.Path(); hole.absarc(0, -cy, .187, 0, PI * 2, true); s.holes.push(hole);
    const f = solid(ext(s, .01, .002, 2, 72), 'enamel'); at(f, 0, cy, CD / 2 - .01); front.add(f);
    const cp = solid(rbox(CW, .108, .022, .008, .004), 'enamel'); at(cp, 0, YT - .067, CD / 2 - .003); front.add(cp);
    const flap = mesh(rbox(.1, .085, .004, .008, .0015), M.enamel); at(flap, -.11, -.365, CD / 2 + .002); front.add(flap);
    const slot = mesh(rbox(.03, .006, .002, .003, .0005), M.gloss); at(slot, -.11, -.332, CD / 2 + .005); front.add(slot);
    const dispB = mesh(rbox(.124, .052, .006, .008, .002), M.gloss); at(dispB, -.066, YT - .066, CD / 2 + .010); front.add(dispB);
    const kn = mesh(lathe([[0, 0], [.031, 0], [.031, .004], [.027, .006], [.026, .024], [.023, .027], [0, .027]], 64), M.chrome); at(kn, .16, YT - .066, CD / 2 + .008); front.add(kn);
    for (let i = 0; i < 12; i++) { const a = i * PI / 6; const d = mesh(cylZ(.0016, .001, 8), M.gloss); at(d, .16 + .04 * Math.cos(a), YT - .066 + .04 * Math.sin(a), CD / 2 + .0085); front.add(d); }
  }
  // display
  const dc = document.createElement('canvas'); dc.width = 512; dc.height = 200; const dg = dc.getContext('2d'); const dispTex = new THREE.CanvasTexture(dc); dispTex.colorSpace = THREE.SRGBColorSpace; let dispLast = '';
  function setDisplay(a, b) { const k = a + b; if (k === dispLast) return; dispLast = k; dg.fillStyle = '#07090c'; dg.fillRect(0, 0, 512, 200); dg.fillStyle = '#eaf6ff'; dg.font = '800 104px Inter,Arial,sans-serif'; dg.textBaseline = 'middle'; dg.fillText(b, 26, 82); dg.fillStyle = '#35D6FF'; dg.font = '700 44px Inter,Arial,sans-serif'; dg.fillText(a, 30, 162); dispTex.needsUpdate = true; }
  { const d = new THREE.Mesh(new THREE.PlaneGeometry(.112, .0437), new THREE.MeshBasicMaterial({ map: dispTex, clippingPlanes: CLIP, toneMapped: false })); at(d, -.066, YT - .066, CD / 2 + .0135); d.userData.noHi = true; front.add(d); }

  // ---------- door + lock ----------
  const door = part('door', root, [0, 0, .98], [.1, .7]);
  {
    door.add(solid(lathe(shell([[.150, .300], [.156, .312], [.176, .319], [.198, .314], [.209, .300], [.209, .291]], .008, 40), 160, 1.1), 'enamel'));
    door.add(solid(lathe([[.143, .286], [.158, .286], [.158, .302], [.150, .306], [.143, .302]], 128), 'gloss'));
    door.traverse(o => { if (o.isMesh) o.receiveShadow = false; });
    const bowl = lathe(shell([[.152, .292], [.146, .270], [.138, .235], [.124, .205], [.095, .190], [.05, .184], [0, .183]], .006, 40), 96);
    door.add(mesh(bowl, M.glass)); const bc = new THREE.Mesh(bowl, CUTC.glass); // cut edge of the glass only
    const hinge = mesh(rbox(.018, .11, .014, .004), M.chrome); at(hinge, .215, 0, .296); door.add(hinge);
    const h = mesh(rbox(.02, .085, .012, .008, .003), M.gloss); at(h, -.196, 0, .322); door.add(h);
  }
  const lock = part('lock', root, [-.12, .0, .74], [.1, .6], 'lock');
  { const b = mesh(rbox(.045, .085, .03, .005), M.blackP); at(b, -.232, 0, .262); lock.add(b); const l = mesh(rbox(.012, .03, .012, .002), M.chromeW); at(l, -.206, 0, .268); lock.add(l); const s = mesh(rbox(.02, .028, .014, .002), M.whiteP); at(s, -.24, -.058, .258); lock.add(s); for (const y of [-.034, .034]) { const q = screw(.004); q.rotation.y = PI; at(q, -.24, y, .245); lock.add(q); } }

  // ---------- gasket ----------
  const gasket = part('gasket', susp, [0, 0, .56], [.2, .75], 'gasket');
  gasket.add(solid(lathe(shell([[.176, .184], [.187, .192], [.188, .206], [.172, .214], [.161, .221], [.166, .230], [.185, .236], [.191, .244], [.181, .252], [.163, .256], [.157, .264], [.166, .273], [.185, .279], [.193, .284]], .0042, 90), 128), 'rubber'));
  { const cl = mesh(new THREE.TorusGeometry(.1895, .0018, 8, 128), M.chrome); cl.position.z = .199; gasket.add(cl); }

  // ---------- tub ----------
  const TUBR = .262, TI = .254, TZ0 = -.200, TZ1 = .180;
  const tub = part('tub', susp, [0, 0, 0], [0, 1], 'tub');
  {
    tub.add(solid(lathe([[.030, -.236], [.050, -.236], [.060, -.208], [.250, -.208], [.262, -.196], [.262, .180], [.250, .190], [.176, .190], [.176, .180], [.246, .180], [.254, .172], [.254, -.190], [.244, -.200], [.062, -.200], [.052, -.186], [.030, -.186]], 128), 'tub'));
    const ring = (z, r1, w) => tub.add(solid(lathe([[.2615, z - w / 2], [r1, z - w / 2], [r1, z + w / 2], [.2615, z + w / 2]], 128), 'tub'));
    ring(-.150, .270, .005); ring(-.09, .270, .005); ring(-.03, .270, .005); ring(.03, .270, .005); ring(.100, .2755, .014); ring(.15, .270, .005);
    for (let i = 0; i < 16; i++) { const a = (i + .5) * PI / 8; const b = mesh(cylZ(.0045, .008, 6), M.chrome); at(b, .2725 * Math.cos(a), .2725 * Math.sin(a), .111); tub.add(b); const e = mesh(rbox(.016, .012, .016, .003, .001), M.tub); e.rotation.z = a; at(e, .272 * Math.cos(a), .272 * Math.sin(a), .1); tub.add(e); }
    for (let i = 0; i < 24; i++) { const a = i * PI / 12; const r = mesh(new THREE.BoxGeometry(.007, .004, .30), M.tub); r.rotation.z = a; at(r, .2645 * Math.cos(a), .2645 * Math.sin(a), -.045); tub.add(r); const s = mesh(new THREE.BoxGeometry(.185, .004, .014), M.tub); s.rotation.z = a; at(s, .152 * Math.cos(a), .152 * Math.sin(a), -.214); tub.add(s); }
    for (const x of [-1, 1]) { const lug = mesh(rbox(.032, .03, .02, .004), M.tub); at(lug, x * .226, .150, -.05); tub.add(lug); const l2 = mesh(rbox(.03, .034, .022, .004), M.tub); l2.rotation.z = x * .5; at(l2, x * .135, -.243, .05); tub.add(l2); }
    const sump = mesh(cyl(.020, .04, 32, .026), M.tub); at(sump, -.07, -.268, .12); tub.add(sump);
  }

  // ---------- drum ----------
  const DR = .226, DZ0 = -.150, DZ1 = .155;
  const drumPart = part('drum', susp, [0, 0, .33], [.35, 1], 'drum'); const drum = new THREE.Group(); drumPart.add(drum);
  {
    const wall = mesh(new THREE.CylinderGeometry(DR, DR, .272, 160, 1, true).rotateX(PI / 2), M.steel); wall.position.z = .001; drum.add(wall);
    drum.add(solid(lathe([[0, -.152], [.21, -.152], [.227, -.139], [.227, -.130], [.2245, -.130], [.2245, -.137], [.209, -.1495], [.14, -.1495], [.13, -.144], [.06, -.144], [.05, -.1495], [0, -.1495]], 128), 'steelS'));
    drum.add(solid(lathe([[.2245, .130], [.227, .130], [.227, .141], [.215, .157], [.162, .161], [.152, .153], [.155, .149], [.164, .157], [.213, .154], [.2245, .139]], 128), 'steelS'));
    const bz = new THREE.Shape(); bz.moveTo(-.034, 0); bz.bezierCurveTo(-.020, .004, -.016, .046, 0, .046); bz.bezierCurveTo(.016, .046, .020, .004, .034, 0); bz.lineTo(-.034, 0);
    const pg = ext(bz, .262, .004, 3, 20);
    for (let i = 0; i < 3; i++) { const h = new THREE.Group(); h.rotation.z = i * PI * 2 / 3; const p = solid(pg, 'paddle'); at(p, 0, -DR + .001, -.130); h.add(p); drum.add(h); for (let k = 0; k < 7; k++) for (const x of [-1, 1]) { const d = mesh(cylZ(.0032, .003, 12), M.gloss); d.rotation.y = x * PI / 2 * .85; at(d, x * .0135, -DR + .026, -.10 + k * .034); h.add(d); } }
  }
  // spider + shaft + bearings (stay with the tub's back)
  const bearing = part('bearing', susp, [0, 0, -.16], [.45, 1], 'bearing'); const rot = new THREE.Group(); bearing.add(rot);
  {
    const s = new THREE.Shape(); s.moveTo(-.024, 0); s.lineTo(-.0125, .205); s.lineTo(.0125, .205); s.lineTo(.024, 0); s.lineTo(-.024, 0);
    const ag = ext(s, .018, .003, 2);
    for (let i = 0; i < 3; i++) { const h = new THREE.Group(); h.rotation.z = i * PI * 2 / 3 + PI; const a = solid(ag, 'alu'); a.position.z = -.172; h.add(a); const w = mesh(rbox(.005, .18, .01, .002, .001), M.alu); at(w, 0, .1, -.176); h.add(w); rot.add(h); }
    rot.add(mesh(lathe([[0, -.182], [.032, -.182], [.040, -.172], [.040, -.156], [0, -.156]], 48), M.aluW));
    const sh = mesh(cylZ(.0125, .092, 32), M.chromeW); sh.position.z = -.226; rot.add(sh);
    bearing.userData.balls = [];
    for (const z of [-.197, -.224]) {
      bearing.add(mesh(lathe([[.0225, z - .007], [.0295, z - .007], [.0295, z + .007], [.0225, z + .007], [.0213, z]], 64), M.chromeW));
      rot.add(mesh(lathe([[.0125, z - .007], [.0175, z - .007], [.0188, z], [.0175, z + .007], [.0125, z + .007]], 64), M.chromeW));
      const b = new THREE.Group(); for (let i = 0; i < 9; i++) { const a = i * PI * 2 / 9; const q = mesh(new THREE.SphereGeometry(.0042, 20, 14), M.chromeW); at(q, .0201 * Math.cos(a), .0201 * Math.sin(a), z); b.add(q); } bearing.add(b); bearing.userData.balls.push(b);
    }
  }

  // ---------- pulley, belt, motor ----------
  const drive = part('drive', susp, [0, 0, -.30], [.4, 1], 'motor'); const pul = new THREE.Group(); drive.add(pul); const PZ = -.256, MR = .012, MY = -.338, BR = .146;
  {
    const rimP = [[.134, -.009], [.1445, -.009]]; for (let i = 0; i < 6; i++) { const z = -.0075 + i * .0025; rimP.push([.1455, z], [.1435, z + .00125]); } rimP.push([.1445, .009], [.134, .009]);
    pul.add(mesh(lathe(rimP, 128), M.aluW)); const hb = mesh(lathe([[.012, -.012], [.026, -.012], [.032, .0], [.026, .010], [.012, .010]], 48), M.aluW); pul.add(hb);
    const s = new THREE.Shape(); s.moveTo(-.012, .022); s.lineTo(-.007, .137); s.lineTo(.007, .137); s.lineTo(.012, .022); s.lineTo(-.012, .022); const g = ext(s, .010, .002, 2);
    for (let i = 0; i < 6; i++) { const h = new THREE.Group(); h.rotation.z = i * PI / 3; const a = mesh(g, M.aluW); a.position.z = -.005; h.add(a); pul.add(h); }
    const nut = hexBolt(.009); nut.rotation.x = -PI / 2; nut.position.z = -.012; pul.add(nut); pul.position.z = PZ;
  }
  const beltTex = canvasTex(1024, 32, (g, w, h) => { g.fillStyle = '#1b1e23'; g.fillRect(0, 0, w, h); for (let i = 0; i < 16; i++) { g.fillStyle = 'rgba(210,218,228,.8)'; g.fillRect(i * 64, 11, 22, 10); } }, true);
  {
    const d = -MY, be = Math.asin((BR - MR) / d), pts = []; const arc = (cx, cy, r, a0, a1, n) => { for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * i / n; pts.push([cx + r * Math.cos(a), cy + r * Math.sin(a), Math.cos(a), Math.sin(a)]); } };
    arc(0, 0, BR + .0005, -be, PI + be, 90); arc(0, MY, MR, PI + be, 2 * PI - be, 24); pts.push(pts[0]);
    const w = .0075, th = .0032, pos = [], uv = [], ix = []; let L = 0; const ring = [[0, -w], [0, w], [th, w], [th, -w]]; const N = pts.length; const len = []; for (let i = 0; i < N; i++) { if (i) L += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); len.push(L); }
    for (let f = 0; f < 4; f++) { const a = ring[f], b = ring[(f + 1) % 4], o = pos.length / 3; for (let i = 0; i < N; i++) { const q = pts[i]; for (const e of [a, b]) { pos.push(q[0] + q[2] * e[0], q[1] + q[3] * e[0], e[1]); uv.push(len[i] / L * 1, f === 2 ? (e === a ? 0 : 1) : .02); } if (i < N - 1) { const k = o + i * 2; ix.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); } } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals();
    const b = mesh(g, std({ color: 0xffffff, map: beltTex, roughness: .7, side: THREE.DoubleSide }, false)); b.position.z = PZ; drive.add(b); drive.userData.beltLen = L;
  }
  const mp = new THREE.Group(); drive.add(mp); // rotor, shaft and small pulley
  {
    const m = new THREE.Group(); at(m, 0, MY, -.125); drive.add(m);
    const st = rrect(.094, .094, .016); const sg = ext(st, .062, .0005, 1); m.add(at(mesh(sg, M.lam), 0, 0, -.031));
    for (const s of [-1, 1]) { // copper end windings
      for (let i = 0; i < 8; i++) { const a = i * PI / 4, c = mesh(new THREE.TorusGeometry(.0105, .0046, 10, 24), M.copper); c.scale.set(1, 1.25, 1); const h = new THREE.Group(); h.rotation.z = a; at(c, 0, .029, s * .036); c.rotation.x = PI / 2 * .55 * s; h.add(c); m.add(h); }
      const bell = mesh(lathe([[.010, s * .062], [.026, s * .062], [.030, s * .056], [.030, s * .052], [.010, s * .052]], 48), M.aluW); m.add(bell);
      for (let i = 0; i < 4; i++) { const a = PI / 4 + i * PI / 2, l = mesh(rbox(.012, .036, .006, .003, .001), M.aluW); l.rotation.z = a - PI / 2; at(l, .04 * Math.cos(a), .04 * Math.sin(a), s * .055); m.add(l); const pst = mesh(cylZ(.0042, .026, 14), M.aluW); at(pst, .0545 * Math.cos(a), .0545 * Math.sin(a), s * .043); m.add(pst); const b = mesh(cylZ(.0048, .005, 6), M.chromeW); at(b, .0545 * Math.cos(a), .0545 * Math.sin(a), s * .0595); m.add(b); }
    }
    const rt = mesh(cylZ(.021, .088, 32), M.lam); mp.add(rt); const sh = mesh(cylZ(.006, .2, 20), M.chromeW); sh.position.z = -.04; mp.add(sh); const p2 = mesh(lathe([[0, -.01], [.0115, -.01], [.0115, .01], [0, .01]], 32), M.aluW); p2.position.z = PZ + .125; mp.add(p2); at(mp, 0, MY, -.125);
    const cn = mesh(rbox(.03, .018, .03, .003), M.whiteP); at(cn, .058, .0, 0); m.add(cn);
    for (const x of [-1, 1]) { const a = mesh(rbox(.012, .05, .05, .003), M.aluW); a.rotation.z = x * -.25; at(a, x * .05, .055, 0); m.add(a); }
  }

  // ---------- heater ----------
  const heater = part('heater', susp, [.10, -.10, .30], [.45, 1], 'heater');
  {
    const y = -.2405, p = [[-.045, y, -.196], [-.045, y, .10], [-.034, y, .122], [-.022, y, .10], [-.022, y, -.10], [-.011, y, -.118], [0, y - .0008, -.10], [0, y - .0008, .10], [.011, y, .122], [.022, y, .10], [.022, y, -.196]].map(q => [q[0], -Math.sqrt(.2410 ** 2 - q[0] ** 2), q[2]]);
    heater.add(mesh(tube(p, .0042, 260, 14), M.heater));
    const pl = mesh(rbox(.1, .024, .008, .006), M.chromeW); at(pl, -.011, -.236, -.206); heater.add(pl); const rb = mesh(rbox(.09, .02, .012, .005), M.rubberW); at(rb, -.011, -.236, -.199); heater.add(rb);
    for (const x of [-.045, .022]) { const t = mesh(rbox(.007, .014, .02, .001, .0005), M.chromeW); at(t, x, -.236, -.217); heater.add(t); }
  }
  const heatLight = new THREE.PointLight(0xff5a18, 0, .4, 1.6); heatLight.position.set(.03, -.215, .02); susp.add(heatLight);

  // ---------- concrete ----------
  const conc = part('conc', susp, [0, .30, 0], [.05, .5], 'conc');
  {
    const R = .2775, x = .192, yt = .366, s = new THREE.Shape(); const a = Math.asin(x / R);
    s.moveTo(-x, Math.cos(a) * R); s.absarc(0, 0, R, PI / 2 + a, PI / 2 - a, true); s.lineTo(x, yt - .022); s.lineTo(x - .022, yt); s.lineTo(-x + .022, yt); s.lineTo(-x, yt - .022); s.closePath();
    const g = ext(s, .24, .006, 2, 40); const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const X = p.getX(i), Y = p.getY(i), Z = p.getZ(i), n = .0009 * Math.sin(X * 91 + Z * 57) * Math.cos(Y * 83 - Z * 41); p.setXYZ(i, X + n, Y + n, Z + n); }
    const b = mesh(g, M.conc); b.position.z = -.172; conc.add(b);
    for (const bx of [-.12, .12]) for (const z of [-.10, .012]) { const w = mesh(rbox(.05, .05, .004, .004, .001), M.chromeW); w.rotation.x = -PI / 2; at(w, bx, yt + .001, z); conc.add(w); const h = hexBolt(.0095); at(h, bx, yt + .005, z); conc.add(h); }
  }

  // ---------- springs, dampers ----------
  const spring = part('spring', root, [-.10, .16, 0], [.1, .6], 'spring'), damper = part('damper', root, [-.12, 0, .1], [.1, .6], 'damper');
  const coilG = tube(Array.from({ length: 321 }, (_, i) => { const u = i / 320, a = u * 13 * 2 * PI; return [.0125 * Math.cos(a), u, .0125 * Math.sin(a)]; }), .0021, 900, 8);
  const coils = [], damps = [];
  for (const x of [-1, 1]) {
    const m = x < 0 ? M.chromeW : M.chrome; const c = mesh(coilG, m); at(c, x * .2265, .185, -.05); spring.add(c); coils.push(c);
    const h1 = mesh(new THREE.TorusGeometry(.008, .0021, 8, 24), m); at(h1, x * .2265, .382, -.05); spring.add(h1); c.userData.h2 = mesh(new THREE.TorusGeometry(.008, .0021, 8, 24), m); spring.add(c.userData.h2);
    const g = new THREE.Group(), mB = x < 0 ? M.greyP : std({ color: 0x7c8693, roughness: .5 }), mC = x < 0 ? M.chromeW : M.chrome, mR = x < 0 ? M.rubberW : M.gloss;
    const body = mesh(cyl(.0135, .09, 28), mB); body.position.y = .058; g.add(body); const col = mesh(cyl(.0155, .012, 28), mR); col.position.y = .104; g.add(col); for (const y of [.03, .05, .07]) { const r = mesh(new THREE.TorusGeometry(.0138, .0012, 6, 32), mB); r.rotation.x = PI / 2; r.position.y = y; g.add(r); }
    const rod = mesh(cyl(.0065, .1, 20), mC); g.add(rod); const e1 = mesh(cylZ(.011, .022, 24), mR); g.add(e1); const e2 = mesh(cylZ(.011, .022, 24), mR); g.add(e2);
    damper.add(g); damps.push({ g, rod, e2, x });
    const br = mesh(rbox(.05, .02, .04, .003), x < 0 ? M.base : M.alu); at(br, x * .175, Y0 + .034, .05); damper.add(br);
  }

  // ---------- drain: hose, coin trap, pump ----------
  const PX = -.11, PY = -.366;
  const trap = part('trap', root, [-.02, -.02, .5], [.2, .8], 'trap'), pump = part('pump', root, [-.30, 0, .16], [.2, .8], 'pump'), hoses = part('hoses', root, [-.25, 0, -.1], [.2, .8]);
  {
    trap.add(at(mesh(lathe(shell([[.032, .03], [.034, -.045], [.034, -.05]].map(([r, z]) => [r, z + .02]), .003), 64), M.clearTrap), PX, PY, .205));
    const body = mesh(cylZ(.0335, .11, 48), M.clearTrap); at(body, PX, PY, .205); trap.add(body);
    const cap = mesh(lathe([[0, .262], [.034, .262], [.037, .266], [.037, .278], [0, .278]], 48), M.whiteP); at(cap, PX, PY, 0); trap.add(cap); const gr = mesh(rbox(.05, .010, .012, .004), M.whiteP); at(gr, PX, PY, .283); trap.add(gr);
    // strainer basket
    for (let i = 0; i < 14; i++) { const a = i * PI / 7; if (Math.cos(a) > .15 && Math.sin(a) > -.6) continue; const r = mesh(new THREE.BoxGeometry(.0024, .004, .085), M.whiteP); r.rotation.z = a - PI / 2; at(r, PX + .026 * Math.cos(a), PY + .026 * Math.sin(a), .218); trap.add(r); }
    for (const z of [.18, .215, .25]) { const t = mesh(new THREE.TorusGeometry(.026, .0014, 8, 48), M.whiteP); at(t, PX, PY, z); trap.add(t); }
    const coin = (r, m, x, y, z, rx, ry) => { const c = new THREE.Group(); c.add(mesh(cylZ(r, .0016, 72), m)); for (const s of [-1, 1]) { const t = mesh(new THREE.TorusGeometry(r * .955, .0006, 8, 72), m); t.position.z = s * .0008; c.add(t); } c.rotation.set(rx, ry, 0); at(c, PX + x, PY + y, z); trap.add(c); return c; };
    trap.userData.coins = [coin(.0125, M.copperCoin, .010, -.012, .226, .35, 1.0), coin(.0135, M.silverCoin, .002, -.010, .200, -.3, 1.15), coin(.0115, M.silverCoin, .012, -.010, .247, .25, .85)].map(c => ({ c, p: c.position.clone(), r: c.rotation.clone() }));
    const bt = new THREE.Group(); bt.add(mesh(lathe([[0, -.0012], [.008, -.0012], [.009, .0008], [.0065, .0002], [0, .0002]], 32), M.blueP)); for (const [x, y] of [[-1, -1], [1, 1], [-1, 1], [1, -1]]) bt.add(at(mesh(cylZ(.001, .003, 8), M.blackP), x * .002, y * .002, 0)); bt.rotation.set(.3, 1.1, 0); at(bt, PX + .016, PY + .007, .205); trap.add(bt);
    // pump: volute, impeller, small motor
    const vol = mesh(cylZ(.031, .022, 48), M.clearP); at(vol, PX, PY, .133); pump.add(vol); const vb = mesh(lathe([[.0, .118], [.0335, .118], [.0335, .124], [0, .124]], 48), M.whiteP); at(vb, PX, PY, 0); pump.add(vb);
    const imp = new THREE.Group(); for (let i = 0; i < 6; i++) { const h = new THREE.Group(); h.rotation.z = i * PI / 3; const v = mesh(new THREE.BoxGeometry(.003, .022, .015), M.blueP); v.position.y = .014; v.rotation.z = .25; h.add(v); imp.add(h); } imp.add(mesh(cylZ(.006, .018, 20), M.blueP)); at(imp, PX, PY, .134); pump.add(imp); pump.userData.imp = imp;
    const mb = mesh(rbox(.05, .05, .034, .004), M.lam); at(mb, PX, PY, .096); pump.add(mb); const cw = mesh(cylZ(.023, .042, 32), M.copper); at(cw, PX, PY, .096); pump.add(cw); const en = mesh(cylZ(.018, .012, 32), M.whiteP); at(en, PX, PY, .07); pump.add(en);
    const bk = mesh(rbox(.1, .012, .15, .003), M.greyP); at(bk, PX, PY - .043, .17); pump.add(bk);
    // sump hose (corrugated) tub -> trap
    const sh = mesh(tube([[-.07, -.285, .12], [-.072, -.305, .125], [-.085, -.322, .16], [-.102, -.334, .185]], .0165, 180, 18, .0016, 14), M.rubberW); hoses.add(sh);
    const oh = mesh(tube([[PX - .03, PY + .006, .133], [-.18, PY + .02, .12], [-.225, PY + .02, .02], [-.235, PY + .04, -.18], [-.235, -.22, -.255], [-.235, .20, -.262], [-.235, .26, -.275], [-.235, .27, -.33]], .0105, 520, 14, .0011, 62), M.greyP); hoses.add(oh);
  }

  // ---------- water in: valve, drawer ----------
  const drawer = part('drawer', root, [-.10, .20, .40], [.05, .6], 'drawer');
  {
    const box = mesh(rbox(.126, .056, .19, .004), M.clearP); at(box, -.21, .355, .175); drawer.add(box);
    const fr = mesh(rbox(.135, .062, .012, .007, .003), M.enamelW); at(fr, -.21, YT - .064, CD / 2 + .012); drawer.add(fr); const lip = mesh(rbox(.07, .008, .008, .003, .001), M.gloss); at(lip, -.21, YT - .088, CD / 2 + .0165); drawer.add(lip);
    for (const x of [-.228, -.19]) { const w = mesh(new THREE.BoxGeometry(.002, .036, .17), M.whiteP); at(w, x, .348, .185); drawer.add(w); } const fl = mesh(rbox(.112, .002, .172, .002, .0004), M.whiteP); at(fl, -.21, .330, .185); drawer.add(fl);
    // powder heap, softener, liquid
    const pw = new THREE.SphereGeometry(1, 40, 20, 0, 2 * PI, 0, PI / 2); const pp = pw.attributes.position; for (let i = 0; i < pp.count; i++) { const k = 1 + .05 * Math.sin(pp.getX(i) * 31) * Math.cos(pp.getZ(i) * 27); pp.setXYZ(i, pp.getX(i) * k, pp.getY(i) * k, pp.getZ(i) * k); } pw.computeVertexNormals();
    const pwm = mesh(pw, std({ color: 0xf4f7fb, roughness: 1, normalMap: concN }, false)); pwm.scale.set(.016, .02, .062); at(pwm, -.170, .331, .19); drawer.add(pwm);
    const lq = mesh(rbox(.032, .016, .16, .002), std({ color: 0x2aa7e0, roughness: .1, transparent: true, opacity: .8 }, false)); at(lq, -.209, .340, .185); drawer.add(lq);
    // valve on the back wall
    const v = new THREE.Group(); at(v, -.11, .345, -.255); drawer.add(v); v.add(mesh(rbox(.06, .03, .03, .004), M.whiteP));
    for (const x of [-.017, .017]) { const c = mesh(cyl(.0115, .024, 28), M.blueP); at(c, x, .026, 0); v.add(c); const p = mesh(cyl(.005, .03, 16), M.chromeW); at(p, x, .028, 0); v.add(p); const n = mesh(cylZ(.007, .02, 20), M.whiteP); at(n, x, 0, .022); v.add(n); } const th = mesh(tube([[0, 0, -.015], [0, 0, -.05]], .012, 40, 24, .0008, 8), M.gold); v.add(th);
    drawer.add(mesh(tube([[-.127, .345, -.225], [-.135, .372, -.19], [-.15, .388, -.10], [-.19, .388, .02], [-.205, .384, .085]], .0068, 90, 14), M.clearT));
    // down hose drawer -> tub
    drawer.add(mesh(tube([[-.165, .325, .11], [-.162, .300, .115], [-.158, .262, .125], [-.152, .214, .13]], .0145, 160, 18, .0015, 15), M.rubberW));
  }

  // ---------- water level sensor ----------
  const level = part('level', root, [.10, .10, -.42], [.2, .8], 'level');
  {
    const g = new THREE.Group(); at(g, -.028, .315, -.268); level.add(g); g.add(mesh(lathe([[0, -.012], [.026, -.012], [.029, -.006], [.029, .004], [.022, .010], [0, .012]], 48), M.whiteP)); const c = mesh(rbox(.02, .012, .012, .002), M.blueP); at(c, 0, .006, .016); g.add(c); g.add(at(mesh(cyl(.004, .016, 16), M.whiteP), 0, -.034, 0));
    level.add(mesh(tube([[-.028, .275, -.268], [-.030, .22, -.274], [-.05, 0, -.276], [-.08, -.2, -.276], [-.085, -.285, -.262], [-.085, -.300, -.215], [-.085, -.292, -.175]], .0036, 120, 10), M.clearT));
    level.userData.air = mesh(tube([[-.028, .275, -.268], [-.030, .22, -.274], [-.05, 0, -.276], [-.08, -.2, -.276], [-.085, -.285, -.262], [-.085, -.300, -.215], [-.085, -.292, -.175]], .0021, 120, 8), new THREE.MeshBasicMaterial({ color: 0x35D6FF })); level.add(level.userData.air);
    level.add(at(mesh(cyl(.012, .034, 24, .014), M.whiteP), -.085, -.272, -.175));
  }

  // ---------- control board ----------
  const board = part('board', root, [.02, .30, .36], [.05, .6], 'board');
  {
    const t = canvasTex(768, 288, (g, w, h) => { g.fillStyle = '#0d5a3c'; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(120,220,160,.55)'; g.lineWidth = 3; for (let i = 0; i < 60; i++) { let x = Math.floor(rnd() * 48) * 16, y = Math.floor(rnd() * 18) * 16; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 4; k++) { if (rnd() < .5) x += (rnd() < .5 ? -1 : 1) * 16 * (1 + Math.floor(rnd() * 6)); else y += (rnd() < .5 ? -1 : 1) * 16 * (1 + Math.floor(rnd() * 4)); g.lineTo(x, y); } g.stroke(); g.fillStyle = '#d9c27a'; g.beginPath(); g.arc(x, y, 5, 0, 7); g.fill(); } g.strokeStyle = 'rgba(255,255,255,.7)'; g.lineWidth = 2; for (let i = 0; i < 14; i++) g.strokeRect(rnd() * w, rnd() * h, 20 + rnd() * 50, 14 + rnd() * 30); }, true);
    const b = new THREE.Group(); b.rotation.y = PI / 2; at(b, -.052, .350, .175); board.add(b);
    b.add(mesh(rbox(.176, .068, .012, .004), M.blackP)); const pc = mesh(new THREE.BoxGeometry(.166, .058, .003), [M.pcb, M.pcb, M.pcb, M.pcb, std({ color: 0xffffff, map: t, roughness: .4, clearcoat: .6 }, false), M.pcb]); pc.position.z = .0075; b.add(pc);
    const add = (g, m, x, y, z) => { const o = mesh(g, m); at(o, x, y, .009 + z); b.add(o); return o; };
    add(rbox(.024, .024, .004, .001, .0005), M.blackP, -.01, .004, .002); for (let i = 0; i < 9; i++) for (const s of [-1, 1]) { add(new THREE.BoxGeometry(.0012, .004, .001), M.chromeW, -.02 + i * .0025, .004 + s * .0135, .001); }
    add(rbox(.014, .009, .003, .0008, .0004), M.blackP, .022, .014, .0015); add(rbox(.014, .009, .003, .0008, .0004), M.blackP, .022, -.004, .0015);
    for (const [x, y] of [[.048, .012], [.064, .012], [.048, -.012]]) add(rbox(.013, .019, .014, .001, .0005), M.blueP, x, y, .007);
    for (const [x, y, r, h] of [[-.045, .012, .0072, .02], [-.062, .014, .0055, .016], [-.05, -.008, .0045, .012], [.0, -.018, .003, .008]]) { add(cylZ(r, h, 24), M.blackP, x, y, h / 2); add(cylZ(r * .85, .0006, 24), M.chromeW, x, y, h + .0002); }
    for (const [x, y, w] of [[-.066, -.018, .022], [-.03, -.020, .026], [.034, -.020, .018], [.064, -.018, .02]]) { add(rbox(w, .009, .01, .001, .0005), M.whiteP, x, y, .005); }
    for (let i = 0; i < 16; i++) add(new THREE.BoxGeometry(.003, .0016, .0012), i % 3 ? M.blackP : M.gold, -.07 + rnd() * .14, -.008 + rnd() * .034, .0006);
    board.userData.led = add(new THREE.SphereGeometry(.0018, 12, 8), new THREE.MeshBasicMaterial({ color: 0x35D6FF }), .008, -.018, .001);
    // wiring
    const wc = [0xc93a34, 0x2f7fb8, 0xe8e8e8, 0x20242b, 0xd8a62e]; wc.forEach((c, i) => { const m = std({ color: c, roughness: .5 }, false), o = i * .0026; board.add(mesh(tube([[-.035, .331, .13 + o], [-.02 - o, .322, .12], [-.03 - o, .305, .105 + o * .6], [-.23 - o, .27, .115 + o], [-.272, .16, .10 + o], [-.275, -.10, .09 + o], [-.262, -.33, .09 + o], [-.18, -.395 + o * .4, .085 + o], [-.13, -.37 + o * .3, .075]], .0014, 180, 6), m)); });
  }

  // ---------- clothes ----------
  const hash = (x, y, z) => { let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 2147483647); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  const sm = t => t * t * (3 - 2 * t);
  function noise(x, y, z) { const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z), u = sm(x - X), v = sm(y - Y), w = sm(z - Z); let r = 0; for (let i = 0; i < 8; i++) { const a = i & 1, b = i >> 1 & 1, c = i >> 2; r += hash(X + a, Y + b, Z + c) * (a ? u : 1 - u) * (b ? v : 1 - v) * (c ? w : 1 - w); } return r; }
  const ridge = (x, y, z) => 1 - Math.abs(2 * noise(x, y, z) - 1);
  const clothes = [];
  {
    const items = [['#e9e6df', 0, .074], ['#3c5a80', 1, .07], ['#8e3a3a', 1, .062], ['#cfd6dc', 2, .068], ['#d6a23a', 0, .058], ['#2c3440', 0, .066], ['#7d9a86', 1, .06], ['#e9e6df', 3, .062], ['#5a6f8e', 0, .056]];
    items.forEach(([col, pat, r], i) => {
      const t = canvasTex(256, 256, (g, w, h) => { g.fillStyle = col; g.fillRect(0, 0, w, h); if (pat === 1) { for (let k = 0; k < 9000; k++) { g.fillStyle = `rgba(255,255,255,${rnd() * .13})`; g.fillRect(rnd() * w, rnd() * h, 1, 3); } } if (pat === 2) { g.fillStyle = '#3f6fa3'; for (let y = 0; y < h; y += 32) g.fillRect(0, y, w, 11); } if (pat === 3) { g.fillStyle = 'rgba(166,63,58,.75)'; for (let y = 0; y < h; y += 64) { g.fillRect(0, y, w, 9); g.fillRect(0, y + 16, w, 4); g.fillRect(y, 0, 5, h); } } }, true); t.repeat.set(3.2, 2.2);
      const g = new THREE.SphereGeometry(1, HI > 1 ? 210 : HI ? 150 : 88, HI > 1 ? 132 : HI ? 96 : 56), p = g.attributes.position, o = i * 17.3;
      for (let k = 0; k < p.count; k++) { const x = p.getX(k), y = p.getY(k), z = p.getZ(k); const wx = x + .55 * noise(x * 1.7 + o, y * 1.7, z * 1.7), wy = y + .55 * noise(x * 1.7, y * 1.7 + o, z * 1.7), wz = z + .55 * noise(x * 1.7, y * 1.7, z * 1.7 + o);
        const big = noise(wx * 1.6 + o, wy * 1.6, wz * 1.6), f1 = sm(ridge(wx * 1.9 + o, wy * 1.9, wz * 1.9)), f2 = sm(ridge(wx * 3.7 + o, wy * 3.7 + 3, wz * 3.7)), f3 = sm(ridge(wx * 7.2 + o, wy * 7.2, wz * 7.2 + 5)); const q = .50 + .62 * big + .25 * f1 + .125 * f2 + .048 * f3;
        p.setXYZ(k, x * q * r * 1.25, y * q * r * .72, z * q * r * 1.12); g.attributes.uv.setXY(k, .34 * (wx + .55 * wy), .5 * (wz - .45 * wy)); }
      g.computeVertexNormals(); { const n = g.attributes.normal, w = (HI > 1 ? 210 : HI ? 150 : 88) + 1; for (let a = 0; a < p.count; a += w) { const b = a + w - 1, x = n.getX(a) + n.getX(b), y = n.getY(a) + n.getY(b), z = n.getZ(a) + n.getZ(b), l = Math.hypot(x, y, z) || 1; n.setXYZ(a, x / l, y / l, z / l); n.setXYZ(b, x / l, y / l, z / l); } }
      const wv = weave.clone(); wv.needsUpdate = true; wv.repeat.set(34, 24);
      const m = mesh(g, std({ color: 0xffffff, map: t, normalMap: wv, normalScale: new THREE.Vector2(1.1, 1.1), roughness: .97, sheen: .5, sheenRoughness: .7, sheenColor: new THREE.Color(col).lerp(new THREE.Color(0xffffff), .5), clippingPlanes: CCLIP }, false)); const mb = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: new THREE.Color(col).multiplyScalar(.55), side: THREE.BackSide, clippingPlanes: CCLIP })); mb.userData.noPick = mb.userData.noHi = true; m.add(mb); m.userData.pid = 'drum'; m.userData.noHi = true;
      drumPart.add(m); clothes.push({ m, r, off: i * .74 + (i % 3) * .5, z: -.092 + ((i * 41) % 100) / 100 * .175, rot: i * 1.3, dr: .3 + rnd() * .5 });
    });
  }

  // ---------- water, foam, drops ----------
  const water = new THREE.Group(); tub.add(water); water.traverse(o => o.userData.noHi = true);
  const wCyl = mesh(new THREE.CylinderGeometry(TI - .001, TI - .001, TZ1 - TZ0 - .004, 96, 1, false).rotateX(PI / 2), M.water); wCyl.position.z = (TZ0 + TZ1) / 2; water.add(wCyl);
  const wCut = mesh(new THREE.PlaneGeometry(TZ1 - TZ0 - .004, TI * 2), M.waterCut); wCut.rotation.y = PI / 2; water.add(wCut); wCut.position.z = (TZ0 + TZ1) / 2;
  const wtG = new THREE.PlaneGeometry(1, TZ1 - TZ0 - .004, 60, 24), wTop = mesh(wtG, M.waterTop); wTop.rotation.x = -PI / 2; wTop.position.z = (TZ0 + TZ1) / 2; water.add(wTop); const wt0 = Float32Array.from(wtG.attributes.position.array);
  const NF = HI ? 900 : 420, foam = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 10, 8), std({ color: 0xffffff, roughness: .25, transparent: true, opacity: .72, clearcoat: 1 }), NF); foam.frustumCulled = false; water.add(foam);
  const fd = Array.from({ length: NF }, (_, i) => { const cl = Math.floor(rnd() * 26); return { u: 0, z: 0, cl, r: .0018 + Math.pow(rnd(), 3) * .0075, du: (rnd() + rnd() - 1) * .16, dz: (rnd() + rnd() - 1) * .055, h: rnd(), ph: rnd() * 7 }; }); const clu = Array.from({ length: 26 }, () => [rnd() * 1.9 - .95, TZ0 + .03 + rnd() * .32]);
  const ND = 220, drops = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 10, 8), std({ color: 0xbfe6f8, roughness: .05, transparent: true, opacity: .8, envMapIntensity: 2 }), ND); drops.frustumCulled = false; tub.add(drops);
  const dd = Array.from({ length: ND }, () => ({ a: rnd() * 2 * PI, z: DZ0 + .02 + rnd() * .27, ph: rnd(), sp: .8 + rnd() * 1.2, s: .6 + rnd() }));
  for (const o of [wCyl, wCut, wTop, foam, drops]) { o.castShadow = false; o.userData.noPick = o.userData.noHi = true; }
  // moving water inside hoses
  const flowTex = canvasTex(256, 8, (g, w, h) => { const gr = g.createLinearGradient(0, 0, w, 0); gr.addColorStop(0, '#1b7fb0'); gr.addColorStop(.45, '#bff0ff'); gr.addColorStop(.55, '#bff0ff'); gr.addColorStop(1, '#1b7fb0'); g.fillStyle = gr; g.fillRect(0, 0, w, h); }, true);
  const mkFlow = () => { const t = flowTex.clone(); t.needsUpdate = true; t.repeat.set(5, 1); return new THREE.MeshBasicMaterial({ map: t, transparent: true, opacity: 0, depthWrite: false }); };
  const flowIn = mesh(tube([[-.127, .345, -.225], [-.135, .372, -.19], [-.15, .388, -.10], [-.19, .388, .02], [-.205, .384, .085]], .0048, 90, 10), mkFlow()); drawer.add(flowIn);
  const pour = mesh(tube([[-.150, .222, .13], [-.146, .19, .13], [-.142, .05, .13], [-.140, -.13, .13]], .0065, 60, 10), mkFlow()); tub.add(pour);
  for (const o of [flowIn, pour]) { o.castShadow = false; o.userData.noPick = o.userData.noHi = true; }

  // ---------- floor ----------
  {
    const t = canvasTex(1024, 1024, (g) => { const gr = g.createRadialGradient(512, 512, 10, 512, 512, 512); gr.addColorStop(0, '#2a313c'); gr.addColorStop(.35, '#171c24'); gr.addColorStop(.75, '#0a0d12'); gr.addColorStop(1, '#05070A'); g.fillStyle = gr; g.fillRect(0, 0, 1024, 1024); }, true);
    const f = new THREE.Mesh(new THREE.CircleGeometry(2.6, 96), new THREE.MeshBasicMaterial({ map: t, toneMapped: false })); f.rotation.x = -PI / 2; f.position.y = Y0 - .021; f.userData.noPick = true; scene.add(f);
    const c = canvasTex(256, 256, (g) => { g.clearRect(0, 0, 256, 256); g.filter = 'blur(14px)'; g.fillStyle = 'rgba(0,0,0,.95)'; g.fillRect(40, 42, 176, 172); }, true); const s = new THREE.Mesh(new THREE.PlaneGeometry(.88, .86), new THREE.MeshBasicMaterial({ map: c, transparent: true, depthWrite: false })); s.rotation.x = -PI / 2; s.position.y = Y0 - .0195; s.userData.noPick = true; scene.add(s);
    const sh = new THREE.Mesh(new THREE.CircleGeometry(2.6, 64), new THREE.ShadowMaterial({ opacity: .5 })); sh.rotation.x = -PI / 2; sh.position.y = Y0 - .019; sh.receiveShadow = true; sh.userData.noPick = true; scene.add(sh);
  }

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
  const S = { time: 0, drumAngle: 0, spinF: 0, level: -.15, heat: 0, shake: 0, pump: 0, fill: 0, foam: 1, rest: 0, exp: 0, cutX: .32, coin: 1, block: 1, hi: 0, drops: 0, air: 0, lift: .40 };
  const ease = x => x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x), seg = (t, a, b) => ease((t - a) / (b - a));
  const mtx = new THREE.Matrix4(), qI = new THREE.Quaternion(), vA = V(0, 0, 0), vB = V(0, 0, 0), zAx = V(0, 0, 1);
  function apply() {
    const t = S.time, A = S.drumAngle, sp = S.spinF;
    drum.rotation.z = -A; rot.rotation.z = -A; pul.rotation.z = -A; mp.rotation.z = -A * BR / MR; bearing.userData.balls.forEach(b => b.rotation.z = -A * .47); beltTex.offset.x = (A * BR / drive.userData.beltLen) % 1;
    // clothes
    clothes.forEach((c, i) => {
      const sector = PI * 2 / 3, u = (((A + c.off) % sector) + sector) % sector / sector, R = DR - c.r * .78; let ax, ay;
      if (u < .6) { const a = -PI / 2 - (u / .6) * (PI * .62) + (i % 2) * .22; ax = R * Math.cos(a); ay = R * Math.sin(a); } else { const k = (u - .6) / .4, a0 = -PI / 2 - PI * .62 + (i % 2) * .22, x0 = R * Math.cos(a0), y0 = R * Math.sin(a0), x1 = R * Math.cos(-PI / 2 + (i % 2) * .22), y1 = R * Math.sin(-PI / 2 + (i % 2) * .22); ax = x0 + (x1 - x0) * k + .10 * Math.sin(k * PI); ay = y0 + (y1 - y0) * k * k; }
      const as = -A + i * PI * 2 / clothes.length + .35, bx = (DR - c.r * .42) * Math.cos(as), by = (DR - c.r * .42) * Math.sin(as); let X = ax * (1 - sp) + bx * sp, Y = ay * (1 - sp) + by * sp;
      if (S.rest > 0) { const a = -PI / 2 + ((i % 5) - 2) * .36, rr = R - .055 * Math.floor(i / 5); X += (rr * Math.cos(a) - X) * S.rest; Y += (rr * Math.sin(a) - Y) * S.rest; }
      c.m.position.set(X, Y, c.z); const w = 1 - sp; c.m.rotation.set((c.rot + t * c.dr) * w, (c.rot * 2 + t * .4) * w, (as + PI / 2) * sp + w * (c.rot + Math.sin(t * 1.1 + i) * .5)); c.m.scale.set(1 + .25 * sp, 1 - .38 * sp, 1 + .1 * sp);
    });
    // water
    const lv = S.level; waterPlane.constant = lv + susp.position.y; const wet = lv > -TI + .004; water.visible = wet;
    if (wet) {
      const hw = Math.sqrt(Math.max(TI * TI - lv * lv, 0)) - .002; wTop.position.y = lv; wTop.scale.x = 2 * hw; wCut.position.x = Math.min(S.cutX, .3) - .0006; wCut.visible = Math.abs(S.cutX) < hw;
      const p = wtG.attributes.position; for (let i = 0; i < p.count; i++) { const x = wt0[i * 3], y = wt0[i * 3 + 1]; p.setZ(i, .0035 * Math.sin(x * 22 + t * 4.4) * Math.cos(y * 38 + t * 3) + .0022 * Math.sin(x * 47 - t * 6 + y * 30)); } p.needsUpdate = true; wtG.computeVertexNormals();
      for (let i = 0; i < NF; i++) { const f = fd[i], c = clu[f.cl], x = Math.max(-.99, Math.min(.99, c[0] + f.du + .02 * Math.sin(t * .7 + f.cl))) * hw, z = Math.max(TZ0 + .006, Math.min(TZ1 - .006, c[1] + f.dz + .008 * Math.cos(t * .6 + f.cl * 2))), r = f.r * S.foam; mtx.makeScale(r, r * .85, r); mtx.setPosition(x, lv + r * .5 + f.h * .009 * (1 - Math.abs(f.du) / .16) + .003 * Math.sin(t * 3 + f.ph), z); foam.setMatrixAt(i, mtx); } foam.instanceMatrix.needsUpdate = true;
    }
    // drops: thrown out through the holes while spinning, falling while washing
    drops.visible = S.drops > .01; if (drops.visible) { for (let i = 0; i < ND; i++) { const d = dd[i], k = (t * 2.6 * d.sp + d.ph) % 1, r = DR + .002 + k * (TI - DR - .004), a = d.a - A - k * .10; vA.set(r * Math.cos(a), r * Math.sin(a), d.z); qI.setFromAxisAngle(zAx, a - .9); vB.set(.0052 * d.s, .0015 * d.s, .0015 * d.s).multiplyScalar(S.drops * (1 - k * .5)); mtx.compose(vA, qI, vB); drops.setMatrixAt(i, mtx); } drops.instanceMatrix.needsUpdate = true; }
    for (const [m, k] of [[flowIn, 1], [pour, .8]]) { m.visible = S.fill > .01; m.material.opacity = S.fill * k; m.material.map.offset.x = -t * 2.2; }
    M.heater.emissiveIntensity = S.heat * (3.4 + .5 * Math.sin(t * 6)); heatLight.intensity = S.heat * .9;
    pump.userData.imp.rotation.z = -(S.pumpA || 0); board.userData.led.visible = Math.sin(t * 5) > -.2; level.userData.air.material.color.setScalar(1).lerp(new THREE.Color(0x35D6FF), .35 + .65 * S.air);
    trap.userData.coins.forEach((o, i) => { const k = ease(Math.min(1, Math.max(0, S.coin * 1.9 - i * .45))), j = S.pump * .0012; o.c.position.set(o.p.x + j * Math.sin(t * 23 + i * 2), o.p.y + .024 * (1 - k * k) + j * Math.abs(Math.sin(t * 19 + i)), .188 + (o.p.z - .188) * k); o.c.rotation.set(o.r.x + (1 - k) * 6 + j * 90 * Math.sin(t * 17 + i), o.r.y + (1 - k) * 3, 0); o.c.visible = k > .02; });
    // suspension
    const no = 1 - S.block, amp = S.shake * (1 + 4.6 * no); susp.position.set(amp * .0026 * Math.sin(t * 31), amp * .0055 * Math.sin(t * 31 + 1.4), amp * .0015 * Math.sin(t * 29)); susp.rotation.z = amp * .0075 * Math.sin(t * 31 + .5);
    root.position.set(S.shake * no * .012 * Math.sin(t * 31 + .8), S.shake * no * .004 * Math.abs(Math.sin(t * 31)), 0); root.rotation.z = S.shake * no * .015 * Math.sin(t * 31 + 1.1);
    coils.forEach((c, i) => { const y0 = .168 + susp.position.y; c.position.y = y0 + .006; c.position.x = (i ? 1 : -1) * .2265 + susp.position.x * .5; c.scale.y = .376 - y0 - .006; c.userData.h2.position.set(c.position.x, y0, -.05); });
    damps.forEach(d => { vA.set(d.x * .175, Y0 + .052, .05); vB.set(d.x * .135 + susp.position.x, -.243 + susp.position.y, .05); const L = vA.distanceTo(vB); d.g.position.copy(vA); d.g.rotation.z = -Math.atan2(vB.x - vA.x, vB.y - vA.y); d.rod.position.y = L - .05; d.e2.position.y = L; });
    cutPlane.constant = S.cutX; clothPlane.constant = S.cutX + .055 + .30 * (1 - seg(sp, .55, .95));
    for (const id in P) { const p = P[id], e = seg(S.exp, p.win[0], p.win[1]); p.g.position.copy(p.dir).multiplyScalar(e); }
    P.conc.g.position.y += .22 * (1 - S.block); P.top.g.position.y += S.lift * (1 - S.block);
    for (const m of [hiA, hiAc]) m.opacity = .5 * S.hi; const see = seg(.32 - S.cutX, .08, .22); for (const m of [hiB, hiBc]) m.opacity = .2 * S.hi * see;
  }

  // anchor points for the numbered dots (part-local, metres)
  const ANCH = { conc: ['conc', [.10, .33, .0]], drum: ['drum', [-.05, .19, .0]], tub: ['tub', [0, .258, .13]], gasket: ['gasket', [0, .176, .236]], lock: ['lock', [-.225, .02, .25]], heater: ['heater', [.022, -.240, .03]], spring: ['spring', [-.2265, .28, -.05]], damper: ['damper', [-.158, -.33, .05]], motor: ['drive', [.05, -.338, -.12]], bearing: ['bearing', [.0, .012, -.215]], pump: ['pump', [-.085, -.35, .10]], trap: ['trap', [-.095, -.376, .222]], drawer: ['drawer', [-.147, .355, .15]], level: ['level', [-.02, .315, -.255]], board: ['board', [-.043, .35, .19]] };
  function anchor(id, out) { const [k, p] = ANCH[id]; out.set(...p); return P[k].g.localToWorld(out); }
  return { S, M, P, apply, setDisplay, highlight, anchor, pickables, cutPlane, ease, seg };
}
