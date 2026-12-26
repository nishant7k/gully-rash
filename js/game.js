/* Game rules, physics, rivals, traffic, camera, HUD and menus. */
'use strict';
const RIVALS = [
  ['Bunty', 25, 0xffc21a, 0xe2231a, .955], ['Pinky', 27, 0x8e2bb8, 0xff8fb1, .935], ['Guddu', 28, 0x26262a, 0xffc21a, .915], ['Sweety', 28, 0x0c8a5b, 0xffffff, .9],
  ['Chintu', 26, 0xf26b1d, 0x1f4fd1, .88], ['Lovely', 26, 0xe2231a, 0x0c7c74, .86], ['Raju', 27, 0x5b2a86, 0xffd84d, .84]
];
const PRIZES = [1500, 1000, 700, 400, 250, 150, 100, 50], WHACK = ['DHISHUM!', 'DHADAAM!', 'PHATAAK!', 'THAPPAD!', 'DHAAD!'];
const save = Object.assign({ cash: 0, bikes: [0], bike: 0, route: 0, muted: false, best: {} }, (() => { try { return JSON.parse(localStorage.getItem('gullyrash') || '{}'); } catch { return {}; } })());
const store = () => { try { localStorage.setItem('gullyrash', JSON.stringify(save)); } catch { /* private mode: keep playing without saving */ } };

let renderer, scene, camera, sun, hemi, headlamp, world, fx, T; // T = current track
const G = { mode: 'load', time: 0, clock: 0, riders: [], cars: [], picks: [], shots: [], shake: 0, slow: 0, camFar: false, auto: false, token: 0, viewBike: save.bike };
const keys = {}, press = {}, isTouch = matchMedia('(pointer:coarse)').matches;
const rand = (a, b) => a + Math.random() * (b - a), pickOne = a => a[Math.random() * a.length | 0], V1 = new THREE.Vector3(), C1 = new THREE.Color();

/* ---- particles: one instanced mesh of small cubes ---- */
class Fx {
  constructor() { this.N = 260; this.m = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial(), this.N); this.m.frustumCulled = false; this.d = new THREE.Object3D(); this.i = 0; this.a = Array.from({ length: this.N }, () => ({ l: 0, p: new THREE.Vector3(), v: new THREE.Vector3() })); for (let i = 0; i < this.N; i++) this.m.setColorAt(i, C1.set(0xffffff)); scene.add(this.m); }
  emit(s, x, y, n, colors, spread, size, life, along = 0, up = 2, grav = 9) { const q = T.at(s, x), h = q.h; for (let k = 0; k < n; k++) { const i = this.i = (this.i + 1) % this.N, o = this.a[i]; o.p.set(q.x + rand(-.2, .2), q.y + y, q.z + rand(-.2, .2)); o.v.set(Math.sin(h) * along + rand(-spread, spread), rand(.3, 1) * up, Math.cos(h) * along + rand(-spread, spread)); o.l = o.t = life * rand(.6, 1); o.s = size * rand(.5, 1.2); o.g = grav; o.floor = q.y; this.m.setColorAt(i, C1.set(pickOne(colors))); } this.m.instanceColor.needsUpdate = true; }
  update(dt) { for (let i = 0; i < this.N; i++) { const o = this.a[i]; if (o.l > 0) { o.l -= dt; o.v.y -= o.g * dt; o.p.addScaledVector(o.v, dt); if (o.p.y < o.floor + .04) { o.p.y = o.floor + .04; o.v.multiplyScalar(.5); o.v.y *= -.5; } } const k = o.l > 0 ? o.s * Math.min(1, o.l / o.t * 1.6) : 0; this.d.position.copy(o.p); this.d.rotation.set(o.p.x, o.p.y, 0); this.d.scale.setScalar(k); this.d.updateMatrix(); this.m.setMatrixAt(i, this.d.matrix); } this.m.instanceMatrix.needsUpdate = true; }
}

/* ---- riders ---- */
function addRider(o) {
  const spec = o.spec, r = Object.assign({ s: 0, x: 0, y: 0, vy: 0, v: 0, vx: 0, steer: 0, hp: 100, state: 'ride', inv: 0, atk: null, cool: 0, stun: 0, nitro: 0, boosting: false, bat: 0, item: null, count: 0, parcel: false, done: 0, kos: 0, think: 0, tx: 0, lean: 0, wheel: 0, air: false, hold: 0, cop: false, me: false }, o);
  r.bike = makeBike(spec); r.body = makeRider(o.look); r.body.sit = spec.sit; scene.add(r.bike.root, r.body.root);
  if (r.cop) { r.lights = [0xff2020, 0x2a5cff].map((c, i) => { const m = mesh(new Builder().ball(i ? .16 : -.16, 1.02, -.62, .2, .2, .2, c), MAT.glow, false); r.bike.root.add(m); return m; }); }
  G.riders.push(r); return r;
}
function dropRider(r) { scene.remove(r.bike.root, r.body.root); r.bike.dispose(); r.body.dispose(); }
let lastRamp = null;
function rampAt(s, x) { for (const r of world.ramps) { const L = r.len / 2; if (s > r.s - L && s < r.s + L && Math.abs(x - r.x) < r.w) { lastRamp = r; return (s - r.s + L) / r.len * r.h; } } return -1; }

function ridePhysics(r, inp, dt) {
  const sp = r.spec, off = Math.abs(r.x) > ROAD.half, prev = r.s, max = r.vmax * (world.route.free ? 1.12 : 1) * (r.boosting ? 1.3 : 1) * (r.draft > 0 ? 1.07 : 1) * (r.parcel ? .975 : 1);
  if (r.boosting) { r.nitro -= dt * 30; if (r.nitro <= 0) { r.nitro = 0; r.boosting = false; } }
  let a = -1.2 - r.v * .035;
  if (inp.gas && r.stun <= 0) a = 19 * sp.acc * (r.boosting ? 2.2 : 1) * (r.draft > 0 ? 1.3 : 1) * Math.max(-.6, 1 - Math.pow(r.v / max, 1.7));
  if (inp.brake) a = -30;
  if (off && r.v > 20) a -= (r.v - 20) * 1.3;
  const q = T.at(r.s); a -= q.g * 9;
  if (!r.air) r.v = clamp(r.v + a * dt, 0, world.route.free ? 112 : 95);
  r.steer = damp(r.steer, r.stun > 0 ? 0 : inp.steer, 9, dt);
  const grip = sp.grip * (world.route.rain ? .9 : 1), want = r.steer * Math.min(3 + r.v * .26, 15.5) * grip * clamp(r.v / 8, 0, 1), drift = q.k * r.v * r.v * DRIFT;
  if (r.air && world.route.free) r.vx = damp(r.vx, want * .6, 2.5, dt); // some steering in the air, for lining up landings
  if (!r.air) r.vx = damp(r.vx, want + drift, r.stun > 0 ? 2 : 7, dt);
  r.x += r.vx * dt; r.s += r.v * dt;
  if (Math.abs(r.x) > ROAD.edge) { r.x = Math.sign(r.x) * ROAD.edge; if (Math.abs(r.vx) > 5 && r.me && r.v > 15) { r.v *= .9; G.shake = Math.max(G.shake, .25); Sound.play('bump'); fx.emit(r.s, r.x, .6, 8, [0xffd27a, 0xffffff], 3, .08, .4, r.v * .6); } r.vx *= -.35; }
  // Ramps, speed breakers and gravity
  const k = rampAt(r.s, r.x);
  if (k >= 0 && r.y < k + .4) { if (r.air) landed(r); r.y = k; r.vy = 0; r.air = false; r.onRamp = true; r.ramp = lastRamp; }
  else if (r.onRamp) { r.onRamp = false; if (r.v > 14) { r.vy = Math.min(r.v * r.ramp.k, r.ramp.max); r.air = true; r.jump = { s: r.s, t: G.clock }; if (r.me) { if (r.ramp.type !== 'kick') popAt(r, 'HAWA MEIN!', true); Sound.play('near'); } } else r.air = r.y > 0; }
  if (!r.air) for (const b of world.bumps) if (prev < b && r.s >= b && r.v > 14) { r.vy = r.v * .055; r.air = true; if (r.me) { G.shake = Math.max(G.shake, .3); Sound.play('bump'); } }
  if (r.air) { r.vy -= 12 * dt; r.y += r.vy * dt; if (r.y <= 0) { landed(r); if (r.vy < -3) { if (r.me) { G.shake = Math.max(G.shake, .4); Sound.play('bump'); } fx.emit(r.s, r.x, .1, 8, [0xc9b79a, 0x9c8a72], 2, .14, .5, r.v * .5); } r.y = 0; r.vy = 0; r.air = false; } }
  else if (k < 0) r.y = Math.max(0, r.y - 6 * dt);
  if (r.me && !r.air && !r.done && G.mode === 'race' && G.clock > (r.squeal || 0) && ((r.v > 38 && Math.abs(r.vx) > 11) || (inp.brake && r.v > 28))) { r.squeal = G.clock + .34; Sound.play('screech'); }
  if (off && !r.air && r.v > 12 && Math.random() < dt * 14) fx.emit(r.s - .7, r.x, .1, 1, [0xc9b79a, 0x9c8a72], 1, .22, .6, r.v * .3, 1.5, 3);
  if (r.boosting) fx.emit(r.s - .9, r.x - .2, .5, 1, [0x38c8f5, 0xffffff, 0xffa63d], .5, .15, .25, r.v * .75, .5, 0);
}

