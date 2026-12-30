import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { buildWasher } from './model.js';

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
const w = buildWasher(scene, renderer, RENDER ? 2 : innerWidth > 900 ? 1 : 0); const { S, ease, seg } = w;
window.__w = w; window.__r = renderer; window.__cam = camera;
const SPIN = 2 * Math.PI * 1400 / 60 / 14; // spin is shown 14 times slower so the eye can follow

// ---------- the 15 parts: name, what it does, fact, source ----------
const WM = 'Wikipedia, "Washing machine"';
const PARTS = [
  ['conc', 'Concrete weight', 'A heavy block bolted to the tub. It steadies the machine while the drum spins.', 'Many home front-loaders carry about 25 kg (55 lb) of it.', WM + '; New Atlas, 4 Aug 2017.', [1.0, .75, 1.0], .95],
  ['drum', 'Drum and paddles', 'Paddles on the drum wall lift the wet clothes, then drop them.', 'That drop is what pushes water and detergent through the fabric.', WM + ' (front-loader).', [1.0, .22, 1.0], 1.25],
  ['tub', 'Outer tub', 'The still, outer shell that holds the water. The drum turns inside it.', 'It is often plastic, even on some expensive washers.', WM + '.', [1.0, .45, .75], 1.35],
  ['gasket', 'Rubber bellows', 'Folded rubber around the door opening. It seals the door and keeps clothes in the drum.', 'Without it, a sock could slip between the two drums and block the drain.', WM + ' (front-loader).', [1.0, .25, .62], .72],
  ['lock', 'Door lock', 'Keeps the door shut for the whole wash, so the water stays in.', 'If the lock fails, the washer stops, even in the middle of a cycle.', WM + ' (front-loader).', [-.18, .22, 1.0], .85],
  ['heater', 'Heater', 'An electric element under the drum warms the wash water.', 'Most modern European front-loaders take in only cold water and heat it themselves.', WM + '.', [1.0, .42, .8], .62],
  ['spring', 'Springs', 'The tub hangs from springs, so it can move without dragging the cabinet along.', 'An early automatic washer had no suspension. It had to be anchored to the floor so it would not "walk".', 'US patent 9,303,351; ' + WM + '.', [1.0, .3, -.35], .75],
  ['damper', 'Dampers', 'Sliding struts under the tub. Friction inside them calms the shaking.', 'They work together with the springs above.', 'US patent 9,303,351.', [1.0, .05, .6], .62],
  ['motor', 'Motor and belt', 'A small pulley on the motor turns the big pulley on the drum through a belt.', 'In the wash it changes direction every few seconds. Many newer washers drop the belt and drive the drum directly.', WM + '.', [1.0, .2, -.75], 1.0],
  ['bearing', 'Shaft and bearings', 'Two rings of steel balls carry the shaft, so the heavy drum turns freely.', 'Faster spins wear bearings out much sooner.', 'US patent 9,303,351; ' + WM + '.', [1.0, .3, -.12], .5],
  ['pump', 'Drain pump', 'A small motor turns a bladed wheel that pushes the dirty water up the drain hose.', 'If the filter in front of it clogs, the washer may not empty properly.', 'US patent 9,303,351; Samsung and LG support pages.', [1.0, .3, .55], .5],
  ['trap', 'Coin trap', 'A filter in front of the pump. It catches coins, buttons and lint.', 'On many front-loaders you can open it from a small panel at the bottom.', 'LG support, "Cleaning the drain pump filter".', [1.0, .30, .22], .45],
  ['drawer', 'Water valve and drawer', 'Valves send water through the drawer, and it washes the detergent down into the tub.', 'So your detergent reaches the clothes already mixed with water.', 'US patent 9,303,351.', [1.0, .8, .55], .7],
  ['level', 'Water level sensor', 'Rising water squeezes the air in a thin tube. The sensor feels it and stops the fill.', 'This type has no float in the water, just trapped air.', 'US patent 6,481,246.', [1.0, .22, -.10], .62],
  ['board', 'Control board', 'Starts and stops the valves, heater, motor and pump in the right order.', 'Older washers did this with a motor-driven timer full of cams.', WM + '.', [1.0, .3, .45], .5],
];
const TXT = {
  open: ['Inside a washing machine', 'Tap any number to see what that part does. Drag to turn, pinch to zoom.', '', '3D model built by ToolStack: a typical front-loader, not a real brand or model.'],
  wash: ['Wash', 'The drum turns slowly. Paddles lift your clothes and drop them, which pushes water and detergent through the fabric.', '', 'Source: ' + WM + ' (front-loader).'],
  heat: ['Heat', 'The element under the drum warms the water.', 'Some washers can reach 95 °C (203 °F).', 'Source: ' + WM + '.'],
  drain: ['Drain', 'The pump at the bottom pushes the dirty water out through the drain hose.', '', 'Typical design, shown simplified.'],
  spin: ['Spin', 'The clothes press against the drum and the water flies out through its holes.', 'Home front-loaders usually spin at 1,000 to 1,400 turns a minute. Shown here much slower.', 'Source: ' + WM + '.'],
  fill: ['Fill', 'The valve opens. Water runs through the drawer, picks up the detergent and pours into the tub.', '', 'Source: US patent 9,303,351.'],
  noblock: ['Without the weight', 'Same spin, no concrete: the tub swings much more. Put the weight back to compare.', 'The weight counters the forces of the spinning drum.', 'Source: New Atlas, 4 Aug 2017. The shaking is an illustration, not a measurement.'],
};
const STATE = {
  wash: { level: -.135, heat: 0, spinF: 0, speed: 2.0, pump: 0, shake: 0, fill: 0, drops: 0, disp: ['WASH', '0:42'] },
  heat: { level: -.135, heat: 1, spinF: 0, speed: 1.0, pump: 0, shake: 0, fill: 0, drops: 0, disp: ['HEAT', '104°F'] },
  drain: { level: -.262, heat: 0, spinF: 0, speed: .7, pump: 1, shake: 0, fill: 0, drops: 0, disp: ['DRAIN', '0:12'] },
  spin: { level: -.262, heat: 0, spinF: 1, speed: SPIN, pump: 1, shake: 1, fill: 0, drops: 1, disp: ['SPIN', '1400'] },
  fill: { level: -.135, heat: 0, spinF: 0, speed: .8, pump: 0, shake: 0, fill: 1, drops: 0, disp: ['FILL', '0:45'] },
};

