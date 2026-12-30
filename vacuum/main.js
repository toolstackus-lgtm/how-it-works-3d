import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { buildVacuum } from './model.js';

const RENDER = new URLSearchParams(location.search).has('render');
if (RENDER) document.body.classList.add('render');
const $ = id => document.getElementById(id);
let W = RENDER ? 1080 : innerWidth, H = RENDER ? 1920 : innerHeight;
const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: RENDER });
renderer.setPixelRatio(RENDER ? 1 : Math.min(devicePixelRatio, innerWidth > 900 ? 2 : 1.5)); renderer.setSize(W, H);
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.0;
renderer.localClippingEnabled = true; renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
document.body.prepend(renderer.domElement);
const scene = new THREE.Scene(); scene.background = new THREE.Color(0x05070A);
const camera = new THREE.PerspectiveCamera(28, W / H, .03, 20);
const w = buildVacuum(scene, renderer, RENDER ? 2 : innerWidth > 900 ? 1 : 0); const { S, ease, seg } = w;
window.__w = w; window.__r = renderer; window.__cam = camera;
const ROT = 34, ROLL = 17; // fan and brush are shown much slower than real life so the eye can follow

// ---------- the 14 parts: name, what it does, fact, source, camera direction, distance ----------
const VC = 'Wikipedia, "Vacuum cleaner"', CY = 'Wikipedia, "Cyclonic separation"';
const PARTS = [
  ['nozzle', 'Cleaning head', 'Sits on the floor and lets room air rush in through the gap.', 'The room air pushes the dust in. The vacuum only lowers the pressure inside.', VC + '.', [1.0, .55, 1.0], .62],
  ['brush', 'Brush roll', 'Rows of bristles sweep and shake the dirt loose from the carpet.', 'The first portable electric vacuum, invented in 1907, already had a rotating brush.', VC + '.', [1.0, .42, .85], .46],
  ['bmotor', 'Brush motor and belt', 'A small second motor turns the brush through a belt.', 'This one makes no suction at all.', VC + ' (dual motor design).', [1.0, .55, .25], .36],
  ['wand', 'Wand', 'The pipe that carries dirty air up from the floor.', 'Shown shorter than a real one, so the whole machine fits.', 'Typical design, simplified.', [1.0, .2, .35], .62],
  ['inlet', 'Cyclone inlet', 'Sends the air in along the wall of the bin, not at the middle.', 'That sideways entry is what makes the air spin into a vortex.', VC + '.', [1.0, .55, -.25], .40],
  ['bin', 'Dust bin', 'The spin throws dirt to the wall. There it slows down and falls to the bottom.', 'A well-designed cyclone loses suction only when the bin is almost full.', VC + '.', [1.0, .28, .75], .56],
  ['lid', 'Bin lid', 'The bottom swings open, so the dirt drops straight out.', 'Cyclone vacuums do not use a bag.', 'US patent 11,116,375; ' + VC + '.', [.8, -.12, 1.0], .42],
  ['shroud', 'Mesh shroud', 'Air leaves the bin through these small holes. Hair and fluff stay outside.', 'From here the air goes up to the small cyclones.', 'US patent 11,116,375.', [1.0, .22, .7], .40],
  ['cones', 'Small cyclones', 'The air splits into a ring of cones and spins again, in tighter circles.', 'As a cone gets narrower, smaller and smaller dust is thrown out.', 'US patent 10,299,648; ' + CY + '.', [1.0, .30, .55], .40],
  ['filter', 'Pre-motor filter', 'Pleated filter that stops the fine dust left in the air before it reaches the fan and motor.', 'Clean or replace it regularly, or the vacuum stops working well.', 'US patent 10,299,648; ' + VC + '.', [1.0, .30, .6], .36],
  ['fan', 'Fan', 'Spins and pushes air out, so the pressure inside the machine drops.', 'That lower pressure is what we call suction.', VC + '.', [1.0, -.22, .7], .32],
  ['motor', 'Motor', 'Copper coils and magnets spin the fan on the same shaft.', 'The filtered air flows past the motor and cools it on the way out.', VC + ' (clean-air design).', [1.0, .30, .7], .38],
  ['hepa', 'Exhaust filter', 'Catches very fine dust before the air goes back into your room.', 'No practical filter can stop every ultrafine particle.', VC + '.', [1.0, .35, .7], .42],
  ['battery', 'Battery pack', 'Rechargeable cells feed the fan motor and the brush motor, so there is no cord.', 'Rechargeable hand-held vacuums spread in the last decades of the 1900s.', 'US patent 10,390,670; ' + VC + '.', [1.0, .30, .1], .46],
];
const TXT = {
  open: ['Inside a bagless vacuum', 'Tap any number to see what that part does. Drag to turn, pinch to zoom.', '', '3D model built by ToolStack: a typical bagless stick vacuum, not a real brand or model. Wand shown shorter.'],
  brush: ['Brush', 'The fan lowers the pressure inside. Room air rushes under the head and pushes the dirt in, while the brush shakes it loose.', 'So a vacuum does not really suck. The air outside pushes.', 'Source: ' + VC + '.'],
  cyclone: ['Cyclone', 'The air enters along the wall and spins. Dirt is thrown outward, hits the wall and drops into the bin.', 'In a bagless vacuum this removes most of the dust before any filter.', 'Source: ' + VC + '.'],
  filter: ['Filter', 'Small cones spin out finer dust, then a pleated filter stops most of what is left.', 'Try "Clog the filter" to see why it needs cleaning.', 'Source: US patent 10,299,648; ' + VC + '.'],
  motor: ['Motor + fan', 'The motor spins the fan. The fan pushes air out of the top, so the pressure below it drops.', 'Shown much slower than real life.', 'Source: ' + VC + '.'],
  battery: ['Battery', 'The cells power both motors: the big one for the air, the small one for the brush.', '', 'Source: US patent 10,390,670. Typical layout, simplified.'],
  clog: ['Clogged filter', 'Same motor, dirty filter: much less air gets through, and the dirt stays on the rug.', 'Clean the filter to bring the airflow back.', 'Source: ' + VC + '. The drop in airflow is an illustration, not a measurement.'],
};
const TOUR = ['nozzle', 'brush', 'wand', 'inlet', 'bin', 'shroud', 'cones', 'filter', 'fan', 'motor', 'hepa'];
const VIEW = { brush: [[0, .045, .13], [1.0, .50, 1.0], .62], cyclone: [[0, .41, 0], [1.0, .22, .85], .62], filter: [[0, .55, 0], [1.0, .30, .7], .55], motor: [[0, .64, 0], [1.0, .22, .8], .52], battery: [[0, .56, -.10], [1.0, .25, .25], .68] };