/* ---- free ride ---- */
/* Medals: id, name, bronze/silver/gold targets, how to show a value. Your best is kept in save.rides, and a medal is simply a best past its target. */
const metres = v => v + ' m', kms = v => (v / 1000).toFixed(1).replace('.0', '') + ' km', plain = v => String(v);
const GOALS = [
  ['jump', 'Longest jump', [150, 220, 265], metres], ['top', 'Top speed', [230, 285, 330], v => v + ' km/h'], ['dist', 'Distance', [5000, 15000, 30000], kms],
  ['jumps', 'Jumps', [15, 40, 90], plain], ['air', 'Air time', [30, 90, 180], v => v + ' s'], ['coins', 'Coins', [40, 120, 250], plain],
  ['near', 'Near misses', [3, 10, 20], plain], ['clean', 'No-crash run', [3000, 10000, 20000], kms], ['cities', 'Cities explored', [3, 5, 7], plain]
];
const METAL = ['Bronze', 'Silver', 'Gold'], REWARD = [100, 250, 500], best = id => (save.rides && save.rides[id]) || 0, medals = () => GOALS.reduce((n, [id, , t]) => n + t.filter(g => best(id) >= g).length, 0);
const rideDist = () => Math.round(G.ride.laps * T.len + Math.max(0, G.me.s));
function rideStats() { const R = G.ride; return { jump: R.jump, top: Math.round(R.top * 3.1), dist: rideDist(), jumps: R.jumps, air: Math.floor(R.air), coins: G.bonus.coins / 5, near: G.bonus.near / 10, clean: Math.round(R.clean), cities: (save.rides.seen || []).length }; }
/* Records new bests as they happen, so a medal counts even if the page is closed mid-ride. */
function checkMedals() {
  const R = G.ride, B = save.rides, id = world.route.id; B.seen ||= []; if (rideDist() > 1000 && !B.seen.includes(id)) B.seen.push(id);
  const now = rideStats(); let won = false;
  for (const [id, name, t, show] of GOALS) { const old = best(id); if (now[id] <= old) continue; B[id] = now[id]; t.forEach((g, i) => { if (old < g && now[id] >= g) { won = true; save.cash += REWARD[i]; R.prize += REWARD[i]; R.toasts.push([i, `${METAL[i]}: ${name} ${show(g)}`]); } }); }
  if (won) store();
}
function showToast() { const R = G.ride, e = $('medal'); if (!R.toasts.length || G.clock < (R.toastAt || 0)) return; const [i, text] = R.toasts.shift(); R.toastAt = G.clock + 2.8; e.innerHTML = `<i class="m m${i}"></i><span>${text}</span><b>+${rupee(REWARD[i])}</b>`; e.classList.remove('on'); void e.offsetWidth; e.classList.add('on'); Sound.play('win'); }
/* The three medals this ride is closest to, nearest first */
function nextGoals() { const now = rideStats(); return GOALS.filter(g => g[0] !== 'cities').map(([id, name, t, show]) => { const i = t.findIndex(g => best(id) < g); return i < 0 ? null : { f: now[id] / t[i], text: `${name} ${show(now[id])} / ${show(t[i])}`, i }; }).filter(Boolean).sort((a, b) => b.f - a.f).slice(0, 3); }
function drawMedals() {
  $('medalCount').textContent = `${medals()} of ${GOALS.length * 3}`;
  $('medalList').innerHTML = GOALS.map(([id, name, t, show]) => { const v = best(id), i = t.findIndex(g => v < g); return `<li><div><b>${name}</b><span>${t.map((g, k) => `<i class="m ${v >= g ? 'm' + k : ''}" title="${METAL[k]}: ${show(g)}"></i>`).join('')}</span></div><div class="bar"><i style="transform:scaleX(${i < 0 ? 1 : v / t[i]})"></i></div><small>Best ${show(v)}${i < 0 ? ', all done!' : ` · ${METAL[i].toLowerCase()} at ${show(t[i])}`}</small></li>`; }).join('');
}
function landed(r) {
  const j = r.jump, R = G.ride; r.jump = null; if (!j || !r.me || !world.route.free) return;
  const d = Math.round(r.s - j.s), t = G.clock - j.t; R.jumps++; R.air += t; r.nitro = Math.min(100, r.nitro + t * 14);
  if (d > R.jump) { R.jump = d; if (R.old.jump && d > R.old.jump) say(`New best jump: ${d} m`); } if (d > 60) popAt(r, `${d} m!`);
}
function updateFree(dt) {
  const me = G.me, R = G.ride, L = T.len; R.top = Math.max(R.top, me.v);
  if (me.state === 'crash') R.from = rideDist(); else R.clean = Math.max(R.clean, rideDist() - R.from);
  if (G.clock > (R.check || 0)) { R.check = G.clock + .4; checkMedals(); } showToast(); if (!me.boosting) me.nitro = Math.min(100, me.nitro + dt * 7);
  if (me.state === 'ride' && me.y < .5) for (const p of world.pads) if (me.s >= p.s - 4 && me.s < p.s + 4 && Math.abs(me.x - p.x) < 2.4 && G.clock > (R.pad || 0)) { R.pad = G.clock + .8; me.v = Math.min(112, me.v + 16); G.shake = Math.max(G.shake, .3); Sound.play('nitro'); popAt(me, 'ZOOM!', true); fx.emit(me.s, me.x, .4, 14, [0x38c8f5, 0xffffff], 2, .14, .5, me.v * .7, 2); }
  if (me.s < L) return;
  // End of the lap: move everything back by one lap. The road there is identical, so nothing appears to change.
  const a = T.at(me.s), x = a.x, y = a.y, z = a.z, b = T.at(me.s - L), dx = b.x - x, dy = b.y - y, dz = b.z - z;
  me.s -= L; if (me.fall) me.fall.s -= L; if (me.jump) me.jump.s -= L; cam.s -= L; R.laps++; for (const c of G.cars) if (c.live) c.s -= L;
  for (const o of fx.a) { o.p.x += dx; o.p.y += dy; o.p.z += dz; o.floor += dy; } for (const p of G.picks) p.live = true; for (const m of world.marks) m.seen = m.s < 170;
}
function layCoins() { // strings of coins on the flat, and arcs that trace each big jump
  const proto = { coin: makePickup('coin'), chai: makePickup('chai') }, put = (type, s, x, y = 0) => { if (s > T.len - 5) return; const m = proto[type].clone(), q = T.at(s, x); m.position.set(q.x, q.y + .95 + y, q.z); m.rotation.y = q.h; if (y) m.scale.setScalar(2.1); m.visible = false; scene.add(m); G.picks.push({ type, s, x, y, m, live: true, h: q.h }); };
  world.ramps.forEach((r, i) => {
    if (r.type === 'kick') { if (i % 2) for (let k = 0; k < 6; k++) put('coin', r.s - 45 + k * 5, r.x); else if (i % 3 === 0) put('chai', r.s - 40, r.x); return; }
    const v = r.type === 'mega' ? 66 : 58, vy = Math.min(v * r.k, r.max), T1 = (vy + Math.sqrt(vy * vy + 24 * r.h)) / 12, n = r.type === 'mega' ? 10 : 7;
    for (let k = 1; k <= n; k++) { const t = T1 * k / (n + 1); put('coin', r.s + r.len / 2 + v * t, r.x, Math.max(0, r.h + vy * t - 6 * t * t)); }
  });
}
function endRide() {
  const R = G.ride, b = G.bonus, old = R.old, sum = b.coins + b.near; checkMedals(); const now = rideStats(), next = nextGoals()[0];
  G.mode = 'over'; Sound.playing = false; $('hud').hidden = $('touch').hidden = $('pause').hidden = true; save.cash += sum; store();
  const beat = GOALS.filter(([id]) => id !== 'cities' && now[id] > (old[id] || 0)).map(g => g[0]);
  $('resTitle').textContent = beat.includes('jump') ? 'New best jump!' : beat.length ? 'New personal best!' : 'Mast ride!';
  $('board').innerHTML = GOALS.filter(g => g[0] !== 'cities').map(([id, name, , show]) => `<li class="${beat.includes(id) ? 'me' : ''}"><span>${name}</span><small>${beat.includes(id) ? 'new best' : `best ${show(old[id] || 0)}`}</small><span>${show(now[id])}</span></li>`).join('');
  $('bill').innerHTML = [['Coins', b.coins], ['Near misses', b.near], ['New medals', R.prize]].map(q => `<div><span>${q[0]}</span><span>${rupee(q[1])}</span></div>`).join('') + `<div class="sum"><span>Earned</span><span>${rupee(sum + R.prize)}</span></div><div><span>Medals</span><span>${medals()} of ${GOALS.length * 3}</span></div>` + (next ? `<p>Next ${METAL[next.i].toLowerCase()}: ${next.text}</p>` : ''); $('again').textContent = 'Ride again'; $('result').hidden = false;
}