if (!RENDER) page(); else video();

function page() {
  const portrait = () => innerHeight > innerWidth;
  const controls = new OrbitControls(camera, renderer.domElement); controls.enableDamping = true; controls.minDistance = .25; controls.maxDistance = 7; controls.enablePan = false;
  const home = () => portrait() ? { p: new THREE.Vector3(1.75, .62, 2.55).multiplyScalar(Math.max(1, .52 / (innerWidth / innerHeight))), t: new THREE.Vector3(-.08, -.02, 0) } : { p: new THREE.Vector3(1.35, .5, 1.85), t: new THREE.Vector3(-.02, -.01, 0) };
  { const h = home(); camera.position.copy(h.p); controls.target.copy(h.t); }
  const EK = () => portrait() ? 1.25 : .7;
  // keep the model centred in the free area between the panels
  function fit() { W = innerWidth; H = innerHeight; camera.aspect = W / H; const dy = portrait() ? ($('info').offsetHeight - $('ui').offsetHeight) / 2 : 0; camera.setViewOffset(W, H, 0, -dy * .9, W, H); camera.updateProjectionMatrix(); renderer.setSize(W, H); }
  let mode = 'wash', sel = null, on = true, cut = 1, exp = 0, expS = 0, block = 1, showDots = true, cyc = -1, tween = null; const seen = new Set();
  const cur = { ...STATE.wash }, NUM = ['level', 'heat', 'spinF', 'speed', 'pump', 'shake', 'fill', 'drops']; let pw = 1, rest = 0, wt = 0, pumpA = 0, hi = 0;
  const dots = PARTS.map((p, i) => { const d = document.createElement('div'); d.className = 'dot'; d.textContent = i + 1; document.body.insertBefore(d, $('info')); return d; });
  function say(t) { $('info').querySelector('h1').textContent = t[0]; $('ptxt').textContent = t[1]; $('pfact').textContent = t[2]; $('psrc').textContent = t[3]; }
  function count() { $('cnt').innerHTML = sel ? `Part <b>${PARTS.findIndex(p => p[0] === sel) + 1}</b> of 15` : `Found <b>${seen.size}</b> of 15 parts`; }
  function go(p, t, d = .9) { tween = { p0: camera.position.clone(), t0: controls.target.clone(), p, t, k: 0, d }; }
  function select(id, fly = true) {
    sel = id; w.highlight(id); w.P.front.g.visible = id !== 'lock'; w.P.conc.g.visible = id !== 'level'; if (id && cut < .6) { cut = 1; $('cut').value = 1; } hi = 1; dots.forEach((d, i) => { d.classList.toggle('sel', PARTS[i][0] === id); });
    if (!id) { count(); return; } const p = PARTS.find(q => q[0] === id); seen.add(id); dots[PARTS.indexOf(p)].classList.add('seen'); say([p[1], p[2], p[3], 'Source: ' + p[4]]); count(); fit();
    if (fly) { const t = w.anchor(id, new THREE.Vector3()), dir = new THREE.Vector3(...p[5]).normalize(); go(t.clone().addScaledVector(dir, p[6] * (portrait() ? 1.75 : 1.5)), t); }
  }
  function flyHome() { const h = home(), f = 1 + EK() * exp + (block ? 0 : .16), z = new THREE.Vector3(0, block ? 0 : .07, .36 * exp); go(h.p.clone().sub(h.t).multiplyScalar(f).add(h.t).add(z), h.t.clone().add(z)); }
  function setMode(m, user = true) {
    mode = m; if (user) { cyc = -1; const was = sel; select(null); if (was) flyHome(); if (block < 1) { setBlock(1); flyHome(); } }
    document.querySelectorAll('#steps button').forEach(b => b.classList.toggle('on', cyc >= 0 ? b.dataset.s === 'cycle' : b.dataset.s === m)); if (!sel) say(block ? TXT[m] : TXT.noblock); fit();
  }
  function setBlock(v) { block = v; $('block').textContent = v ? 'Remove the weight' : 'Put the weight back'; $('block').classList.toggle('on', !v); }
  const CYC = [['fill', 5], ['wash', 6], ['heat', 5], ['drain', 4.5], ['spin', 7]]; let cycT = 0;
  document.querySelectorAll('#steps button').forEach(b => b.onclick = () => { if (b.dataset.s === 'cycle') { cyc = 0; cycT = 0; const was = sel; select(null); if (was) flyHome(); if (!block) setBlock(1); cur.level = -.262; setMode('fill', false); } else setMode(b.dataset.s); });
  $('block').onclick = () => { const v = block ? 0 : 1; setBlock(v); cyc = -1; const was = sel; select(null); mode = 'spin'; document.querySelectorAll('#steps button').forEach(b => b.classList.toggle('on', b.dataset.s === 'spin')); say(v ? ['With the weight', 'The concrete is back on the tub, and the same spin stays much calmer.', 'Many home front-loaders carry about 25 kg (55 lb) of it.', TXT.noblock[3]] : TXT.noblock); if (exp) { exp = 0; $('exp').value = 0; } flyHome(); if (!on) $('power').click(); fit(); };
  $('dots').onclick = () => { showDots = !showDots; $('dots').classList.toggle('on', showDots); };
  $('power').onclick = () => { on = !on; $('power').textContent = on ? 'Turn off' : 'Turn on'; };
  $('cut').oninput = e => { cut = +e.target.value; if (cut < .55 && sel) { select(null); say(TXT.open); fit(); flyHome(); } };
  $('exp').oninput = e => { const v = +e.target.value; if (sel) { select(null); if (block < 1) setBlock(1); say(TXT.open); fit(); exp = v; flyHome(); return; } if (v > 0 && block < 1) setBlock(1); if (!sel) { const f = (1 + EK() * v) / (1 + EK() * exp), dz = .36 * (v - exp); camera.position.sub(controls.target).multiplyScalar(f).add(controls.target); camera.position.z += dz; controls.target.z += dz; } exp = v; };
  const step = d => { const i = sel ? PARTS.findIndex(p => p[0] === sel) : (d > 0 ? -1 : 0); select(PARTS[(i + d + PARTS.length) % PARTS.length][0]); }; $('next').onclick = () => step(1); $('prev').onclick = () => step(-1);
  // tap: nearest number first, then the part under the finger
  const ray = new THREE.Raycaster(), v2 = new THREE.Vector2(); let dn = null; const el = renderer.domElement, v3 = new THREE.Vector3();
  el.addEventListener('pointerdown', e => { dn = [e.clientX, e.clientY, performance.now()]; }); controls.addEventListener('start', () => tween = null);
  el.addEventListener('pointerup', e => {
    if (!dn || Math.hypot(e.clientX - dn[0], e.clientY - dn[1]) > 7) return; dn = null;
    if (showDots) { let b = 24, id = null; dots.forEach((d, i) => { if (d.style.display === 'none') return; const r = Math.hypot(d._x - e.clientX, d._y - e.clientY); if (r < b) { b = r; id = PARTS[i][0]; } }); if (id) return select(id); }
    v2.set(e.clientX / W * 2 - 1, 1 - e.clientY / H * 2); ray.setFromCamera(v2, camera); const hit = ray.intersectObjects(w.pickables, false).find(h => !(h.object.userData.clipped && h.point.x > S.cutX) && !(h.face && h.object.material.side === THREE.FrontSide && h.face.normal.clone().transformDirection(h.object.matrixWorld).dot(ray.ray.direction) > 0));
    if (hit && hit.object.userData.part) select(hit.object.userData.part);
  });
  setMode('wash'); say(TXT.open); count(); fit(); addEventListener('resize', fit);
  // keep it smooth on slower phones: fewer shadow updates first, then a lower pixel ratio
  let ms = 16, lvl = 0, fr = 0, hold = 0; const PR = Math.min(devicePixelRatio, innerWidth > 900 ? 2 : 1.5);
  function adapt(dt) { ms += (dt * 1000 - ms) * .05; fr++; if (++hold > 90 && ms > 27 && lvl < 3) { lvl++; hold = 0; if (lvl === 1) renderer.shadowMap.autoUpdate = false; else { renderer.setPixelRatio(Math.max(1, PR * (lvl === 2 ? .75 : .55))); renderer.setSize(W, H); } } if (lvl > 0 && fr % 4 === 0) renderer.shadowMap.needsUpdate = true; }
  const clock = new THREE.Clock();
  renderer.setAnimationLoop(() => {
    const raw = clock.getDelta(), dt = Math.min(raw, .05); if (raw < .4) adapt(raw);
    if (cyc >= 0 && on) { cycT += dt; if (cycT > CYC[cyc][1]) { cycT = 0; cyc = (cyc + 1) % CYC.length; setMode(CYC[cyc][0], false); } }
    const T = STATE[mode]; for (const k of NUM) cur[k] += (T[k] - cur[k]) * Math.min(1, dt * (k === 'level' ? (mode === 'fill' ? .55 : .9) : k === 'spinF' ? 2 : 3));
    pw += ((on ? 1 : 0) - pw) * Math.min(1, dt * 1.6); rest += ((on ? 0 : 1) - rest) * Math.min(1, dt * (on ? 4 : 1.8)); wt += dt * (.12 + .88 * pw);
    S.time = wt; S.drumAngle += cur.speed * pw * dt; pumpA += dt * 26 * cur.pump * pw; S.pumpA = pumpA; S.level = cur.level; S.heat = cur.heat * pw; S.spinF = cur.spinF * (1 - rest); S.shake = cur.shake * pw; S.fill = cur.fill * pw; S.drops = cur.drops * pw * (cur.spinF > .4 ? 1 : 0); S.rest = rest; S.air = Math.min(1, Math.max(0, (cur.level + .26) / .12));
    S.block += (block - S.block) * Math.min(1, dt * 3); expS += (exp - expS) * Math.min(1, dt * 7); S.exp = expS; S.cutX = .32 - .32 * cut;
    hi += ((sel ? .42 : 0) - hi) * Math.min(1, dt * 1.6); S.hi = sel ? hi * (.8 + .2 * Math.sin(performance.now() / 260)) : 0;
    w.setDisplay(...(on ? T.disp : ['OFF', '--'])); w.apply();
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
    [0, 2.7, 'Many washers hide a<br><b>55 lb concrete block</b>'],
    [2.7, 5.2, '<b>Without it,</b> the spin<br>shakes much harder'],
    [5.2, 7.3, '<b>With it,</b> the drum<br>runs steadier'],
    [7.3, 9.8, 'Paddles lift your clothes<br>and <b>drop</b> them'],
    [9.8, 12.2, 'This rubber fold keeps<br><b>socks out of the drain</b>'],
    [12.2, 14.6, 'And this trap catches<br>your <b>lost coins</b>'],
  ];
  const END = 14.6;
  const TAGS = [[.75, 2.6, 'conc', 'CONCRETE WEIGHT', [600, 640]], [10.2, 12.0, 'gasket', 'RUBBER BELLOWS', [380, 560]], [12.5, 14.4, 'trap', 'COIN TRAP', [330, 640]]];
  const K = [
    [0, [.55, .22, 3.15], [0, .02, 0]], [.42, [1.75, .55, 2.35], [0, .06, 0]], [1.5, [1.62, .82, 1.72], [-.0, .17, -.02]], [2.7, [1.62, .86, 1.62], [0, .18, -.02]],
    [3.3, [2.05, .62, 2.30], [0, .14, 0]], [5.2, [2.15, .60, 2.15], [0, .13, 0]], [5.9, [1.80, .62, 1.95], [0, .08, 0]], [7.3, [1.72, .50, 1.80], [0, .05, 0]],
    [8.0, [1.36, .30, 1.10], [0, -.01, 0]], [9.8, [1.36, .20, 1.16], [0, -.02, 0]],
    [10.5, [.78, .42, .72], [-.03, .15, .20]], [12.2, [.72, .36, .78], [-.03, .15, .20]],
    [12.201, [.62, -.20, .40], [-.105, -.352, .195]], [13.3, [.27, -.25, .30], [-.105, -.362, .212]], [14.6, [.24, -.25, .32], [-.105, -.364, .214]],
    [15.8, [4.5, 1.35, 4.3], [0, .10, .40]], [18, [4.8, 1.3, 4.0], [0, .10, .40]],
  ];
  function cam(t) { let i = 0; while (i < K.length - 2 && t > K[i + 1][0]) i++; const [a, p, q] = K[i], [b, p2, q2] = K[i + 1], u = ease((t - a) / (b - a)); camera.position.copy(V(...p).lerp(V(...p2), u)); camera.lookAt(V(...q).lerp(V(...q2), u)); camera.updateMatrixWorld(true); }
  function st(t) {
    S.cutX = .32 - .32 * seg(t, .02, .42); S.lift = 1.7;
    const spin = 1 - seg(t, 6.7, 7.6); S.spinF = spin; S.speed = 2.1 + (SPIN - 2.1) * spin; S.shake = .9 * spin * (1 - .75 * seg(t, 5.3, 5.9)); S.block = 1 - seg(t, 2.6, 3.15) + seg(t, 4.95, 5.45); S.drops = spin;
    S.level = -.262 + .127 * seg(t, 7.0, 8.4) - .127 * seg(t, 11.9, 13.4); S.fill = seg(t, 6.9, 7.2) * (1 - seg(t, 8.5, 8.9)); S.pump = seg(t, 11.9, 12.4); S.exp = seg(t, END - .1, END + 1.5) * .92; S.air = seg(t, 7.4, 8.4); S.time = t; S.foam = seg(t, 7.6, 8.6);
  }
  let tp = 0, pa = 0, curCap = -1; S.drumAngle = 0; const v = V(0, 0, 0), ln = $('ln'), L = ln.querySelector('line'), C = ln.querySelector('circle'), tag = $('tag');
  window.renderAt = t => {
    const n = Math.max(1, Math.round((t - tp) * 240)), dt = (t - tp) / n; for (let k = 0; k < n; k++) { st(tp + dt * (k + 1)); S.drumAngle += S.speed * dt; pa += dt * 24 * S.pump; } tp = t; st(t); S.pumpA = pa;
    w.setDisplay(...(S.spinF > .5 ? ['SPIN', '1400'] : S.pump > .3 ? ['DRAIN', '0:12'] : ['WASH', '0:42']));
    const TG = TAGS.find(g => t >= g[0] && t < g[1]); w.highlight(TG ? TG[2] : null); const f = TG ? Math.min(seg(t, TG[0], TG[0] + .25), 1 - seg(t, TG[1] - .2, TG[1])) : 0; S.hi = f * (TG && TG[2] === 'gasket' ? .4 : 0); S.coin = seg(t, 12.45, 13.6); w.M.glass.opacity = .2 * (1 - seg(t, 9.7, 10.2) + seg(t, 14.0, 14.3)); 
    w.apply(); scene.updateMatrixWorld(true); cam(t);
    if (TG) { w.anchor(TG[2], v).project(camera); const x = (v.x * .5 + .5) * 1080, y = (.5 - v.y * .5) * 1920; ln.style.display = tag.style.display = 'block'; ln.style.opacity = tag.style.opacity = f; L.setAttribute('x1', x); L.setAttribute('y1', y); L.setAttribute('x2', TG[4][0]); L.setAttribute('y2', TG[4][1]); C.setAttribute('cx', x); C.setAttribute('cy', y); tag.textContent = TG[3]; tag.style.left = TG[4][0] + 'px'; tag.style.top = TG[4][1] + 'px'; } else ln.style.display = tag.style.display = 'none';
    const i = CAPS.findIndex(c => t >= c[0] && t < c[1]); if (i !== curCap) { curCap = i; $('cap').style.display = i < 0 ? 'none' : 'block'; if (i >= 0) $('capt').innerHTML = CAPS[i][2].split('<br>').map(x => '<span>' + x + '</span>').join(''); }
    $('end').style.display = t >= END + .3 ? 'flex' : 'none'; $('end').style.opacity = Math.min(1, (t - END - .3) / .3);
    renderer.render(scene, camera);
  };
  window.ready = true;
}