if (!RENDER) page(); else video();

function page() {
  const portrait = () => innerHeight > innerWidth;
  const controls = new OrbitControls(camera, renderer.domElement); controls.enableDamping = true; controls.minDistance = .25; controls.maxDistance = 7; controls.enablePan = false;
  const home = () => portrait() ? { p: new THREE.Vector3(1.66, .82, 1.74).multiplyScalar(Math.max(1, .50 / (innerWidth / innerHeight), .64 * innerHeight / (innerHeight - $('info').offsetHeight - $('ui').offsetHeight))), t: new THREE.Vector3(0, .355, .02) } : { p: new THREE.Vector3(1.32, .66, 1.38), t: new THREE.Vector3(0, .36, .02) };
  { const h = home(); camera.position.copy(h.p); controls.target.copy(h.t); }
  const EK = () => portrait() ? .62 : .55;
  // keep the model centred in the free area between the panels
  function fit() { W = innerWidth; H = innerHeight; camera.aspect = W / H; const dy = portrait() ? ($('info').offsetHeight - $('ui').offsetHeight) / 2 : 0; camera.setViewOffset(W, H, 0, -dy * .9, W, H); camera.updateProjectionMatrix(); renderer.setSize(W, H); }
  let mode = 'open', sel = null, on = true, cut = 1, exp = 0, expS = 0, clog = 0, showDots = true, tour = -1, tourT = 0, tween = null; const seen = new Set();
  let pw = 1, wt = 0, hi = 0;
  const dots = PARTS.map((p, i) => { const d = document.createElement('div'); d.className = 'dot'; d.textContent = i + 1; document.body.insertBefore(d, $('info')); return d; });
  function say(t) { $('info').querySelector('h1').textContent = t[0]; $('ptxt').textContent = t[1]; $('pfact').textContent = t[2]; $('psrc').textContent = t[3]; }
  function count() { $('cnt').innerHTML = sel ? `Part <b>${PARTS.findIndex(p => p[0] === sel) + 1}</b> of 14` : `Found <b>${seen.size}</b> of 14 parts`; }
  function go(p, t, d = .9) { tween = { p0: camera.position.clone(), t0: controls.target.clone(), p, t, k: 0, d }; }
  function select(id, fly = true) {
    sel = id; w.highlight(id); w.P.head.g.visible = id !== 'bmotor'; if (id && cut < .6) { cut = 1; $('cut').value = 1; } hi = 1; dots.forEach((d, i) => { d.classList.toggle('sel', PARTS[i][0] === id); });
    if (!id) { count(); return; } const p = PARTS.find(q => q[0] === id); seen.add(id); dots[PARTS.indexOf(p)].classList.add('seen'); say([p[1], p[2], p[3], 'Source: ' + p[4]]); count(); fit();
    if (fly) { const t = w.anchor(id, new THREE.Vector3()), dir = new THREE.Vector3(...p[5]).normalize(); go(t.clone().addScaledVector(dir, p[6] * (portrait() ? 1.75 : 1.5)), t); }
  }
  function flyHome() { const h = home(), f = 1 + EK() * exp, z = new THREE.Vector3(0, .14 * exp, .03 * exp); go(h.p.clone().sub(h.t).multiplyScalar(f).add(h.t).add(z), h.t.clone().add(z)); }
  const mark = () => document.querySelectorAll('#steps button').forEach(b => b.classList.toggle('on', tour < 0 && !sel && b.dataset.s === mode)) || $('tour').classList.toggle('on', tour >= 0);
  function setMode(m) { mode = m; tour = -1; select(null); mark(); say(TXT[m]); fit(); if (exp) { exp = 0; $('exp').value = 0; } const q = VIEW[m]; if (q) { const t = new THREE.Vector3(...q[0]); go(t.clone().addScaledVector(new THREE.Vector3(...q[1]).normalize(), q[2] * (portrait() ? 1.75 : 1.5)), t); } else flyHome(); }
  document.querySelectorAll('#steps button').forEach(b => b.onclick = () => setMode(b.dataset.s));
  $('tour').onclick = () => { if (exp) { exp = 0; $('exp').value = 0; } tour = 0; tourT = 0; select(TOUR[0]); mark(); if (!on) $('power').click(); };
  $('clog').onclick = () => { clog = clog ? 0 : 1; $('clog').textContent = clog ? 'Clean the filter' : 'Clog the filter'; $('clog').classList.toggle('on', !!clog); if (!on) $('power').click(); if (exp) { exp = 0; $('exp').value = 0; } tour = -1; mode = 'open'; select(null); S.clean = 0; mark(); say(clog ? TXT.clog : ['Clean filter', 'The air flows again, and the room air pushes the dirt in.', '', 'Source: ' + VC + '.']); fit(); flyHome(); };
  $('spill').onclick = () => { S.clean = 0; if (S.pile > .5) S.pile = .3; if (!sel && mode !== 'brush') setMode('brush'); };
  $('dots').onclick = () => { showDots = !showDots; $('dots').classList.toggle('on', showDots); };
  $('power').onclick = () => { on = !on; $('power').textContent = on ? 'Turn off' : 'Turn on'; };
  $('cut').oninput = e => { cut = +e.target.value; if (cut < .55 && sel) { tour = -1; mode = 'open'; select(null); mark(); say(TXT.open); fit(); flyHome(); } };
  $('exp').oninput = e => { const v = +e.target.value; if (sel) { tour = -1; mode = 'open'; select(null); mark(); say(TXT.open); fit(); exp = v; flyHome(); return; } if (!sel && mode !== 'open') { mode = 'open'; tour = -1; mark(); say(TXT.open); fit(); exp = v; flyHome(); return; } if (!sel) { say(TXT.open); tween = null; const h = home(), f = 1 + EK() * v; const z = new THREE.Vector3(0, .14 * v, .03 * v), d = camera.position.clone().sub(controls.target).normalize(); controls.target.copy(h.t).add(z); camera.position.copy(controls.target).addScaledVector(d, h.p.distanceTo(h.t) * f); } exp = v; };
  const step = d => { const i = sel ? PARTS.findIndex(p => p[0] === sel) : (d > 0 ? -1 : 0); select(PARTS[(i + d + PARTS.length) % PARTS.length][0]); }; $('next').onclick = () => { tour = -1; step(1); mark(); }; $('prev').onclick = () => { tour = -1; step(-1); mark(); };
  // tap: nearest number first, then the part under the finger
  const ray = new THREE.Raycaster(), v2 = new THREE.Vector2(); let dn = null; const el = renderer.domElement, v3 = new THREE.Vector3();
  el.addEventListener('pointerdown', e => { dn = [e.clientX, e.clientY, performance.now()]; }); controls.addEventListener('start', () => tween = null);
  el.addEventListener('pointerup', e => {
    if (!dn || Math.hypot(e.clientX - dn[0], e.clientY - dn[1]) > 7) return; dn = null;
    if (showDots) { let b = 24, id = null; dots.forEach((d, i) => { if (d.style.display === 'none') return; const r = Math.hypot(d._x - e.clientX, d._y - e.clientY); if (r < b) { b = r; id = PARTS[i][0]; } }); if (id) { tour = -1; select(id); mark(); return; } }
    v2.set(e.clientX / W * 2 - 1, 1 - e.clientY / H * 2); ray.setFromCamera(v2, camera); const hit = ray.intersectObjects(w.pickables, false).find(h => !(h.object.userData.clipped && h.point.x > S.cutX) && !(h.face && h.object.material.side === THREE.FrontSide && h.face.normal.clone().transformDirection(h.object.matrixWorld).dot(ray.ray.direction) > 0));
    if (hit && hit.object.userData.part) { tour = -1; select(hit.object.userData.part); mark(); }
  });
  say(TXT.open); count(); fit(); { const h = home(); camera.position.copy(h.p); controls.target.copy(h.t); } S.pile = .3; addEventListener('resize', fit);
  // keep it smooth on slower phones: fewer shadow updates first, then a lower pixel ratio
  let ms = 16, lvl = 0, fr = 0, hold = 0; const PR = Math.min(devicePixelRatio, innerWidth > 900 ? 2 : 1.5);
  function adapt(dt) { ms += (dt * 1000 - ms) * .05; fr++; if (++hold > 90 && ms > 27 && lvl < 3) { lvl++; hold = 0; if (lvl === 1) renderer.shadowMap.autoUpdate = false; else { renderer.setPixelRatio(Math.max(1, PR * (lvl === 2 ? .75 : .55))); renderer.setSize(W, H); } } if (lvl > 0 && fr % 4 === 0) renderer.shadowMap.needsUpdate = true; }
  const clock = new THREE.Clock();
  renderer.setAnimationLoop(() => {
    const raw = clock.getDelta(), dt = Math.min(raw, .05); if (raw < .4) adapt(raw);
    if (tour >= 0) { tourT += dt; if (tourT > 5) { tourT = 0; tour++; if (tour >= TOUR.length) { tour = -1; mode = 'open'; select(null); say(TXT.open); fit(); flyHome(); } else select(TOUR[tour]); mark(); } }
    pw += ((on ? 1 : 0) - pw) * Math.min(1, dt * (on ? 1.8 : 1.1)); const F = pw * (1 - .72 * S.clog); S.clog += (clog - S.clog) * Math.min(1, dt * 1.6); S.flow = F;
    wt += dt * (.25 + .75 * F) * Math.min(1, pw * 3); S.time = wt; S.roll += ROLL * pw * dt; S.rotor += ROT * pw * dt; S.air = 1;
    if (F > .5) { S.clean = Math.min(1.1, S.clean + dt / 26 * F); if (S.clean < 1.05) S.pile = Math.min(.85, S.pile + dt / 70 * F); }
    expS += (exp - expS) * Math.min(1, dt * 7); S.exp = expS; S.cutX = .20 - .20 * cut;
    hi += ((sel ? .42 : 0) - hi) * Math.min(1, dt * 1.6); S.hi = sel ? hi * (.8 + .2 * Math.sin(performance.now() / 260)) : 0;
    w.apply();
    if (tween) { tween.k = Math.min(1, tween.k + dt / tween.d); const e = ease(tween.k); camera.position.lerpVectors(tween.p0, tween.p, e); controls.target.lerpVectors(tween.t0, tween.t, e); if (tween.k >= 1) tween = null; }
    controls.update(); renderer.render(scene, camera);
    const top = portrait() ? $('info').offsetHeight - 4 : 0, bot = portrait() ? H - $('ui').offsetHeight + 6 : H;
    dots.forEach((d, i) => { w.anchor(PARTS[i][0], v3).project(camera); d._x = (v3.x * .5 + .5) * W; d._y = (.5 - v3.y * .5) * H; d._ok = showDots && cut > .55 && v3.z < 1 && d._x > 6 && d._x < W - 6 && d._y > top && d._y < bot; });
    const R = portrait() ? 24 : 28, vis = dots.filter(d => d._ok); // push apart numbers that would overlap
    for (let k = 0; k < 6; k++) for (let a = 0; a < vis.length; a++) for (let b = a + 1; b < vis.length; b++) { const p = vis[a], q = vis[b], dx = q._x - p._x || .01, dy = q._y - p._y, l = Math.hypot(dx, dy); if (l < R) { const s = (R - l) / 2 / l; p._x -= dx * s; p._y -= dy * s; q._x += dx * s; q._y += dy * s; } }
    dots.forEach(d => { d.style.display = d._ok ? 'block' : 'none'; if (d._ok) d.style.transform = `translate(${d._x.toFixed(1)}px,${d._y.toFixed(1)}px)`; });
  });
}