/* ---- fighting ---- */
const canHit = (a, b) => b !== a && b.state === 'ride' && b.inv <= 0 && !b.done;
function nearest(a, reach) { let best = null, bd = 9; for (const b of G.riders) { if (!canHit(a, b)) continue; const ds = Math.abs(b.s - a.s), dx = Math.abs(b.x - a.x); if (ds < 2.8 && dx < reach && Math.abs(b.y - a.y) < 1.3 && ds + dx < bd) { bd = ds + dx; best = b; } } return best; }
function attack(r, kind) {
  if (r.atk || r.stun > 0 || r.state !== 'ride') return;
  if (kind === 'punch' && r.bat > 0) kind = 'bat';
  const n = nearest(r, 4);
  r.atk = { kind, t: 0, dur: kind === 'bat' ? .5 : .42, side: n ? Math.sign(n.x - r.x) || 1 : r.lastSide || 1, hit: false }; r.lastSide = r.atk.side;
  if (near(r)) Sound.play('swing');
}
const DRIFT = .1; // how hard bends push you wide
const near = r => Math.abs(r.s - G.me.s) < 60;
function landHit(r) {
  const k = r.atk.kind, reach = k === 'bat' ? 2.9 : k === 'kick' ? 2.6 : 2.35, b = nearest(r, reach);
  if (!b || (b.x - r.x) * r.atk.side < -.3) return;
  hurt(b, { punch: 15, kick: 11, bat: 30 }[k], r, r.atk.side * { punch: 3.5, kick: 10, bat: 6 }[k]);
  if (k === 'bat' && --r.bat <= 0 && r.me) say('Bat broke');
  if (near(r)) { Sound.play(k); popAt(b, pickOne(WHACK)); if (b.me) shout(r, 'hit'); else if (r.me) shout(b, 'ouch'); }
  if (r.me) { r.nitro = Math.min(100, r.nitro + 9); G.slow = .07; G.shake = Math.max(G.shake, .25); }
}
function hurt(b, dmg, by, push = 0) {
  b.hp -= dmg / b.spec.tough; b.vx += push; b.stun = Math.max(b.stun, .28); b.angry = by; b.v *= .97;
  if (b.me) { $('hurt').style.opacity = .8; G.shake = Math.max(G.shake, .45); }
  fx.emit(b.s, b.x, 1.5, 6, [0xffc21a, 0xffffff], 2.5, .09, .35, b.v);
  if (b.parcel && by && by !== b && by.state === 'ride' && !by.cop && !by.done && Math.random() < .42) giveParcel(by);
  if (b.hp <= 0) crash(b, by);
}
function crash(r, by) {
  if (r.state !== 'ride' || r.done) return;
  r.state = 'crash'; r.t = 0; r.atk = null; r.boosting = false;
  const v = Math.max(r.v, 9); r.fall = { s: r.s, x: r.x, y: r.y + .4, vs: v * .75, vx: r.vx * .5 + rand(-1, 1), vy: 3 + v * .1, spin: 0, w: 6 + v * .2 }; r.slide = { vs: v * .6, vx: r.vx + rand(-2, 2), yaw: 0, w: rand(-5, 5) }; r.v = 0; r.vy = 0;
  if (near(r)) Sound.play('crash'); fx.emit(r.s, r.x, .5, 22, [0xffd27a, 0xff8a3d, 0xdddddd, 0x555555], 5, .16, .9, v * .5, 5);
  if (r.me) { G.shake = 1; shout(by && by !== r && !by.me ? by : null, by && by.cop ? 'cop' : 'crash'); say(`${by && by.cop ? 'Knocked off by the cop!' : 'Wiped out!'} ${isTouch ? 'Tap Get up!' : 'Mash Space to get up'}`); }
  if (by && by !== r) { by.kos++; if (by.me) { G.bonus.ko += 100; popAt(r, r.cop ? 'COP DOWN! +₹100' : 'KNOCKOUT! +₹100', true); if (r.bat && !by.bat) { by.bat = 5; say(`You took ${r.name}'s bat`); } } }
  if (r.parcel) { if (by && by !== r && by.state === 'ride' && !by.cop && !by.done) giveParcel(by); else dropParcel(r.s + 14, clamp(r.x, -6, 6)); }
}
function giveParcel(r) { const old = G.riders.find(o => o.parcel); if (old) old.parcel = false; r.parcel = true; G.loose = null; G.parcelMesh.visible = false; if (r.me) { say('You have the parcel. Reach the finish for ₹500'); Sound.play('pick'); } else if (old && old.me) { say(`${r.name} stole your parcel!`); shout(r, 'parcel', true); } else say(`${r.name} has the parcel`); }
function dropParcel(s, x) { const o = G.riders.find(r => r.parcel); if (o) o.parcel = false; G.loose = { s: Math.min(s, T.len - 30), x }; G.parcelMesh.visible = true; }
function updateCrash(r, dt) {
  r.t += dt; const f = r.fall, l = r.slide;
  f.s += f.vs * dt; f.x = clamp(f.x + f.vx * dt, -ROAD.edge, ROAD.edge); f.vy -= 13 * dt; f.y += f.vy * dt; f.spin += f.w * dt;
  if (f.y < 0) { f.y = 0; f.vy = Math.abs(f.vy) > 2 ? -f.vy * .4 : 0; f.vs *= .72; f.vx *= .7; f.w *= .65; } if (f.y === 0) { f.vs = damp(f.vs, 0, 3, dt); f.w = damp(f.w, 0, 5, dt); if (f.vs < 4) f.spin = damp(f.spin, (Math.round(f.spin / Math.PI - .5) + .5) * Math.PI, 7, dt); } // settle lying flat
  r.s += l.vs * dt; r.x = clamp(r.x + l.vx * dt, -ROAD.edge, ROAD.edge); r.y = Math.max(0, r.y - 5 * dt); l.vs = damp(l.vs, 0, 2, dt); l.vx = damp(l.vx, 0, 2, dt); l.yaw += l.w * dt; l.w = damp(l.w, 0, 2, dt);
  if (l.vs > 3 && Math.random() < .5) fx.emit(r.s, r.x, .1, 1, [0xffd27a, 0xff8a3d], 2, .08, .3, l.vs * .7, 2);
  if (r.t > 1.7) { r.state = 'ride'; r.x = clamp(r.x, -7, 7); r.y = 0; r.air = false; r.v = 24; r.vx = 0; r.hp = Math.max(r.hp, 65); r.inv = 2.2; r.stun = 0; }
}
function throwItem(r) {
  if (!r.item || r.atk || r.stun > 0) return;
  let target = null, bd = 85; for (const b of G.riders) { const d = b.s - r.s; if (canHit(r, b) && d > 2 && d < bd) { bd = d; target = b; } }
  const m = makePickup(r.item).children[0]; m.scale.setScalar(r.item === 'bomb' ? .6 : .8); scene.add(m);
  G.shots.push({ kind: r.item, s: r.s + 1, x: r.x, y: 1.6, vy: r.item === 'bomb' ? 5 : 1.5, v: r.v + (r.item === 'bomb' ? 30 : 36), by: r, target, t: 0, m });
  r.atk = { kind: 'throw', t: 0, dur: .4, side: 1, hit: true }; Sound.play('throw'); if (--r.count <= 0) r.item = null;
}
function explode(p) {
  Sound.play('boom'); fx.emit(p.s, p.x, .5, 60, [0xff5a1f, 0xffc21a, 0xffffff, 0x44403c], 9, .42, .9, p.v * .3, 9); if (Math.abs(p.s - G.me.s) < 50) G.shake = 1;
  for (const b of G.riders) if (b !== p.by && canHit(p.by, b)) { const d = Math.hypot(b.s - p.s, b.x - p.x); if (d < 8) hurt(b, 135 * (1 - d / 14) * b.spec.tough, p.by, Math.sign(b.x - p.x) * 6); }
  popXY(p.s, p.x, 1.5, 'DHADAAM!');
}
function updateShots(dt) {
  G.shots = G.shots.filter(p => {
    p.t += dt; const t = p.target;
    if (t && t.state === 'ride') { p.x = damp(p.x, t.x, 5, dt); const gap = t.s - p.s; if (p.kind === 'bomb') p.v = Math.max(t.v + clamp(gap * 2.2, -6, 34), 5); }
    p.s += p.v * dt; p.vy -= (p.kind === 'bomb' ? 9 : 3) * dt; p.y += p.vy * dt; if (p.y < .3) { p.y = .3; p.vy = Math.abs(p.vy) * .45; }
    const q = T.at(p.s, p.x); p.m.position.set(q.x, q.y + p.y, q.z); p.m.rotation.set(p.t * 11, q.h, p.t * 7);
    let end = p.t > 2.6;
    if (p.kind === 'bomb') { if (p.t > .35 && ((t && Math.abs(t.s - p.s) < 1.8) || p.t > 2)) { explode(p); end = true; } else fx.emit(p.s, p.x, p.y + .4, 1, [0xffe27a], 1, .08, .2, p.v); }
    else for (const b of G.riders) if (!end && b !== p.by && canHit(p.by, b) && Math.abs(b.s - p.s) < 1.7 && Math.abs(b.x - p.x) < 1) { hurt(b, 34, p.by, rand(-5, 5)); Sound.play('punch'); popAt(b, 'CHAPPAL!'); end = true; }
    if (end) { scene.remove(p.m); p.m.geometry.dispose(); } return !end;
  });
}

/* ---- rivals ---- */
function brain(r, dt) {
  const me = G.me; r.think -= dt; r.cool -= dt;
  let foe = r.cop ? (me.state === 'ride' ? me : null) : null;
  if (!r.cop && r !== me) { if (Math.abs(me.s - r.s) < 7 && me.inv <= 0) foe = me; for (const b of G.riders) if (b !== r && b.parcel && Math.abs(b.s - r.s) < 9) foe = b; if (r.angry && Math.abs(r.angry.s - r.s) < 9) foe = r.angry; }
  if (r.think <= 0) {
    r.think = .12 + Math.random() * .06;
    const engage = foe && foe.state === 'ride' && Math.abs(foe.s - r.s) < 9, pref = engage ? foe.x + (r.x < foe.x ? -1.5 : 1.5) : G.loose && G.loose.s > r.s && G.loose.s - r.s < 70 && !r.cop ? G.loose.x : r.line + Math.sin(r.s * .012 + r.line) * 1.4;
    let best = 1e9;
    for (let x = -7.4; x <= 7.41; x += .74) {
      let c = Math.abs(x - pref) * (engage ? .8 : .35) + Math.abs(x - r.x) * .2 + (x > 1 ? .7 : 0);
      for (const o of G.cars) { const rel = r.v - o.v * o.dir, d = o.s - r.s - o.def.hl; if (d < -o.def.hl * 2 - 1.5 || rel <= 0) continue; const tt = Math.max(0, d) / rel; if (tt > 2.3) continue; const gap = Math.abs(x - o.x) - o.def.hw; if (gap < 1.05) c += (2.5 - tt) * 9 * (1.4 - gap * .5); const lo = Math.min(x, r.x), hi = Math.max(x, r.x); if (tt < .45 && o.x > lo && o.x < hi) c += 16; } // don't cut across something alongside
      if (c < best) { best = c; r.tx = x; }
    }
  }
  if (foe && r.cool <= 0 && G.time > 7 && r.state === 'ride' && Math.abs(foe.s - r.s) < 2.4 && Math.abs(foe.x - r.x) < 2.5 && canHit(r, foe)) { attack(r, r.cop || Math.random() < .7 ? 'punch' : 'kick'); r.cool = rand(.9, 2) * (r.cop ? 1.9 : foe === me ? 1.9 : 1.15); }
  return { gas: true, brake: false, steer: clamp((r.tx - r.x) * .85 - r.vx * .12, -1, 1) };
}

