/* Builds a route: road, footpaths, buildings, street furniture, sky and rain. */
'use strict';
const CHUNK = 100;
const LOUD = [0xe2231a, 0xffc21a, 0x0c7c74, 0xf26b1d, 0xa3175e, 0x1f4fd1];

function strip(tr, s0, s1, bands, uvLen) { // bands: [x, y, color] from left to right
  const p = [], c = [], u = [], idx = [], N = Math.round((s1 - s0) / 4), w = bands.length, col = new THREE.Color();
  for (let i = 0; i <= N; i++) { const s = s0 + (s1 - s0) * i / N; bands.forEach((b, j) => { const q = tr.at(s, b[0]); p.push(q.x, q.y + b[1], q.z); col.set(b[2]); c.push(col.r, col.g, col.b); u.push(j / (w - 1), s / uvLen); }); }
  for (let i = 0; i < N; i++) for (let j = 0; j < w - 1; j++) { const a = i * w + j, b = a + w; idx.push(a, a + 1, b, a + 1, b + 1, b); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.setIndex(idx); g.computeVertexNormals(); g.computeBoundingSphere(); return g;
}

class World {
  constructor(scene) { this.scene = scene; this.group = null; }
  dispose() {
    if (!this.group) return;
    this.scene.remove(this.group);
    this.group.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.userData.own) { if (o.material.map) o.material.map.dispose(); o.material.dispose(); } });
    this.group = null;
  }
  async build(route, progress, alive) {
    this.dispose();
    const R = this.route = route, tr = this.track = new Track(route), g = this.group = new THREE.Group(), rnd = this.rnd = makeRng(route.seed);
    this.scene.add(g); this.chunks = []; this.bumps = []; this.ramps = [];
    this.scene.fog = new THREE.Fog(R.fog, R.fogNear, R.fogFar); this.scene.background = new THREE.Color(R.fog);
    paintSigns(R); paintPlates(R); this.sky(R);
    this.marks = R.marks.map(([type, f, side, name]) => ({ type, s: Math.round(f * R.len), side, name, def: LANDMARKS[type] }));
    this.boards = R.boards.map((_, i) => ({ s: R.len * (.05 + i * .163) + 60, uv: 32 + i })).filter(o => !this.onBridge(o.s, 70) && !this.marks.some(m => m.def && m.def.over && Math.abs(m.s - o.s) < 90));
    this.pads = [];
    if (R.free) this.stunts(R, rnd); else
    for (let s = 420; s < R.len - 200; s += rnd.range(480, 760)) this.ramps.push({ s, x: rnd.pick([-6, -4, -2]), len: 5, h: 1, w: 1.35, k: .13, max: 7.5 }); // ramps only: speed breakers killed the flow
    this.roadMat = this.makeRoad(R);
    const from = -100, to = R.len + 500, total = (to - from) / CHUNK;
    let t0 = performance.now();
    for (let i = 0; i < total; i++) {
      if (R.free) this.rnd = makeRng(R.seed * 1000 + (i - 1 + R.len / CHUNK) % (R.len / CHUNK)); // blocks one lap apart come out identical
      this.chunk(from + i * CHUNK);
      if (performance.now() - t0 > 30) { progress((i + 1) / total); await new Promise(r => setTimeout(r)); if (!alive()) return false; t0 = performance.now(); }
    }
    progress(1); return true;
  }
  /* Lays out ramps and boost pads for free ride, keeping big jumps clear of anything overhead. */
  stunts(R, rnd) {
    const wrap = list => list.concat(list.filter(o => o.s < 700).map(o => ({ ...o, s: o.s + R.len })), list.filter(o => o.s > R.len - 200).map(o => ({ ...o, s: o.s - R.len })));
    this.marks = wrap(this.marks); this.boards = wrap(this.boards);
    const over = this.marks.filter(m => m.def && m.def.over).concat(this.boards), clear = (a, b) => !over.some(o => o.s > a && o.s < b) && !(R.bridge && b > R.bridge[0] - 10 && a < R.bridge[1] + 10);
    const plan = ['kick', 'big', 'kick', 'mega', 'kick', 'kick', 'big', 'mega']; let i = 0;
    for (let s = 300; s < R.len - 80;) {
      let t = plan[i++ % plan.length]; if (t === 'mega' && !clear(s - 20, s + 280)) t = 'big'; if (t === 'big' && !clear(s - 15, s + 190)) t = 'kick';
      if (!clear(s - 12, s + 14)) { s += 40; continue; }
      const x = t === 'mega' ? rnd.range(-1.2, 1.2) : t === 'big' ? rnd.pick([-2, 0, 2]) : rnd.pick([-2.8, 0, 2.8]);
      this.ramps.push({ s, x, type: t, ...RAMPS[t] }); if (t === 'mega') this.pads.push({ s: s - 75, x }); else if (rnd() < .22) this.pads.push({ s: s - 60, x });
      s += t === 'mega' ? rnd.range(340, 400) : t === 'big' ? rnd.range(240, 290) : rnd.range(150, 185);
    }
  }
  stunt(b, glow, r) {
    const M = this.track.matrix(r.s, r.x).multiply(new THREE.Matrix4().makeRotationX(-Math.atan(this.track.at(r.s).g))), L = r.len / 2, { w, h } = r, a = Math.atan(h / r.len), c = { kick: 0xf26b1d, big: 0xe2231a, mega: 0x6a2fd0 }[r.type]; b.at(M); glow.at(M);
    loft(b, [[-L, [0, .03], [w, .03], [w, 0]], [L, [0, h], [w, h], [w, 0]]], c);
    const n = Math.round(r.len / 1.6); for (let i = 0; i < n; i++) { const f = (i + .5) / n; for (const o of [-1, 1]) (i % 2 ? b : glow).box(o * w * .42, f * h + .04, (f - .5) * r.len, w * .84, .05, .42, i % 2 ? 0xffffff : 0xffd21f, -a, o * -.45); }
    for (const o of [-1, 1]) { b.box(o * w, h / 2 + .08, 0, .14, .16, r.len / Math.cos(a), 0xffffff, -a); if (r.type !== 'kick') { b.cyl(o * (w + .35), h / 2 + 1.6, L, .12, h + 3.2, .12, 0xf4f4f0); glow.box(o * (w + .35) + o * .55, h + 2.7, L, 1.1, .8, .06, o > 0 ? 0xffc21a : 0x38c8f5); } }
  }
  makeRoad(R) {
    const rnd = makeRng(5), map = canvasTex(1024, 1024, (g, w, h) => {
      g.fillStyle = R.night ? '#3b3d4d' : '#5d5c60'; g.fillRect(0, 0, w, h);
      for (let i = 0; i < 9000; i++) { const v = rnd() * 60 | 0; g.fillStyle = `rgba(${v + 60},${v + 58},${v + 62},.35)`; g.fillRect(rnd() * w, rnd() * h, 2 + rnd() * 3, 2 + rnd() * 5); }
      for (let i = 0; i < 9; i++) { g.fillStyle = `rgba(30,30,36,${.12 + rnd() * .15})`; g.fillRect(rnd() * w, rnd() * h, 60 + rnd() * 130, 70 + rnd() * 190); } // repair patches
      for (const f of [.125, .375, .625, .875]) { g.fillStyle = 'rgba(25,25,30,.13)'; g.fillRect(f * w - 44, 0, 26, h); g.fillRect(f * w + 18, 0, 26, h); }
      g.fillStyle = '#f3b71c'; g.fillRect(w / 2 - 12, 0, 8, h); g.fillRect(w / 2 + 4, 0, 8, h);
      g.fillStyle = 'rgba(245,245,240,.92)'; for (const f of [.25, .75]) for (let y = 0; y < 2; y++) g.fillRect(f * w - 5, y * h / 2, 10, h / 5);
      g.fillRect(14, 0, 9, h); g.fillRect(w - 23, 0, 9, h);
    });
    map.wrapT = THREE.RepeatWrapping;
    const m = R.night ? new THREE.MeshPhongMaterial({ map, shininess: 90, specular: 0x6a72a8 }) : new THREE.MeshLambertMaterial({ map });
    return m;
  }
  sky(R) {
    const geo = new THREE.SphereGeometry(900, 24, 14), dir = new THREE.Vector3(...R.sunDir).normalize();
    const mat = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { a: { value: new THREE.Color(R.sky[0]) }, b: { value: new THREE.Color(R.sky[1]) }, f: { value: new THREE.Color(R.fog) }, d: { value: dir }, sc: { value: new THREE.Color(R.sun) }, night: { value: R.night ? 1 : 0 } },
      vertexShader: 'varying vec3 v;void main(){v=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `uniform vec3 a,b,f,d,sc;uniform float night;varying vec3 v;
        float h2(vec2 p){return fract(sin(dot(p,vec2(12.9,78.2)))*43758.5);}
        void main(){vec3 n=normalize(v);float y=max(n.y,0.);vec3 c=mix(f,b,smoothstep(0.,.1,y));c=mix(c,a,smoothstep(.06,.62,y));
        float s=max(dot(n,d),0.);c+=sc*(pow(s,10.)*.25+smoothstep(.9975,.9985,s)*1.2)*(1.-night*.45);
        vec2 q=n.xz/(n.y+.25)*3.;float cl=smoothstep(.45,.95,.5+.25*sin(q.x*1.7+sin(q.y*2.1))+.25*sin(q.y*2.6+q.x)+.12*sin(q.x*6.+q.y*4.));
        c=mix(c,mix(vec3(1.),b,.35)*(1.-night*.75),cl*.45*smoothstep(.05,.3,y));gl_FragColor=vec4(c,1.);
        #include <colorspace_fragment>
        }` });
    const dome = new THREE.Mesh(geo, mat); dome.userData.own = true; dome.renderOrder = -10; dome.frustumCulled = false;
    this.far = new THREE.Group(); this.far.add(dome); this.group.add(this.far);
    // Hazy skyline: domes, temples and towers on a ring that travels with the camera.
    const rnd = makeRng(R.seed + 3), sil = '#' + new THREE.Color(R.fog).lerp(new THREE.Color(R.night ? 0x0c0e26 : R.sky[0]), .33).getHexString();
    const tex = canvasTex(2048, 256, g => {
      g.fillStyle = sil; let x = 0;
      while (x < 2048) {
        const w = rnd.range(30, 90), h = rnd.range(30, 120), k = rnd();
        g.fillRect(x, 256 - h, w, h);
        if (k < .2) { g.beginPath(); g.arc(x + w / 2, 256 - h, w * .42, Math.PI, 0); g.fill(); g.fillRect(x + w / 2 - 2, 256 - h - w * .42 - 18, 4, 20); }
        else if (k < .35) { g.beginPath(); g.moveTo(x, 256 - h); g.lineTo(x + w / 2, 256 - h - 80); g.lineTo(x + w, 256 - h); g.fill(); }
        if (R.night) { g.fillStyle = '#ffd98a'; for (let i = 0; i < 14; i++) if (rnd() < .5) g.fillRect(x + rnd() * w, 256 - rnd() * h, 3, 3); g.fillStyle = sil; }
        x += w + rnd.range(-6, 10);
      }
    });
    tex.wrapS = THREE.RepeatWrapping; tex.repeat.x = 2;
    const ring = new THREE.Mesh(new THREE.CylinderGeometry(700, 700, 130, 48, 1, true), new THREE.MeshBasicMaterial({ map: tex, transparent: true, side: THREE.BackSide, fog: false, depthWrite: false }));
    ring.position.y = 55; ring.userData.own = true; ring.renderOrder = -9; ring.frustumCulled = false; this.far.add(ring);
    if (R.water) {
      const sea = new THREE.Mesh(new THREE.PlaneGeometry(1800, 1800), new THREE.MeshPhongMaterial({ color: R.water, specular: R.night ? 0x5a64b0 : 0xffb070, shininess: 60 }));
      sea.rotation.x = -Math.PI / 2; sea.userData.own = true; sea.position.y = -5; this.group.add(sea); this.sea = sea;
    } else this.sea = null;
    this.rain = null;
    if (R.rain) {
      const p = []; for (let i = 0; i < 900; i++) { const x = rnd.range(-18, 18), y = rnd() * 16, z = rnd.range(-18, 18); p.push(x, y, z, x, y + .55, z); }
      const rg = new THREE.BufferGeometry(); rg.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); rg.setAttribute('id', new THREE.Float32BufferAttribute(p.filter((_, i) => i % 6 === 1).flatMap(v => [v, v]), 1));
      const rm = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { t: { value: 0 } }, vertexShader: 'attribute float id;uniform float t;void main(){vec3 p=position;p.y+=mod(id-t*24.,16.)-id-8.;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}', fragmentShader: 'void main(){gl_FragColor=vec4(.75,.82,1.,.32);}' });
      this.rain = new THREE.LineSegments(rg, rm); this.rain.userData.own = true; this.rain.frustumCulled = false; this.group.add(this.rain);
    }
  }
  onBridge(s, pad = 0) { const b = this.route.bridge; return !!b && s > b[0] - pad && s < b[1] + pad; }
  /* Streets open up on the approach to a landmark so you can see it coming. */
  inGap(s, side) { return this.marks.some(m => m.def && !m.def.over && m.side === side && s > m.s - m.def.gap && s < m.s + 45); }
  chunk(s0) {
    const tr = this.track, R = this.route, rnd = this.rnd, s1 = s0 + CHUNK, g = new THREE.Group(), b = new Builder(), lm = new Builder(), glow = new Builder(), sign = new Builder(), pool = new Builder();
    const add = (geo, mat, cast, rec) => { const m = new THREE.Mesh(geo, mat); m.castShadow = cast; m.receiveShadow = rec; g.add(m); };
    const road = strip(tr, s0, s1, [[-8, 0, 0xffffff], [8, 0, 0xffffff]], 24); add(road, this.roadMat, false, true);
    const G = R.ground, K = 0xd9d2c4, K2 = R.night ? 0x6d6880 : 0xb9ad9c, coastR = R.coast, onB = this.onBridge(s0 + 50);
    const deck = k => [[8, -.05, K], [8, .16, K], [8.2, .16, K], [8.25, .16, K2], [12.4, .16, K2], [12.45, -1.6, K2], [11, -1.7, 0x555555]].map(p => [p[0] * k, p[1], p[2]]);
    if (onB) { add(strip(tr, s0, s1, deck(1), 8), MAT.solid, false, true); add(strip(tr, s0, s1, deck(-1).reverse(), 8), MAT.solid, false, true); } else
    add(strip(tr, s0, s1, [[-95, -.6, G], [-14, .1, G], [-11.6, .16, K2], [-8.25, .16, K2], [-8.2, .16, K], [-8, .16, K], [-8, -.05, K]], 8), MAT.solid, false, true);
    if (!onB) add(strip(tr, s0, s1, coastR ? [[8, -.05, K], [8, .16, K], [8.2, .16, K], [8.25, .16, K2], [12, .16, K2], [12.05, -.8, 0xe8c48e], [24, -3.6, 0xe8c48e], [40, -6, 0xc9a06c]] : [[8, -.05, K], [8, .16, K], [8.2, .16, K], [8.25, .16, K2], [11.6, .16, K2], [14, .1, G], [95, -.6, G]], 8), MAT.solid, false, true);
    // Buildings
    for (const side of onB ? [] : coastR ? [-1] : [-1, 1]) for (let s = s0 + 1; s < s1 - 6;) {
      const w = Math.min(rnd.range(9, 17), s1 - s), kind = rnd();
      if (this.inGap(s, side) || this.inGap(s + w, side) || this.marks.some(m => m.def && m.def.over && Math.abs(m.s - s - w / 2) < w / 2 + (m.type === 'metro' ? 7 : 5))) { s += 4; continue; }
      if (kind < (R.trees || .1)) { this.tree(b, s + w / 2, side * rnd.range(15, 19), rnd.range(1.1, 1.6)); }
      else this.building(b, glow, sign, s + w / 2, side, w - .5);
      s += w;
    }
    // Footpath furniture
    for (let s = s0 + 5; s < s1; s += 25) for (const side of [-1, 1]) {
      if (((s / 25 | 0) + (side > 0 ? 1 : 0)) % 2 === 0) this.lamp(b, glow, pool, s, side);
      if (onB) continue;
      if (this.inGap(s, side)) { if (rnd() < .5) this.people(b, s + rnd.range(2, 14), side); continue; }
      if (coastR && side > 0) { if (rnd() < .75) this.palm(b, s + 8, 11.6 + rnd() * 6, rnd.range(.9, 1.3)); }
      else if (rnd() < .3) this.tree(b, s + 12, side * 12.3, rnd.range(.7, 1));
      const k = rnd(), M = tr.matrix(s + rnd.range(3, 9), side * 12, .16, side > 0 ? 0 : Math.PI);
      if (k < .4) this.people(b, s + rnd.range(2, 14), side);
      else if (k < .55) this.stall(b, sign, M);
      else if (R.id === 'bazaar' && k < .8) { b.at(tr.matrix(s + 8, side * 12.9, .16, side * rnd.range(.6, 1.4))); camel(b, rnd); }
      else if (k < .7) { b.at(M); for (let i = 0; i < 3; i++) { const c = rnd.pick(LOUD); b.box(0, .55, i * .8, 1.2, .35, .3, c).ball(.5, .8, i * .8, .3, .5, .3, c).box(-.3, .78, i * .8, .7, .12, .26, 0x222222).cyl(.6, .25, i * .8, .5, .12, .5, 0x151517, Math.PI / 2).cyl(-.6, .25, i * .8, .5, .12, .5, 0x151517, Math.PI / 2); } }
    }
    for (const x of onB ? [-11.9, 11.9] : coastR ? [11.9] : []) { for (let s = s0 + 2; s < s1; s += 4) { const g = tr.at(s).g; b.at(tr.matrix(s, x).multiply(new THREE.Matrix4().makeRotationX(-Math.atan(g)))); b.box(0, .5, 0, .35, .75, 3.7, 0xf3e9d8).box(0, .92, 0, .48, .12, 4, 0xe26a4a); } }
    // Overhead wires on the left, bunting across the road
    if (!coastR && !onB) for (let s = s0 + 10; s < s1; s += 45) {
      if (this.inGap(s + 45, -1) || this.inGap(s, -1)) continue;
      b.at(tr.matrix(s, -11.3)); b.cyl(0, 4, 0, .22, 8, .22, 0x8f8a80).box(0, 7.3, 0, 1.6, .12, .12, 0x6a5a48);
      for (const o of [-.6, .6]) { let a = null; for (let i = 0; i <= 5; i++) { const q = tr.at(s + i * 9, -11.3 + o), p = [q.x, q.y + 7.4 - Math.sin(i / 5 * Math.PI) * .8, q.z]; if (a) b.at(null).rod(a, p, .025, 0x222222); a = p; } }
    }
    if (!R.free && rnd() < .6 && s0 > 0 && !onB && !this.marks.some(m => s0 + 40 > m.s - 190 && s0 < m.s + 20)) for (let n = 0; n < 3; n++) {
      const s = s0 + 20 + n * 7; b.at(tr.matrix(s, 0)); glow.at(b.base);
      for (let i = 0; i <= 24; i++) { const x = -11.5 + i * .96, y = 6.9 - Math.sin(i / 24 * Math.PI) * 1.2; if (R.night) glow.box(x, y - .12, 0, .16, .2, .16, LOUD[(i + n) % 6]); else b.add(GEO.cone, x, y - .25, 0, .62, .55, .04, LOUD[(i + n) % 6], Math.PI); if (i < 24) b.box(x + .48, y, 0, 1, .03, .03, 0x333333); }
    }
    for (const s of this.bumps) if (s >= s0 && s < s1) { for (let i = 0; i < 16; i++) { b.at(tr.matrix(s, -7.5 + i)); b.add(GEO.cyl, 0, 0, 0, .26, 1, 1.5, i % 2 ? 0xffc21a : 0x26262a, 0, 0, Math.PI / 2); } }
    for (const r of this.ramps) if (R.free ? (r.s >= s0 && r.s < s1) || (r.s + R.len >= s0 && r.s + R.len < s1) : false) this.stunt(b, glow, r.s >= s0 ? r : { ...r, s: r.s + R.len }); else if (r.s >= s0 && r.s < s1) { b.at(tr.matrix(r.s, r.x)); b.box(0, .42, 0, 2.6, .1, 5, 0xc08a4d, -.2); for (const x of [-1.1, 0, 1.1]) b.box(x, .48, 0, .12, .1, 5, 0x8a5a2e, -.2); for (let i = 0; i < 4; i++) b.box(0, .5 + (i - 1.5) * .2, (i - 1.5) * 1.05, 2, .06, .3, i % 2 ? 0xe2231a : 0xffc21a, -.2); b.box(0, .4, 2.3, 2.4, .8, .1, 0x8a5a2e); }
    for (const p of this.pads) if (p.s >= s0 && p.s < s1) for (let i = 0; i < 4; i++) { glow.at(tr.matrix(p.s + i * 2.4 - 3.6, p.x).multiply(new THREE.Matrix4().makeRotationX(-Math.atan(tr.at(p.s).g)))); for (const o of [-1, 1]) glow.box(o * 1, .05, 0, 2.2, .03, .7, i % 2 ? 0xffffff : 0x38c8f5, 0, o * .5); } // boost pads
    if (onB) BRIDGES[R.bridge[2]](lm, glow, tr, R.bridge, s0);
    for (const m of this.marks) if (m.def && m.s >= s0 && m.s < s1) { const M = tr.matrix(m.s, m.def.over ? 0 : m.side * m.def.off, 0, m.def.over ? 0 : -m.side * .72); if (m.def.k) M.scale(new THREE.Vector3(m.def.k, m.def.k, m.def.k)); lm.at(M); glow.at(M); sign.at(M); m.def.build(lm, glow, null, sign, M); }
    for (const o of this.boards) if (o.s >= s0 && o.s < s1) { const M = tr.matrix(o.s, 0); b.at(M); sign.at(M); for (const x of [-11.3, 11.3]) b.cyl(x, 4.6, .3, .3, 9.4, .3, 0x8f979c); b.box(0, 9.2, .3, 22.8, .28, .28, 0x8f979c); b.box(-4, 7.6, .2, 8.4, 4.2, .15, 0xf4f4f0); sign.add(GEO.quad, -4, 7.6, .1, 8.1, 3.95, 1, 0xffffff, 0, Math.PI, 0, signUV(o.uv)); }
    for (const [s, uv] of R.free ? [] : [[4, 31], [R.len, 30]]) if (s >= s0 && s < s1) this.gate(b, glow, sign, s, uv);
    if (!lm.empty) add(lm.compact(), R.night ? MAT.flood : MAT.solid, true, true);
    if (!b.empty) add(b.compact(), MAT.solid, true, true);
    if (!glow.empty) add(glow.compact(), MAT.glow, false, false);
    if (!sign.empty) add(sign.compact(true), R.night ? MAT.neon : MAT.sign, false, false);
    if (!pool.empty) add(pool.compact(true), MAT.pool, false, false);
    g.traverse(o => { o.matrixAutoUpdate = false; }); this.group.add(g); this.chunks.push({ s0, g });
  }
  building(b, glow, sign, s, side, w) {
    const rnd = this.rnd, night = this.route.night, floors = 2 + (rnd() * 4 | 0), d = rnd.range(8, 12), fh = 3.1, H = floors * fh + .6, wall = rnd.pick(this.route.walls), trim = this.route.trim || (rnd() < .5 ? 0xf7f0e0 : rnd.pick(LOUD)), accent = rnd.pick(LOUD);
    // Local frame: +x faces the road, z runs along the street.
    const M = this.track.matrix(s, side * (14 + d / 2), 0, side > 0 ? 0 : Math.PI); b.at(M); glow.at(M); sign.at(M); const f = d / 2;
    b.box(0, H / 2 - 1, 0, d, H + 2, w, wall); b.box(0, H + .25, 0, d + .3, .5, w + .2, trim);
    const cols = Math.max(2, Math.floor(w / 3)), cw = w / cols, style = rnd();
    // Ground floor: shutters, awnings, sign boards
    for (let i = 0; i < 2; i++) {
      const z = (i - .5) * w / 2, open = rnd() < .6, W = w / 2 - .6;
      if (open) { b.box(f, 1.3, z, .12, 2.5, W, 0x3a2c28); (night ? glow : b).box(f + .02, 1.5, z, .12, 1.9, W - .5, night ? 0xffb457 : 0x7a5a3c); for (let k = 0; k < 5; k++) b.box(f + .3, .45 + (k % 2) * .4, z - W / 2 + .5 + k * (W - 1) / 4, .6, .7, .6, rnd.pick(LOUD)); }
      else { b.box(f, 1.3, z, .14, 2.5, W, rnd.pick([0x6f8ea3, 0x3f7f6b, 0x9a9488])); for (let y = .4; y < 2.5; y += .35) b.box(f + .08, y, z, .05, .05, W, 0x4a4a4a); }
      if (rnd() < .65) { const n = Math.round(W / .6), c = rnd.pick(LOUD); for (let k = 0; k < n; k++) b.box(f + .75, 2.65, z - W / 2 + (k + .5) * W / n, 1.6, .06, W / n, k % 2 ? 0xfff3d6 : c, 0, 0, -.32); }
      b.box(f + .1, 3.35, z, .16, 1.1, W, 0x2a2a2a); sign.add(GEO.quad, f + .2, 3.35, z, W - .1, 1, 1, 0xffffff, 0, Math.PI / 2, 0, signUV(rnd() * 20 | 0));
    }
    // Upper floors
    for (let k = 1; k < floors; k++) { const y = k * fh + 1.9;
      if (k > 1) b.box(f + .05, k * fh + .35, 0, .25, .16, w, trim);
      for (let i = 0; i < cols; i++) { const z = (i + .5) * cw - w / 2, on = rnd() < .55, lit = night && on;
        if (k === 1 && y < 5.2) { /* sits above the sign board */ }
        b.box(f + .03, y + .1, z, .1, 1.6, 1.3, trim); (lit ? glow : b).box(f + .07, y + .1, z, .1, 1.35, 1.05, lit ? [0xffc768, 0xffa94d, 0x9fd8ff][(i + k) % 3] : 0x33505e); b.box(f + .12, y + .1, z, .06, 1.35, .06, trim);
        b.box(f + .35, y + 1.05, z, .7, .08, 1.6, accent, 0, 0, -.15);
        if (style < .5 && k > 1) { b.box(f + .5, y - .95, z, 1, .1, 1.9, trim); b.box(f + .98, y - .45, z, .05, .08, 1.9, accent); for (let q = -2; q <= 2; q++) b.box(f + .98, y - .7, z + q * .44, .04, .5, .04, accent); if (rnd() < .4) for (let q = 0; q < 3; q++) b.box(f + 1.02, y - .75, z - .5 + q * .5, .03, .6, .4, rnd.pick(LOUD)); }
        else if (rnd() < .25) b.box(f + .3, y - .95, z, .5, .5, .8, 0xe6e6e2).cyl(f + .56, y - .95, z, .4, .04, .4, 0x333333, 0, 0, Math.PI / 2);
      } }
    // Roof
    if (rnd() < .7) { const z = rnd.range(-w / 3, w / 3), x = rnd.range(-f / 2, f / 2); b.cyl(x, H + 1.2, z, 1.6, 1.5, 1.6, 0x1c1c1e).cyl(x, H + 2, z, 1, .2, 1, 0x1c1c1e); }
    if (rnd() < .5) b.box(-f / 3, H + 1.4, rnd.range(-w / 4, w / 4), 2.6, 2.4, 2.6, wall);
    if (rnd() < .2) { b.box(f - .4, H + 2.4, 0, .15, 3.6, w * .8, 0x333333); sign.add(GEO.quad, f - .3, H + 2.5, 0, w * .78, 3.3, 1, 0xffffff, 0, Math.PI / 2, 0, signUV(24 + (rnd() * 5 | 0))); }
    // Blade sign you can read while riding towards it
    if (rnd() < .5) { const u = signUV(rnd() * 20 | 0), z = side > 0 ? -w / 2 + .4 : w / 2 - .4; b.box(f + .95, 5.2, z, 1.7, 1, .1, 0x222222); for (const o of [-1, 1]) sign.add(GEO.quad, f + .95, 5.2, z + o * .07, 1.62, .9, 1, 0xffffff, 0, o > 0 ? 0 : Math.PI, 0, u); }
  }
  lamp(b, glow, pool, s, side) {
    const M = this.track.matrix(s, side * 11.2, 0, side > 0 ? 0 : Math.PI); b.at(M); glow.at(M);
    b.cyl(0, 3.4, 0, .18, 6.8, .18, 0x3c4a52).cyl(0, .4, 0, .34, .8, .34, 0x2a343a).rod([0, 6.7, 0], [2.4, 7.2, 0], .06, 0x3c4a52).box(2.5, 7.15, 0, .9, .14, .3, 0x2a343a);
    const n = this.route.night; (n ? glow : b).box(2.5, 7.05, 0, .75, .08, .24, n ? 0xffe2a0 : 0xf4f0e0);
    if (n) { const g = this.track.at(s).g; pool.at(this.track.matrix(s, side * 7, .09).multiply(new THREE.Matrix4().makeRotationX(-Math.atan(g)))); pool.add(GEO.quad, 0, 0, 0, 13, 15, 1, 0xffa84d, -Math.PI / 2); }
  }
  tree(b, s, x, k) { const r = this.rnd, pink = this.route.bloom && r() < .5; b.at(this.track.matrix(s, x)); b.cyl(0, 1.5 * k, 0, .4 * k, 3 * k, .4 * k, 0x6b4a30); for (let i = 0; i < 5; i++) b.add(GEO.blob, r.range(-1, 1) * k, (3.4 + r() * 1.6) * k, r.range(-1, 1) * k, 2.7 * k, 2.1 * k, 2.7 * k, pink ? r.pick([0xf08fc0, 0xe86aa8, 0xf7b3d4]) : r.pick([0x3f8f3a, 0x2f7a35, 0x57a544]), r(), r()); if (r() < .3) for (let i = 0; i < 7; i++) b.add(GEO.blob, r.range(-1.6, 1.6) * k, (3 + r() * 2.4) * k, r.range(-1.6, 1.6) * k, .5, .5, .5, 0xe8318a); }
  palm(b, s, x, k) { const r = this.rnd, y = x > 12 ? -1 - (x - 12) * .23 : 0; b.at(this.track.matrix(s, x, y, r() * TAU)); let a = [0, 0, 0]; for (let i = 1; i <= 5; i++) { const p = [i * i * .06 * k, i * 1.5 * k, 0]; b.rod(a, p, (.2 - i * .018) * k, i % 2 ? 0x8a6844 : 0x7a5a3a, GEO.cyl); a = p; }
    for (let i = 0; i < 8; i++) { const t = i / 8 * TAU, c = Math.cos(t), q = Math.sin(t), m = [a[0] + c * 1.4 * k, a[1] + .55 * k, q * 1.4 * k], e = [a[0] + c * 2.8 * k, a[1] - .7 * k, q * 2.8 * k]; b.rod(a, m, .16 * k, 0x3f8f3a, GEO.box); b.rod(m, e, .12 * k, 0x57a544, GEO.box); } for (let i = 0; i < 3; i++) b.add(GEO.blob, a[0] + Math.cos(i * 2) * .3, a[1] - .25, Math.sin(i * 2) * .3, .4, .45, .4, 0x6b4a30); }
  people(b, s, side) { const r = this.rnd, n = 1 + (r() * 3 | 0); for (let i = 0; i < n; i++) { b.at(this.track.matrix(s + i * .9, side * r.range(11.6, 12.8), .16, r() * TAU)); const c = r.pick(LOUD), h = r.range(.9, 1.05); if (r() < .4) b.add(GEO.cone, 0, .6 * h, 0, .75, 1.3 * h, .75, c); else for (const x of [-.1, .1]) b.cyl(x, .42 * h, 0, .15, .84 * h, .16, 0x3a4256); b.add(GEO.cap, 0, 1.12 * h, 0, .42, .32 * h, .28, r.pick(LOUD)); b.ball(0, 1.6 * h, 0, .24, .28, .25, 0x9a6442); b.ball(0, 1.67 * h, -.02, .26, .22, .27, 0x1a1412); for (const x of [-1, 1]) b.rod([x * .22, 1.35 * h, 0], [x * .3, .9 * h, .12], .045, 0x9a6442); } }
  stall(b, sign, M) { const r = this.rnd, c = r.pick(LOUD); b.at(M); sign.at(M); b.box(0, .5, 0, 1, 1, 2.2, c).box(0, 1.02, 0, 1.2, .08, 2.4, 0xf1e6cf); for (const x of [-.5, .5]) for (const z of [-1.05, 1.05]) b.cyl(x, 1.6, z, .05, 1.3, .05, 0x555555); for (let i = 0; i < 6; i++) b.box(0, 2.35, -1.2 + i * .48, 1.7, .06, .48, i % 2 ? 0xfff3d6 : c, 0, 0, -.12); for (let i = 0; i < 5; i++) b.cyl(-.1 + (i % 2) * .3, 1.2, -.8 + i * .4, .24, .3, .24, r.pick(LOUD)); sign.add(GEO.quad, .52, .5, 0, 2.1, .85, 1, 0xffffff, 0, Math.PI / 2, 0, signUV(r.pick([1, 2, 6, 9, 13]))); }
  gate(b, glow, sign, s, uv) {
    const M = this.track.matrix(s, 0); b.at(M); sign.at(M); glow.at(M);
    for (const x of [-10.8, 10.8]) { b.box(x, 4, 0, 1.3, 8, 1.3, 0xffc21a); for (let y = .8; y < 8; y += 1.6) b.box(x, y, 0, 1.36, .4, 1.36, 0xe2231a); b.ball(x, 8.5, 0, 1.5, 1.5, 1.5, 0x0c7c74); }
    b.box(0, 7.6, 0, 21, 2.2, .8, 0xe2231a); b.box(0, 8.8, 0, 21, .25, 1, 0xffc21a); b.box(0, 6.45, 0, 21, .25, 1, 0xffc21a);
    for (const o of [-1, 1]) sign.add(GEO.quad, 0, 7.6, o * .43, 9, 1.95, 1, 0xffffff, 0, o > 0 ? 0 : Math.PI, 0, signUV(uv));
    for (let i = 0; i < 21; i++) { glow.ball(-10 + i, 6.2, -.3, .2, .2, .2, i % 2 ? 0xffe27a : 0xff6a4a); }
    for (let i = 0; i < 16; i++) b.box(-7.5 + i, .015, 0, 1, .03, 1, i % 2 ? 0x111111 : 0xffffff).box(-7.5 + i, .015, 1, 1, .03, 1, i % 2 ? 0xffffff : 0x111111);
  }
  update(cam, s, t) {
    for (const c of this.chunks) c.g.visible = c.s0 + CHUNK > s - 60 && c.s0 < s + this.route.fogFar + 20;
    this.far.position.set(cam.x, cam.y - 6, cam.z);
    if (this.sea) this.sea.position.set(cam.x, -5, cam.z);
    if (this.rain) { this.rain.position.copy(cam); this.rain.material.uniforms.t.value = t; }
  }
}