// ---------- Reel ----------
function video() {
  const V = (...a) => new THREE.Vector3(...a);
  camera.fov = 30; camera.setViewOffset(1080, 1920, 0, -120, 1080, 1920); camera.updateProjectionMatrix();
  const CAPS = [
    [0, 2.6, 'Your vacuum<br><b>doesn\'t actually suck</b>'],
    [2.6, 5.2, 'Air in the room<br><b>pushes the dirt in</b>'],
    [5.2, 7.6, 'A fan just lowers<br><b>the pressure inside</b>'],
    [7.6, 10.0, 'Dust <b>spins to the wall</b><br>and drops in the bin'],
    [10.0, 12.2, 'Small cyclones<br>spin out <b>finer dust</b>'],
    [12.2, 14.8, '<b>Clog the filter</b><br>and the dirt stays'],
  ];
  const END = 14.8;
  const TAGS = [[5.7, 7.4, 'fan', 'FAN', [250, 1230]], [10.4, 12.0, 'cones', 'SMALL CYCLONES', [330, 1330]], [12.35, 13.5, 'filter', 'DIRTY FILTER', [300, 1240]]];
  const K = [
    [0, [1.62, .56, .42], [0, .37, -.02]], [.42, [.98, .64, .92], [0, .43, .01]], [1.6, [.72, .56, .62], [0, .43, 0]], [2.6, [.70, .52, .60], [0, .42, 0]],
    [3.3, [.46, .24, .56], [0, .055, .15]], [5.2, [.56, .20, .46], [0, .05, .15]], [5.201, [.46, .60, .44], [0, .610, 0]],
    [5.9, [.36, .57, .31], [0, .625, 0]], [7.6, [.42, .56, .20], [0, .625, 0]],
    [8.3, [.50, .47, .38], [0, .405, 0]], [10.0, [.36, .47, .50], [0, .40, 0]],
    [10.7, [.33, .63, .28], [0, .532, 0]], [12.2, [.37, .60, .20], [0, .535, 0]],
    [12.55, [.33, .66, .24], [0, .585, 0]], [13.5, [.30, .65, .25], [0, .583, 0]], [13.501, [.52, .27, .60], [0, .055, .15]],
    [14.0, [.46, .24, .56], [0, .055, .15]], [14.8, [.48, .24, .55], [0, .055, .15]],
    [16.0, [2.15, 1.05, 2.25], [0, .60, .05]], [18, [2.3, 1.02, 2.08], [0, .60, .05]],
  ];
  function cam(t) { let i = 0; while (i < K.length - 2 && t > K[i + 1][0]) i++; const [a, p, q] = K[i], [b, p2, q2] = K[i + 1], u = ease((t - a) / (b - a)); camera.position.copy(V(...p).lerp(V(...p2), u)); camera.lookAt(V(...q).lerp(V(...q2), u)); camera.updateMatrixWorld(true); }
  function st(t) {
    S.cutX = .20 - .20 * seg(t, .02, .42); S.clog = seg(t, 11.65, 12.3); S.flow = 1 - .78 * S.clog; S.pile = .22 + .30 * Math.min(1, t / 10); S.clean = t < 9 ? .75 * seg(t, 2.8, 5.4) : 0;
    S.exp = seg(t, END, END + 1.5) * .92; S.time = 2 + t * 1.15;
  }
  let tp = 0, curCap = -1; const v = V(0, 0, 0), ln = $('ln'), L = ln.querySelector('line'), C = ln.querySelector('circle'), tag = $('tag');
  window.renderAt = t => {
    st(t); S.roll = ROLL * t; S.rotor = ROT * .35 * t;
    const TG = TAGS.find(g => t >= g[0] && t < g[1]); w.highlight(TG ? TG[2] : null); const f = TG ? Math.min(seg(t, TG[0], TG[0] + .25), 1 - seg(t, TG[1] - .2, TG[1])) : 0; S.hi = f * (TG && TG[2] === 'fan' ? .35 : TG && TG[2] === 'filter' ? 0 : .22);
    w.apply(); scene.updateMatrixWorld(true); cam(t);
    if (TG) { w.anchor(TG[2], v).project(camera); const x = (v.x * .5 + .5) * 1080, y = (.5 - v.y * .5) * 1920; ln.style.display = tag.style.display = 'block'; ln.style.opacity = tag.style.opacity = f; L.setAttribute('x1', x); L.setAttribute('y1', y); L.setAttribute('x2', TG[4][0]); L.setAttribute('y2', TG[4][1]); C.setAttribute('cx', x); C.setAttribute('cy', y); tag.textContent = TG[3]; tag.style.left = TG[4][0] + 'px'; tag.style.top = TG[4][1] + 'px'; } else ln.style.display = tag.style.display = 'none';
    const i = CAPS.findIndex(c => t >= c[0] && t < c[1]); if (i !== curCap) { curCap = i; $('cap').style.display = i < 0 ? 'none' : 'block'; if (i >= 0) $('capt').innerHTML = CAPS[i][2].split('<br>').map(x => '<span>' + x + '</span>').join(''); }
    $('end').style.display = t >= END + .3 ? 'flex' : 'none'; $('end').style.opacity = Math.min(1, (t - END - .3) / .3);
    renderer.render(scene, camera);
  };
  window.ready = true;
}