/* ---- traffic ---- */
const FACTORY = {};
/* Everyone has something to say, in a bubble. */
function shout(r, kind, force) {
  if (!r || (!force && G.clock < (G.nextShout || 0))) return; const pool = (LINES[kind] || []).concat(world.route.lines[kind] || [], world.route.lines[kind] || []); if (!pool.length) return;
  let l; do l = pickOne(pool); while (l === G.lastLine && pool.length > 1); G.lastLine = l; G.nextShout = G.clock + 3.4; popXY(r.s, r.x, 2.7 + r.y, l, 't');
}
function setTraffic(flow) { for (const c of G.cars) scene.remove(c.m); G.cars = flow.map(type => { const m = FACTORY[type](); m.visible = false; scene.add(m); return { type, def: VEHICLES[type], m, s: -999, x: 0, v: 0, dir: 1, turn: 1.5 }; }); }
function placeCar(c, ahead) {
  for (let t = 0; t < 12; t++) {
    const s = ahead; let lane, dir = 1;
    if (c.type === 'cow') lane = rand(-5, 5); else if (c.type === 'cart') lane = pickOne([-7, 7]); else { lane = pickOne(world.route.free ? [-6, 6] : ROAD.lanes) + rand(-.3, .3); dir = lane < 0 ? 1 : -1; }
    if (s > 130 && s < T.len + 200 && !G.cars.some(o => o !== c && o.live && Math.abs(o.s - s) < o.def.hl + c.def.hl + 34)) { Object.assign(c, { s, x: lane, dir, v: c.def.v * rand(1.2, 1.5), live: true, near: false, honk: false }); c.cruise = c.v; c.m.visible = true; return; }
    ahead += rand(20, 60);
  }
  c.live = false; c.s = -999; c.m.visible = false;
}
function updateCars(dt) {
  const me = G.me;
  for (const c of G.cars) {
    if (!c.live || c.s < me.s - 45 || c.s > me.s + 900) { if (G.cars.indexOf(c) >= world.route.traffic) { c.live = false; c.m.visible = false; continue; } placeCar(c, me.s + rand(380, 820)); if (!c.live) continue; }
    let v = c.cruise; for (const o of G.cars) if (o !== c && o.live && Math.abs(o.x - c.x) < 1.8) { const gap = (o.s - c.s) * c.dir - o.def.hl - c.def.hl; if (gap > -1 && gap < 9) v = Math.min(v, o.dir === c.dir ? o.v * .9 : 0); }
    c.v = damp(c.v, v, 2, dt); c.s += c.v * c.dir * dt; if (c.shove) { c.x += c.shove * dt; c.shove = damp(c.shove, 0, 4, dt); }
    const q = T.at(c.s, c.x); c.m.position.set(q.x, q.y, q.z); c.m.rotation.set(c.dir > 0 ? -Math.atan(q.g) : Math.atan(q.g), q.h + (c.type === 'cow' ? c.turn : c.dir > 0 ? 0 : Math.PI), 0, 'YXZ');
    const ds = c.s - me.s; if (c.ds > 0 && ds <= 0 && Math.abs(c.x - me.x) < 6 && me.v - c.v * c.dir > 18 && G.mode === 'race') Sound.play('whoosh'); c.ds = ds;
    if (!c.honk && c.dir < 0 && ds > 0 && ds < 60 && Math.abs(c.x - me.x) < 1.8 && G.mode === 'race') { c.honk = true; Sound.play('horn'); }
    if (c.type === 'cow' && !c.honk && ds > 0 && ds < 30 && G.mode === 'race') { c.honk = true; Sound.play('moo'); }
    for (const r of G.riders) {
      if (r.state !== 'ride' || r.done) continue;
      const d = c.s - r.s, dx = r.x - c.x, L = c.def.hl + .75, W = (c.type === 'cow' ? .85 : c.def.hw) + .16;
      if (r.me && !c.near && Math.abs(d) < L && Math.abs(dx) < W + .85 && Math.abs(dx) > W && r.v - c.v * c.dir > 14 && r.y < 1) { c.near = true; r.nitro = Math.min(100, r.nitro + 16); G.bonus.near += 10; popAt(r, 'Close! +₹10', true); Sound.play('near'); if (Math.random() < .5) shout({ s: c.s, x: c.x, y: .4, pitch: rand(.6, 1.2) }, 'near'); }
      if (Math.abs(d) > L || Math.abs(dx) > W || r.y > (c.def.hl > 3 ? 3 : 1.35)) continue;
      const rel = r.v - c.v * c.dir, side = Math.sign(dx) || 1;
      if (!r.me && Math.abs(r.s - me.s) > 130) { r.x = c.x + side * W; continue; } // far-off rivals only get nudged
      if (r.inv > 0 || (Math.abs(dx) > W - .5 && Math.abs(d) < L - .15) || Math.abs(rel) < 15) { r.x = c.x + side * (W + .02); r.vx = side * 3.5; if (r.inv <= 0) { r.v = Math.max(0, r.v - Math.abs(rel) * .16); if (r.me) { r.hp -= 4; if (r.hp <= 0) crash(r, null); } } if (d > L - .5 && rel > 0) { r.v = Math.min(r.v, Math.max(0, c.v * c.dir)); } if (r.me && r.inv <= 0) { G.shake = Math.max(G.shake, .4); Sound.play('bump'); fx.emit(r.s, r.x, .6, 6, [0xffd27a], 3, .08, .3, r.v * .7); } }
      else { const by = r.stun > 0 || r.kicked > 0 ? r.angry : null; c.shove = -side * .8; crash(r, by && by !== r ? by : null); }
    }
  }
}

/* ---- pickups ---- */
function layPickups() {
  const kinds = ['chai', 'bat', 'chappal', 'samosa', 'bomb', 'chai', 'chappal']; let k = 0;
  for (let s = 170; s < T.len - 80; s += rand(95, 150)) { if (k % 2) { const x = pickOne([-6, -4, -2, 2]); for (let i = 0; i < 6; i++) addPick('coin', s + i * 5, x + Math.sin(i * .5) * .8); } else addPick(kinds[(k / 2 + save.route) % kinds.length | 0], s, pickOne([-6, -4, -2, 0, 2, 4])); k++; }
}
function addPick(type, s, x) { const m = makePickup(type), q = T.at(s, x); m.position.set(q.x, q.y + .95, q.z); m.rotation.y = q.h; scene.add(m); G.picks.push({ type, s, x, m, live: true, h: q.h }); }
function updatePicks(dt) {
  const me = G.me;
  for (const p of G.picks) { if (!p.live) continue; p.m.visible = p.s > me.s - 12 && p.s < me.s + 230; if (!p.m.visible) continue; p.m.children[0].rotation.y = G.clock * 2.6 + p.s; if (me.state === 'ride' && !me.done && Math.abs(p.s - me.s) < 1.7 && Math.abs(p.x - me.x) < (p.y ? 1.9 : 1.35) && Math.abs(me.y - (p.y || 0)) < (p.y ? 3 : 1.8)) { p.live = false; p.m.visible = false; take(p.type); } }
  if (G.loose) { const q = T.at(G.loose.s, G.loose.x); G.parcelMesh.position.set(q.x, q.y + 1 + Math.sin(G.clock * 4) * .12, q.z); G.parcelMesh.rotation.y = G.clock * 2; for (const r of G.riders) if (r.state === 'ride' && !r.cop && !r.done && Math.abs(r.s - G.loose.s) < 2 && Math.abs(r.x - G.loose.x) < 1.5) { giveParcel(r); break; } if (G.loose && G.riders.every(r => r.done || r.cop || r.s > G.loose.s + 25)) { const lead = G.riders.filter(r => !r.cop && !r.done).sort((a, b) => b.s - a.s)[0]; if (lead && lead.s < T.len - 250) dropParcel(lead.s + 170, pickOne([-6, -2, 2])); } }
}
function take(type) {
  const me = G.me; if (type === 'coin') { G.bonus.coins += world.route.free ? 5 : 10; // races should stay the best way to earn
    Sound.play('coin'); return; }
  Sound.play('pick'); say(PICKUPS[type].label);
  if (type === 'chai') me.nitro = Math.min(100, me.nitro + 55); if (type === 'samosa') me.hp = Math.min(100, me.hp + 45); if (type === 'bat') me.bat = 6;
  if (type === 'chappal') { me.item = type; me.count = 3; } if (type === 'bomb') { me.item = type; me.count = 2; }
}

/* ---- one simulation step ---- */
function step(dt) {
  const me = G.me, live = G.mode === 'race'; G.clock += dt;
  if (live) G.time += dt;
  for (const r of G.riders) {
    r.inv -= dt; r.stun -= dt; r.kicked = (r.kicked || 0) - dt;
    if (r.state === 'crash') { updateCrash(r, dt); continue; }
    let inp;
    if (!live) inp = { gas: false, brake: true, steer: 0 };
    else if (r.me && !r.done && !G.auto) { inp = { gas: keys.gas || (isTouch && !keys.brake), brake: keys.brake, steer: keys.axis || (keys.right ? 1 : 0) - (keys.left ? 1 : 0) }; }
    else inp = brain(r, dt);
    if (r.done) { inp.gas = r.v < 22; inp.brake = r.v > 26; }
    if (!r.me) { // rivals ease off when far ahead and push when behind, so there is always a fight
      const gap = me.s - r.s; r.vmax = r.cop ? clamp(me.v + clamp(gap * .5, -7, 9), 12, 92) : r.base * (1 + clamp(gap / 550, -.13, .1)); if (r.cop && r.state === 'ride') { if ((me.state === 'crash' || me.v < 9) && gap < 25 && gap > -9) r.v = Math.min(r.v, Math.max(0, gap * 1.4)); else r.v = Math.max(r.v, Math.min(r.vmax, 20)); } // pull up beside a stopped player
      if (!r.cop && live && !r.done && Math.random() < dt * .05) { r.nitro = 45; r.boosting = true; }
    }
    slipstream(r, dt); ridePhysics(r, inp, dt);
    if (r.atk) { r.atk.t += dt; if (!r.atk.hit && r.atk.t > r.atk.dur * .46) { r.atk.hit = true; landHit(r); } if (r.atk && r.atk.t > r.atk.dur) r.atk = null; }
    if (!r.done && !r.cop && !world.route.free && r.s >= T.len) finish(r);
  }
  // Riders push each other apart
  const R = G.riders; for (let i = 0; i < R.length; i++) for (let j = i + 1; j < R.length; j++) { const a = R[i], b = R[j]; if (a.state !== 'ride' || b.state !== 'ride') continue; const ds = Math.abs(a.s - b.s), dx = b.x - a.x; if (ds < 1.8 && Math.abs(dx) < .85) { const p = (Math.sign(dx) || 1) * (.85 - Math.abs(dx)) * .5; a.x -= p; b.x += p; a.vx -= p * 5; b.vx += p * 5; } }
  if (live) { if (!me.done) { if (press.punch > 0 && me.state === 'crash' && me.t > .5) { me.t += .28; press.punch = 0; }
    // Presses made mid-swing or while stunned are held briefly rather than lost
    if (me.state === 'ride' && !me.atk && me.stun <= 0) for (const k of ['punch', 'kick', 'throw']) if (press[k] > 0) { press[k] = 0; if (k === 'throw') throwItem(me); else attack(me, k); break; }
     // Keyboard: hold for nitro. Touch: one tap keeps it burning, so the thumb is free to fight
     if (!me.boosting) me.burn = false;
     if ((keys.nitro || press.nitro > 0) && me.nitro > 12 && !me.boosting && me.state === 'ride') { me.boosting = true; me.burn = press.nitro > 0; press.nitro = 0; Sound.play('nitro'); } if (!keys.nitro && !me.burn && !G.auto) me.boosting = false; } if (world.route.free) updateFree(dt); else updateCop(dt); updateBanter(dt); }
  for (const k in press) press[k] -= dt;
  updateCars(dt); updatePicks(dt); updateShots(dt); fx.update(dt);
}
/* Tuck in behind anyone and their slipstream pulls you along and charges nitro. */
function slipstream(r, dt) {
  let on = false; if (r.state === 'ride' && !r.done && r.v > 30) { for (const o of G.riders) if (o !== r && o.state === 'ride' && o.s - r.s > 2 && o.s - r.s < 20 && Math.abs(o.x - r.x) < 1.1) on = true; for (const c of G.cars) if (c.live && c.dir > 0 && c.s - r.s > c.def.hl && c.s - r.s < 26 && Math.abs(c.x - r.x) < 1.3) on = true; }
  r.draft = clamp((r.draft || 0) + (on ? dt : -dt * 2), -.35, .5); if (!r.me) return;
  if (r.draft > 0 && on) { r.nitro = Math.min(100, r.nitro + dt * 14); if (!r.drafting) { r.drafting = true; if (G.clock > (G.nextDraft || 0)) { G.nextDraft = G.clock + 7; popAt(r, 'Slipstream!', true); } } } else if (r.draft <= -.3) r.drafting = false;
}
/* Landmark names, and trash talk when someone overtakes. */
function updateBanter(dt) {
  const me = G.me; 
  for (const m of world.marks) if (!m.seen && me.s > m.s - 170 && me.s < m.s) { m.seen = true; $('place').textContent = m.name; $('place').classList.remove('on'); void $('place').offsetWidth; $('place').classList.add('on'); }
  for (const r of G.riders) { if (r.me || r.cop) continue; const ahead = r.s > me.s; if (r.ahead === false && ahead && r.state === 'ride' && me.state === 'ride') shout(r, 'pass'); r.ahead = ahead; }
}
function updateCop(dt) {
  const me = G.me;
  if (!G.cop) { if (me.s > T.len * .33 && !me.done) { G.cop = addRider({ name: 'Hawaldar', cop: true, spec: { ...BIKES[2], plate: 11, color: 0xf4f4f4, trim: 0x1f3b99, tough: 1.3 }, look: { shirt: 0xb99a5b, pants: 0x7a6238, skin: 0x9a6442, helmet: 0xffffff, brand: 29 }, s: me.s - 95, x: -2, v: me.v, vmax: 45, base: 45, line: -2 }); say('Police! Don\'t slow down'); shout(G.cop, 'cop', true); } return; }
  const c = G.cop, d = Math.abs(c.s - me.s);
  if (c.gone) return; if (me.done || G.time > (G.copEnd ||= G.time + 48)) { if (c.s < me.s - 60 || me.done || G.time > G.copEnd + 12) { c.gone = true; dropRider(c); G.riders.splice(G.riders.indexOf(c), 1); if (!me.done) say('You lost the cop'); return; } c.s -= dt * 9; return; }
  if (d < 14 && c.state === 'ride') shout(c, 'cop'); const caught = c.state === 'ride' && d < 6 && (me.state === 'crash' ? me.t > .35 : me.v < 9 && me.inv <= 0); G.bust = caught ? (G.bust || 0) + dt : 0;
  if (G.bust > .15 && !G.warned) { G.warned = true; say(isTouch ? 'Get moving! Tap Get up! fast' : 'Get moving! Mash Space to get up'); } if (!caught) G.warned = false;
  if (G.bust > 1.1) { me.done = -1; endRace('busted'); }
}
function finish(r) {
  r.done = G.time; r.place = ++G.placed; if (!r.me) return;
  Sound.play(r.place <= 3 ? 'win' : 'lose'); for (const x of [-6, 0, 6]) fx.emit(T.len + 12, x, 5, 40, [0xffc21a, 0xe2231a, 0x0c7c74, 0xffffff, 0xf26b1d], 6, .22, 2.4, 14, 5, 5);
  say(`${r.place === 1 ? 'First place!' : `Finished ${ord(r.place)}.`} ${pickOne(LINES[r.place <= 3 ? 'win' : 'lose'])}`); setTimeout(((t) => () => { if (t === G.token) endRace('finish'); })(G.token), 2600);
}
const ord = n => n + (['th', 'st', 'nd', 'rd'][n % 100 > 3 && n % 100 < 21 ? 0 : n % 10] || 'th'), clockText = t => `${t / 60 | 0}:${String(t % 60 | 0).padStart(2, '0')}`, rupee = n => '₹' + n.toLocaleString('en-IN');

/* ---- drawing riders ---- */
function drawRider(r, dt) {
  const q = T.at(r.s, r.x), sl = Math.atan(q.g), b = r.bike, y = q.y + r.y, yaw = q.h;
  if (r.state === 'ride') {
    const turn = -Math.atan2(r.vx - q.k * r.v * r.v * DRIFT, Math.max(r.v, 8)) * .75; r.lean = damp(r.lean, clamp(r.steer * .5 * clamp(r.v / 15, 0, 1) - q.k * r.v * 1.25, -.78, .78), 10, dt); r.wheel += r.v / .33 * dt;
    r.pitch = damp(r.pitch || 0, r.air ? -r.vy * .045 : r.onRamp ? -.2 : r.boosting ? -.09 : 0, 9, dt);
    const buzz = Math.abs(r.x) > 8 && r.v > 5 ? Math.sin(G.clock * 60) * .03 : 0, wob = r.stun > 0 ? Math.sin(G.clock * 38) * .16 : 0;
    for (const o of [b.root, r.body.root]) { o.position.set(q.x, y + buzz, q.z); o.rotation.set(-sl + r.pitch, yaw + turn, r.lean + wob, 'YXZ'); }
    b.steer.rotation.y = -r.steer * .22; const w = r.wheel; b.front.rotation.x = b.rear.rotation.x = w % TAU;
    poseRider(r.body, { lean: r.lean, tuck: r.boosting ? 1 : 0, kind: r.atk && r.atk.kind, hit: r.atk ? r.atk.t / r.atk.dur : 0, side: r.atk ? r.atk.side : 1 });
    b.root.visible = r.body.root.visible = r.inv <= 0 || (G.clock * 12 | 0) % 2 === 0;
  } else {
    const f = r.fall, l = r.slide; b.root.visible = r.body.root.visible = true;
    b.root.position.set(q.x, y + .22, q.z); b.root.rotation.set(-sl, yaw + l.yaw, clamp(r.t * 6, 0, 1.4), 'YXZ');
    const p = T.at(f.s, f.x); r.body.root.position.set(p.x, p.y + f.y + .25 - Math.cos(f.spin) * .9, p.z); if (f.y === 0) r.body.root.position.y = p.y - .75 * Math.cos(f.spin) + .2; r.body.root.rotation.set(f.spin, p.h, 0, 'YXZ'); poseRider(r.body, { flail: f.vs > 1.5 ? r.t + .1 : .1 });
  }
  r.body.bat.visible = r.bat > 0; r.body.parcel.visible = r.parcel;
  if (r.lights) r.lights.forEach((m, i) => { m.visible = (G.clock * 7 | 0) % 2 === i; });
}

/* ---- camera ---- */
const cam = { x: 0, s: 0, look: new THREE.Vector3(), fov: 62, y: 0 };
/* Menu: circle the bike and keep it in the middle of the free space. Dragging spins it by hand. */
const SPIN = { a: 5.4, drag: null, push: 0 };
function menuCamera(me) {
  const b = $('spot').getBoundingClientRect(), W = innerWidth, H = innerHeight, q = T.at(me.s, me.x), fov = W > H ? 44 : 58;
  const d = clamp(Math.max(2 * H / Math.max(b.height, 60), 2.75 * H / Math.max(b.width, 60)) / (2 * Math.tan(fov * Math.PI / 360)), 3.1, 7), y = q.y + .92;
  camera.position.set(q.x + Math.sin(SPIN.a) * d, y + .28 + Math.sin(G.clock * .3) * .14, q.z + Math.cos(SPIN.a) * d); camera.lookAt(q.x, y, q.z);
  camera.fov = fov; camera.setViewOffset(W, H, W / 2 - (b.left + b.width / 2), H / 2 - (b.top + b.height / 2), W, H);
}
function spinMenu(dt) { if (SPIN.drag !== null) return; SPIN.push *= Math.exp(-dt * 2.5); SPIN.a += (matchMedia('(prefers-reduced-motion:reduce)').matches ? 0 : .3) * dt + SPIN.push * dt; }
function bindSpin() {
  const z = $('spot'); let x = 0, t = 0;
  z.addEventListener('pointerdown', e => { SPIN.drag = e.pointerId; SPIN.push = 0; x = e.clientX; t = e.timeStamp; z.setPointerCapture(e.pointerId); });
  z.addEventListener('pointermove', e => { if (e.pointerId !== SPIN.drag) return; const da = (x - e.clientX) * .011; SPIN.a += da; SPIN.push = clamp(da / Math.max(.008, (e.timeStamp - t) / 1000), -7, 7); x = e.clientX; t = e.timeStamp; if (Math.abs(da) > .02) z.classList.add('used'); });
  for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) z.addEventListener(n, e => { if (e.pointerId === SPIN.drag) SPIN.drag = null; });
}
/* Hand-painted film hoardings beside the road, only while the menu is open */
function hoardings() {
  if (!G.boards) { const img = new Image(), tex = new THREE.Texture(img); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8; img.onload = () => { tex.needsUpdate = true; }; img.src = HOARDING;
    const face = new THREE.MeshBasicMaterial({ map: tex, toneMapped: false }), wood = new THREE.MeshLambertMaterial({ color: 0x4a2a1c }), bulb = new THREE.MeshBasicMaterial({ color: 0xffe9a0 }), box = new THREE.BoxGeometry(1, 1, 1), plane = new THREE.PlaneGeometry(8.8, 5.5), ball = new THREE.SphereGeometry(.13, 6, 5);
    G.boardFace = face; G.boards = [[36, -11.5], [11, -11.5], [36, 11.5], [11, 11.5]].map(([s, x]) => { const g = new THREE.Group(), add = (geo, m, px, py, pz, sx = 1, sy = 1, sz = 1) => { const o = new THREE.Mesh(geo, m); o.position.set(px, py, pz); o.scale.set(sx, sy, sz); g.add(o); };
      add(box, wood, 0, 4.2, -.2, 9.2, 5.9, .25); add(plane, face, 0, 4.2, 0); for (const k of [-3.4, 3.4]) add(box, wood, k, .7, -.3, .3, 1.6, .3); for (let i = 0; i <= 12; i++) for (const y of [1.3, 7.1]) add(ball, bulb, -4.5 + i * .75, y, .05); g.scale.setScalar(.82); g.userData = { s, x }; scene.add(g); return g; }); }
  for (const b of G.boards) { const { s, x } = b.userData, q = T.at(s, x); b.position.set(q.x, q.y, q.z); const m = T.at(G.me.s, G.me.x); b.rotation.set(0, Math.atan2(m.x - b.position.x, m.z - b.position.z), 0); b.visible = true; }
  G.boardFace.color.setScalar(world.route.night ? .92 : 1);
}
function updateCamera(dt) {
  const me = G.me;
  if (G.mode === 'menu' || G.mode === 'load') { menuCamera(me); return; }
  if (camera.view && camera.view.enabled) camera.clearViewOffset();
  const cr = me.state === 'crash', fx0 = cr ? me.fall.x : me.x, fs = cr ? me.fall.s : me.s, far = G.camFar ? 8.2 : 5.6;
  cam.x = damp(cam.x, fx0 * .86, 7, dt); cam.s = Math.abs(cam.s - fs) > 30 ? fs : damp(cam.s, fs, cr ? 5 : 40, dt); cam.y = damp(cam.y, me.y * (world.route.free ? .92 : .6), world.route.free ? 11 : 6, dt); // free-ride jumps go high, so the camera goes up too
  const back = far + Math.min(cam.y * .22, 2.4) * (world.route.free ? 1 : 0) + (me.boosting ? .3 : 0) - smooth(25, 75, me.v) * 1.5, p = T.at(cam.s - back, cam.x), py = p.y; const rush = smooth(25, 75, me.v), h = (G.camFar ? 3.2 : 2.4) - rush * .65 + cam.y;
  camera.position.set(p.x, py + h, p.z); camera.position.y = Math.max(camera.position.y, T.at(cam.s).y - .6 + h); const l = T.at(cam.s + 9, cam.x * .9 + (me.vx || 0) * .06); cam.look.set(l.x, l.y + 1.15 + cam.y * .8, l.z);
  if (G.shake > 0) { const k = G.shake * G.shake * .32; camera.position.x += rand(-k, k); camera.position.y += rand(-k, k); G.shake = Math.max(0, G.shake - dt * 1.9); }
  if (rush > .3 && !cr && !isTouch) { camera.position.x += rand(-1, 1) * rush * .012; camera.position.y += rand(-1, 1) * rush * .014; } // on a small screen this tremble only looks blurry
  camera.lookAt(cam.look); camera.rotateZ(-me.lean * .2); const fov = (innerWidth < innerHeight ? 74 : 58) + me.v * .42 + (me.boosting ? 12 : 0); cam.fov = damp(cam.fov, fov, 5, dt); camera.fov = cam.fov; camera.updateProjectionMatrix();
}

/* ---- HUD ---- */
let msgT = 0; const last = {}; const put = (id, v) => { if (last[id] !== v) { last[id] = v; $(id).textContent = v; } };
function say(t) { $('msg').textContent = t; $('msg').style.opacity = 1; msgT = 2.2; }
function popXY(s, x, y, t, small) { const q = T.at(s, x); V1.set(q.x, q.y + y, q.z).project(camera); if (V1.z > 1 || Math.abs(V1.x) > 1.1 || $('pops').childElementCount > 7) return; const e = document.createElement('b'); e.textContent = t; if (small) e.className = small === 't' ? 't' : 's'; e.style.left = clamp((V1.x + 1) * 50, 12, 88) + '%'; e.style.top = clamp((1 - V1.y) * 50, 14, 80) + '%'; e.onanimationend = () => e.remove(); $('pops').append(e); }
const popAt = (r, t, small) => popXY(r.s, r.x, 2.1 + r.y, t, small);
const order = () => G.riders.filter(r => !r.cop).sort((a, b) => (a.place || 99) - (b.place || 99) || b.s - a.s);
function goalLine() { // rotates through the nearest medals
  const R = G.ride; if (G.clock > (R.lineAt || 0)) { R.lineAt = G.clock + .5; const n = nextGoals(); R.line = n.length ? `Next medal: ${n[(G.time / 5 | 0) % n.length].text}` : 'Every medal won!'; } return R.line;
}
function updateHud(dt) {
  const me = G.me, list = order(), rk = list.indexOf(me) + 1;
  const free = world.route.free; put('rank', free ? ((G.ride.laps * T.len + Math.max(0, me.s)) / 1000).toFixed(1) : String(rk)); put('rankOf', free ? 'km' : `of ${list.length}`); put('fare', free ? 'Coins' : 'Fare'); put('speed', String(Math.round(me.v * 3.1))); put('time', clockText(G.time)); put('cash', rupee(G.bonus.ko + G.bonus.near + G.bonus.coins));
  $('hp').style.transform = `scaleX(${clamp(me.hp / 100, 0, 1)})`; $('nitro').style.transform = `scaleX(${me.nitro / 100})`;
  if (isTouch) {
    const down = me.state === 'crash', n = $('tNitro'); put('tPunch', down ? 'Get up!' : me.bat ? `Bat ×${me.bat}` : 'Punch'); $('tPunch').classList.toggle('pulse', down);
    put('tThrow', me.item ? `${me.item === 'bomb' ? 'Bomb' : 'Chappal'} ×${me.count}` : 'Throw'); $('tThrow').classList.toggle('off', !me.item);
    n.style.setProperty('--n', me.nitro | 0); n.classList.toggle('lit', !!me.boosting); n.classList.toggle('off', me.nitro <= 12 && !me.boosting);
  }
  const h = G.riders.find(r => r.parcel), away = r => { const d = Math.round(r.s - me.s); return `${Math.abs(d)} m ${d >= 0 ? 'ahead' : 'behind'}`; };
  put('parcelLine', free ? goalLine() : h === me ? 'You have the parcel' : h ? (h.done ? `${h.name} delivered the parcel` : `${h.name} has the parcel, ${away(h)}`) : G.loose ? `Parcel on the road, ${away(G.loose)}` : '');
  const it = [me.bat ? `Bat ×${me.bat}` : '', me.item ? `${me.item === 'bomb' ? 'Sutli bomb' : 'Chappal'} ×${me.count}${isTouch ? '' : ' · E'}` : ''].filter(Boolean).join('   '); $('item').hidden = !it; put('item', it);
  const D = $('dots').children; let i = 0; for (const r of G.riders) { const e = D[i++]; if (!e) break; e.hidden = false; e.className = (r.me ? 'me ' : '') + (r.parcel ? 'p' : ''); e.style.left = clamp(r.s / T.len, 0, 1) * 100 + '%'; e.style.background = r.cop ? '#2a5cff' : '#' + r.spec.color.toString(16).padStart(6, '0'); } for (; i < D.length; i++) D[i].hidden = true;
  const tags = $('tags').children; i = 0; const used = []; if (G.mode === 'race') for (const r of G.riders.slice().sort((a, b) => a.s - b.s)) { if (r.me || r.state !== 'ride' || i >= tags.length) continue; const d = r.s - me.s; if (d < -3 || d > 45) continue; const q = T.at(r.s, r.x); V1.set(q.x, q.y + r.y + 2.05, q.z).project(camera); if (V1.z > 1 || Math.abs(V1.x) > 1) continue; const px = (V1.x + 1) * innerWidth / 2; if (used.some(u => Math.abs(u - px) < 64)) continue; used.push(px); const e = tags[i++]; e.hidden = false; e.className = r.parcel ? 'p' : ''; e.firstChild.nodeValue = r.name; e.lastChild.firstChild.style.transform = `scaleX(${clamp(r.hp / 100, 0, 1)})`; e.style.transform = `translate(-50%,-100%) translate(${(V1.x + 1) * innerWidth / 2}px,${(1 - V1.y) * innerHeight / 2}px)`; } for (; i < tags.length; i++) tags[i].hidden = true;
  if (msgT > 0 && (msgT -= dt) <= 0) $('msg').style.opacity = 0;
  $('hurt').style.opacity = Math.max(0, $('hurt').style.opacity - dt * 2, me.hp < 30 ? .3 : 0); $('rush').style.opacity = (me.boosting ? .8 : clamp((me.v - 40) / 40, 0, .6)) * (isTouch ? .5 : 1); $('rush').style.transform = `scale(1.3) rotate(${(G.clock * 14 | 0) * 37}deg)`;
}

/* ---- race set-up and screens ---- */
function clearRace() { G.token++; G.riders.forEach(dropRider); G.riders = []; for (const p of G.picks) { scene.remove(p.m); p.m.traverse(o => o.geometry && o.geometry.dispose()); } G.picks = []; G.shots.forEach(p => scene.remove(p.m)); G.shots = []; G.cop = null; G.copEnd = 0; G.bust = 0; G.loose = null; G.parcelMesh.visible = false; G.cars.forEach(c => { c.live = false; c.m.visible = false; c.s = -999; }); $('pops').textContent = ''; for (const e of $('tags').children) e.hidden = true; }
function addMe(bike) { const spec = BIKES[bike]; return G.me = addRider({ name: 'You', me: true, spec, look: { shirt: 0xe2231a, pants: 0x27324a, skin: 0xa9714b, helmet: 0xffc21a, brand: 24 }, s: 0, x: -2, vmax: spec.vmax, base: spec.vmax, nitro: 30, line: -2 }); }
const isFree = () => save.mode === 'free';
function setMode(m) { if (m === (save.mode || 'race')) return; save.mode = m; loadRoute(save.route); }
function toMenu() { clearRace(); Sound.playing = false; G.mode = 'menu'; addMe(G.viewBike); G.me.s = 24; G.me.x = -3; for (const id of ['hud', 'touch', 'pause', 'result']) $(id).hidden = true; $('menu').hidden = false; hoardings(); drawMenu(); }
function drawMenu() {
  const i = G.viewBike, b = BIKES[i], own = save.bikes.includes(i), night = isNight(save.route); $('bikeName').textContent = b.name; $('bikeKind').textContent = b.kind; $('plate').innerHTML = `<i>${plateCode(world.route.name)}</i>${PLATES[i]}`; $('wallet').textContent = rupee(save.cash); $('muteBtn').textContent = save.muted ? 'Sound off' : 'Sound on';
  $('stats').innerHTML = ['Top speed', 'Pickup', 'Handling', 'Toughness'].map((n, k) => { const s = Math.round(b.bars[k] * 5); return `<div>${n} <em role="img" aria-label="${s} out of 5">${'★'.repeat(s)}${'☆'.repeat(5 - s)}</em></div>`; }).join('');
  if (!$('routes').childElementCount) { $('routes').innerHTML = [...ROUTES.map(r => r.name), 'Kahin bhi!'].map((n, k) => `<button class="c${k}" data-r="${ROUTES[k] ? k : '?'}"><i></i><span>${n}</span></button>`).join(''); $('bikes').innerHTML = BIKES.map((q, k) => `<button data-b="${k}" class="b${k}"><img src="art/side${k}.webp" alt="" draggable="false"><span></span></button>`).join(''); }
  [...$('routes').children].forEach((e, k) => { const best = ROUTES[k] && save.best[ROUTES[k].id]; e.setAttribute('aria-pressed', k === save.route); e.firstChild.textContent = best ? ord(best) : ''; e.firstChild.title = best ? 'Your best finish' : ''; });
  [...$('bikes').children].forEach((e, k) => { const t = save.bikes.includes(k) ? 'Yours' : rupee(BIKES[k].price); e.setAttribute('aria-pressed', k === i); e.lastChild.textContent = t; e.setAttribute('aria-label', `${BIKES[k].name}, ${t}`); });
  $('timeBtn').setAttribute('aria-checked', night); document.body.classList.toggle('night', night);
  const free = isFree(); $('raceBtn').setAttribute('aria-pressed', !free); $('freeBtn').setAttribute('aria-pressed', free); document.body.classList.toggle('free', free);
  $('restart').textContent = free ? 'Restart ride' : 'Restart race'; $('quit').textContent = free ? 'End ride' : 'Back to garage'; $('again').textContent = 'Race again';
  $('medalBtn').textContent = `Medals ${medals()}/${GOALS.length * 3}`;
  if (free) { $('start').textContent = own ? 'Start ride' : 'Test ride'; $('start').style.opacity = 1; return; }
  $('start').textContent = own ? 'Start race' : save.cash >= b.price ? `Buy for ${rupee(b.price)}` : `Need ${rupee(b.price)}`; $('start').style.opacity = own || save.cash >= b.price ? 1 : .6;
}
function swapBike(d) { showBike((G.viewBike + d + BIKES.length) % BIKES.length); }
function showBike(i) { G.viewBike = i; if (save.bikes.includes(G.viewBike)) { save.bike = G.viewBike; store(); } toMenu(); }
/* Each city opens at its own signature time until the player picks one; after that the choice applies everywhere. */
const isNight = i => save.night ?? ROUTES[i].night;
function setTime(night) { if (night === isNight(save.route)) return; save.night = night; loadRoute(save.route); }
async function loadRoute(i) {
  const tk = G.build = (G.build || 0) + 1, city = atTime(ROUTES[i], isNight(i)), R = isFree() ? freeRoute(city) : city; G.mode = 'load'; $('load').hidden = false; $('loadMsg').textContent = R.tip; $('loadBar').style.transform = 'scaleX(0)'; await new Promise(r => setTimeout(r, 30));
  if (!await world.build(R, p => { $('loadBar').style.transform = `scaleX(${p})`; }, () => tk === G.build)) return;
  T = world.track; setTraffic(R.flow); Sound.city = R; sun.color.set(R.sun); sun.intensity = R.sunI; hemi.color.set(R.hemi[0]); hemi.groundColor.set(R.hemi[1]); hemi.intensity = R.hemi[2]; headlamp.intensity = R.night ? 260 : 0; renderer.toneMappingExposure = R.night ? 1.25 : 1;
  save.route = i; store(); toMenu(); world.update(camera.position, 24, 0); updateCamera(1); renderer.compile(scene, camera); $('load').hidden = true;
}
function startRace() {
  headlamp.intensity = world.route.night ? 260 : 0;  for (const b of G.boards || []) b.visible = false;
  clearRace(); G.time = 0; G.placed = 0; G.bonus = { ko: 0, near: 0, coins: 0 }; G.slow = 0; G.shake = 0; $('menu').hidden = $('result').hidden = $('pause').hidden = true; $('hud').hidden = false; $('place').classList.remove('on'); for (const m of world.marks) m.seen = false; G.nextShout = 0; $('touch').hidden = !isTouch;
  const free = world.route.free, me = addMe(free ? G.viewBike : save.bike); me.s = -9; me.x = -3; save.rides ||= {}; G.ride = { laps: 0, top: 0, jump: 0, jumps: 0, air: 0, clean: 0, from: 0, prize: 0, toasts: [], old: { ...save.rides } }; $('medal').classList.remove('on');
  if (free) { me.s = 20; me.x = 0; me.v = 25; me.nitro = 60; layCoins(); G.parcelMesh.visible = false; } else {
  RIVALS.forEach(([, brand, shirt, helmet, k], i) => { const col = [0xffc21a, 0x8e2bb8, 0x3a3a42, 0x0c8a5b, 0xf26b1d, 0xf4f4f4, 0x1467d8][i], base = me.spec.vmax * k + 1.2; addRider({ name: world.route.names[i], pitch: [.75, 1.5, .6, 1.4, 1.15, .9, 1][i], spec: { ...BIKES[i % 4], plate: 4 + i, color: col, trim: helmet, vmax: base, acc: 1 + i * .02, grip: 1.1, tough: .85 }, look: { shirt, pants: pickOne([0x27324a, 0x4a3a2c, 0x33353b]), skin: [0xa9714b, 0x8d5a3a, 0xbf8a62][i % 3], helmet, brand }, s: -3 - (i >> 2) * 6, x: [-6.6, -4.4, -1.2, 1, 3, -6.6, -.6][i], vmax: base, base, line: rand(-6, 1), bat: i === 2 || i === 5 ? 4 : 0 }); });
  layPickups(); G.loose = { s: 520, x: pickOne([-5, -2, 2]) }; G.parcelMesh.visible = true; }
  G.cars.forEach((c, i) => { if (i < world.route.traffic) placeCar(c, rand(170, 800)); }); cam.s = me.s; cam.x = me.x; G.mode = 'count'; Sound.playing = true; $('msg').style.opacity = 0;
  const tk = G.token; (free ? ['GO!'] : ['3', '2', '1', 'GO!']).forEach((n, i) => setTimeout(() => { if (tk !== G.token) return; $('count').textContent = n; Sound.play(n === 'GO!' ? 'go' : 'count'); if (n === 'GO!') { G.mode = 'race'; if (free) say('No rivals, no cop. Hit the ramps!'); if (isTouch && !save.hinted) { save.hinted = true; store(); say('The bike accelerates by itself'); document.body.classList.add('hint'); setTimeout(() => document.body.classList.remove('hint'), 6000); } setTimeout(() => { if (tk === G.token) $('count').textContent = ''; }, 800); } }, 500 + i * 750));
}
function pause(on) { if (on && G.mode === 'race') { Sound.playing = false; G.mode = 'pause'; $('pause').hidden = false; for (const k in keys) keys[k] = false; } else if (!on && G.mode === 'pause') { G.mode = 'race'; Sound.playing = true; $('pause').hidden = true; } }
function endRace(why) {
  const me = G.me, busted = why === 'busted', hold = me.parcel; G.mode = 'over'; Sound.playing = false; $('hud').hidden = $('touch').hidden = true; for (const k in keys) keys[k] = false;
  const list = busted ? order().filter(r => r !== me).concat(me) : order(), rk = list.indexOf(me) + 1, b = G.bonus, rows = [];
  if (busted) { Sound.play('lose'); rows.push(['Knockouts', b.ko], ['Near misses', b.near], ['Coins', b.coins]); const fine = Math.min(300, b.ko + b.near + b.coins); if (fine) rows.push(['Challan', -fine]); } else { rows.push([`${ord(rk)} place`, PRIZES[rk - 1]]); if (hold) rows.push(['Parcel delivered', 500]); rows.push(['Knockouts', b.ko], ['Near misses', b.near], ['Coins', b.coins]); const id = world.route.id; save.best[id] = Math.min(save.best[id] || 99, rk); }
  const sum = rows.reduce((a, r) => a + r[1], 0); save.cash += sum; store();
  $('resTitle').textContent = busted ? 'Busted! The cop got you' : rk === 1 ? (hold ? 'First, with the parcel!' : 'You won the race!') : rk <= 3 ? `Podium! You came ${ord(rk)}` : `You came ${ord(rk)}`;
  const lt = me.done > 0 ? me.done : G.time; $('board').innerHTML = list.map((r, i) => `<li class="${r.me ? 'me' : ''}"><span>${i + 1}</span><span>${r.name}${r.parcel ? ' (parcel)' : ''}</span><span>${r.me && busted ? 'Busted' : clockText(r.done > 0 ? r.done : Math.max(lt, G.time) + Math.max(0, T.len - r.s) / 52)}</span></li>`).join('');
  $('bill').innerHTML = rows.map(r => `<div><span>${r[0]}</span><span>${r[1] < 0 ? '−' + rupee(-r[1]) : rupee(r[1])}</span></div>`).join('') + `<div class="sum"><span>Earned</span><span>${rupee(sum)}</span></div><div><span>Wallet</span><span>${rupee(save.cash)}</span></div>`; $('result').hidden = false;
}

/* ---- main loop ---- */
let lastT = 0, ft = 16, ratio = 1;
/* Picture quality, sharpest first. A device that keeps up climbs to the top; one that can't steps down, but never far enough to look blurry. */
const Q = { level: 0, best: 0, good: 9, slow: 0, fast: 0, pace: 0, probe: null }, SHARP = [1, .8, .65, .5];
const ratioAt = i => { const d = devicePixelRatio || 1; return Math.max(Math.min(d, isTouch ? 2.5 : 2) * SHARP[i], Math.min(d, isTouch ? 1.25 : .75)); };
function setQuality(i) {
  Q.level = i; Q.slow = Q.fast = 0; ratio = ratioAt(i); const n = i > 1 ? 1024 : 2048, sh = sun.shadow;
  if (sh.mapSize.x !== n) { sh.mapSize.set(n, n); if (sh.map) { sh.map.dispose(); sh.map = null; } } resize();
}
function tune(raw) {
  if (raw > 200) return; const p = Q.probe; ft = lerp(ft, raw, .06);
  if (p) { // a short try at the lowest setting: if that is no faster, the phone itself limits the frame rate (battery saver), so go back to a sharp picture
    p.t += raw; if (p.t > 400) { p.sum += raw; p.n++; } if (p.t < 1300) return; const now = p.sum / p.n; Q.probe = null; ft = now;
    if (now > p.was * .85) { Q.pace = now; setQuality(p.from); } else { Q.best = p.from + 1; Q.good = 3; } return;
  }
  Q.slow = ft > Math.max(21, Q.pace * 1.25) ? Q.slow + raw : 0; Q.fast = ft < 17.5 ? Q.fast + raw : 0; if (Q.fast > 1000) Q.good = Math.min(Q.good, Q.level);
  if (Q.slow > 1200 && Q.level < 3) { if (Q.good < 9 && Q.good > Q.level) { Q.best = Q.level + 1; setQuality(Q.best); ft = 16; } else { Q.probe = { from: Q.level, was: ft, t: 0, sum: 0, n: 0 }; setQuality(3); } }
  else if (Q.fast > 3000 && Q.level > Q.best) setQuality(Q.level - 1);
}
function resize() { const c = $('view'), w = c.clientWidth || innerWidth, h = c.clientHeight || innerHeight; renderer.setPixelRatio(ratio); renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); }
function simulate(dt) { if (G.slow > 0) { G.slow -= dt; dt *= .25; } const n = Math.ceil(dt / .0168); for (let i = 0; i < n; i++) step(dt / n); }
function draw(dt) {
  const me = G.me; for (const r of G.riders) drawRider(r, dt); updateCamera(dt); world.update(camera.position, me.s, G.clock);
  const q = T.at(me.s + 14, 0), d = world.route.sunDir; sun.target.position.set(q.x, q.y, q.z); sun.position.set(q.x + d[0] * 70, q.y + d[1] * 70, q.z + d[2] * 70); sun.target.updateMatrixWorld();
  if (G.mode === 'menu' || G.mode === 'load') { headlamp.intensity = world.route.night ? 34 : 20; headlamp.position.copy(camera.position); headlamp.position.y += 1.6; headlamp.target.position.copy(me.bike.root.position); headlamp.target.position.y += .7; headlamp.target.updateMatrixWorld(); } // the headlamp doubles as a spotlight on the bike
  else if (world.route.night) { const a = T.at(me.s + .5, me.x); headlamp.position.set(a.x, a.y + me.y + 1.5, a.z); const b = T.at(me.s + 22, me.x + me.steer * 2); headlamp.target.position.set(b.x, b.y, b.z); headlamp.target.updateMatrixWorld(); }
  renderer.render(scene, camera);
}
function frame(now) {
  requestAnimationFrame(frame); const raw = now - lastT; lastT = now; if (!T || G.mode === 'load') return; const dt = clamp(raw / 1000, .001, .05);
  if (G.mode === 'pause') { Sound.engine(false, 0, 1, false, 0); return; }
  if (G.mode === 'over' || G.mode === 'menu') { G.clock += dt; if (G.mode === 'over') fx.update(dt); else spinMenu(dt); } else simulate(dt);
  tune(raw); draw(dt); if (G.mode === 'race' || G.mode === 'count') updateHud(dt); // tune first: resizing clears the picture, so it must be redrawn in the same frame

  const racing = G.mode === 'race' && !G.me.done; let siren = 0; if (G.cop && !G.cop.gone) siren = clamp(1 - Math.abs(G.cop.s - G.me.s) / 80, 0, 1); Sound.engine(G.mode === 'race' || G.mode === 'count', G.me.v, G.me.vmax, G.me.boosting, racing ? siren : 0);
}

const BIND = { KeyW: 'gas', ArrowUp: 'gas', KeyS: 'brake', ArrowDown: 'brake', KeyA: 'left', ArrowLeft: 'left', KeyD: 'right', ArrowRight: 'right', ShiftLeft: 'nitro', ShiftRight: 'nitro' }, TAP = { Space: 'punch', KeyJ: 'punch', KeyK: 'kick', KeyE: 'throw', KeyL: 'throw' };
function toggleMute() { save.muted = !save.muted; Sound.mute(save.muted); store(); drawMenu(); }
/* Hides the address bar where the phone allows it (iPhones do not) */
function goFullscreen() { const d = document.documentElement; if (isTouch && d.requestFullscreen && !document.fullscreenElement) d.requestFullscreen({ navigationUI: 'hide' }).catch(() => {}); }
function bindTouch() {
  const zone = $('steer'), pad = $('pad'); let finger = null;
  const aim = e => { const b = pad.getBoundingClientRect(), v = clamp((e.clientX - b.left - b.width / 2) / (b.width * .2), -1, 1); keys.axis = Math.abs(v) < .15 ? 0 : v; pad.dataset.d = Math.sign(keys.axis); };
  zone.addEventListener('pointerdown', e => { finger = e.pointerId; zone.setPointerCapture(finger); aim(e); });
  zone.addEventListener('pointermove', e => { if (e.pointerId === finger) aim(e); });
  for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) zone.addEventListener(t, e => { if (e.pointerId === finger) { finger = null; keys.axis = 0; pad.dataset.d = 0; } });
  for (const b of $('touch').querySelectorAll('button')) {
    const k = b.dataset.k, up = () => { b.classList.remove('on'); if (k === 'brake') keys.brake = false; };
    b.addEventListener('pointerdown', () => {
      const me = G.me; b.classList.add('on');
      if (k === 'brake') keys.brake = true; else if (k === 'nitro') { if (me.boosting) me.burn = false; else press.nitro = .35; } else press[me.state === 'crash' ? 'punch' : k] = .35;
    });
    for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(t, up);
  }
  $('touch').addEventListener('touchstart', e => e.preventDefault(), { passive: false }); // no page swipes, zoom or text selection mid-race
}
function bindUi() {
  document.body.classList.toggle('touch', isTouch);
  addEventListener('keydown', e => {
    if (e.ctrlKey || e.metaKey || e.altKey) return; const racing = G.mode === 'race' || G.mode === 'count';
    if (racing && (BIND[e.code] || TAP[e.code])) { e.preventDefault(); if (BIND[e.code]) keys[BIND[e.code]] = true; else if (!e.repeat) press[TAP[e.code]] = .35; return; }
    if (e.repeat) return; if (e.code === 'KeyM') toggleMute(); if (e.code === 'KeyV') G.camFar = !G.camFar; if (e.code === 'KeyP' || e.code === 'Escape') { if (!$('how').hidden || !$('medals').hidden) $('how').hidden = $('medals').hidden = true; else pause(G.mode === 'race'); }
    if (G.mode === 'menu' && $('how').hidden && $('medals').hidden) { if (e.code === 'ArrowLeft') swapBike(-1); if (e.code === 'ArrowRight') swapBike(1); if (e.code === 'KeyN') setTime(!isNight(save.route)); }
  });
  addEventListener('keyup', e => { if (BIND[e.code]) keys[BIND[e.code]] = false; }); addEventListener('blur', () => { for (const k in keys) keys[k] = false; pause(true); }); document.addEventListener('visibilitychange', () => { if (document.hidden) pause(true); }); addEventListener('contextmenu', e => e.preventDefault()); addEventListener('resize', resize);
  const on = (id, f) => $(id).addEventListener('click', e => { Sound.start(); Sound.mute(save.muted); e.currentTarget.blur(); f(e); });
  on('start', () => { const i = G.viewBike, b = BIKES[i]; if (isFree() || save.bikes.includes(i)) { startRace(); goFullscreen(); } else if (save.cash >= b.price) { save.cash -= b.price; save.bikes.push(i); save.bike = i; store(); Sound.play('pick'); drawMenu(); } });
  on('resume', () => pause(false)); on('restart', startRace); on('quit', () => isFree() ? endRide() : toMenu()); on('raceBtn', () => setMode('race')); on('freeBtn', () => setMode('free')); on('again', startRace); on('garage', toMenu); on('pauseBtn', () => pause(true)); on('howBtn', () => { $('how').hidden = false; }); on('howClose', () => { $('how').hidden = true; }); on('medalBtn', () => { drawMedals(); $('medals').hidden = false; }); on('medalClose', () => { $('medals').hidden = true; }); on('muteBtn', toggleMute); on('timeBtn', () => setTime(!isNight(save.route)));
  $('bikes').addEventListener('click', e => { const b = e.target.closest('button'); if (b && +b.dataset.b !== G.viewBike) showBike(+b.dataset.b); }); bindSpin();
  $('routes').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; let r = +b.dataset.r; if (b.dataset.r === '?') do r = Math.random() * ROUTES.length | 0; while (r === save.route); if (r !== save.route) loadRoute(r); });
  bindTouch();
}
async function boot() {
  try { await Promise.race([document.fonts.load('700 40px Rowdies'), new Promise(r => setTimeout(r, 2500))]); } catch { /* fall back to a system font */ }
  try { renderer = new THREE.WebGLRenderer({ canvas: $('view'), antialias: true, powerPreference: 'high-performance' }); } catch { $('loadMsg').textContent = 'This game needs WebGL. Turn on hardware acceleration in your browser and reload.'; return; }
  initGeo(); initMaterials(); renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; renderer.toneMapping = THREE.ACESFilmicToneMapping;
  scene = new THREE.Scene(); camera = new THREE.PerspectiveCamera(60, 1, .3, 1000); hemi = new THREE.HemisphereLight(); sun = new THREE.DirectionalLight(); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -42, right: 42, top: 42, bottom: -42, near: 1, far: 170 }); sun.shadow.bias = -.0006; sun.shadow.normalBias = .04; headlamp = new THREE.SpotLight(0xfff0cc, 0, 70, .42, .6, 1.4); scene.add(hemi, sun, sun.target, headlamp, headlamp.target);
  world = new World(scene); fx = new Fx(); G.parcelMesh = makePickup('parcel'); G.parcelMesh.scale.setScalar(1.25); scene.add(G.parcelMesh); G.parcelMesh.visible = false;
  for (const k in VEHICLES) FACTORY[k] = vehicle(VEHICLES[k]);
  for (let i = 0; i < 9; i++) $('dots').append(document.createElement('i')); for (let i = 0; i < 6; i++) { const e = document.createElement('div'); e.append(' '); e.insertAdjacentHTML('beforeend', '<i class="bar"><i></i></i>'); e.hidden = true; $('tags').append(e); }
  bindUi(); setQuality(ratioAt(0) > 1 ? 1 : 0); await loadRoute(clamp(save.route, 0, ROUTES.length - 1)); requestAnimationFrame(frame);
}
boot();
