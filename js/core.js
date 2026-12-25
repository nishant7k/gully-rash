/* Shared helpers, the track maths, and the geometry builder. */
'use strict';
const TAU = Math.PI * 2;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
const damp = (a, b, k, dt) => lerp(a, b, 1 - Math.exp(-k * dt)); // frame-rate independent smoothing
const smooth = (a, b, v) => { v = clamp((v - a) / (b - a), 0, 1); return v * v * (3 - 2 * v); };
const $ = id => document.getElementById(id);
function makeRng(seed) { // mulberry32
  const f = () => { seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  f.range = (a, b) => a + (b - a) * f();
  f.pick = a => a[Math.floor(f() * a.length)];
  return f;
}

/* Everything in the game lives in track coordinates:
     s = metres along the road, x = metres right of the centre line.
   Riders and traffic keep left, so our lanes are at negative x. */
const ROAD = { half: 8, edge: 10.6, lanes: [-6, -2, 2, 6] };

const ROUTES = [
  { id: 'bazaar', name: 'Bazaar Dash', blurb: 'Midday market, tight bends', len: 3600, seed: 11,
    bend: [[.5, 430, 0], [.28, 230, 1.3]], hill: [[4, 520, 0], [1.6, 240, 2]],
    sky: [0x2f8fd6, 0xbfe3f2], fog: 0xcfe4ea, fogNear: 90, fogFar: 430, sun: 0xfff0d2, sunI: 2.6, hemi: [0xcfe8ff, 0xb99c78, 2.7], sunDir: [-.55, .8, .35], ground: 0xb08d62, night: false, coast: false, traffic: 24 },
  { id: 'marine', name: 'Marine Run', blurb: 'Sunset coast, flat out', len: 4200, seed: 29,
    bend: [[.55, 760, .5], [.2, 330, 2]], hill: [[2.5, 700, 1], [1, 300, 0]],
    sky: [0x5a4fa0, 0xffa566], fog: 0xf5a877, fogNear: 120, fogFar: 520, sun: 0xffb46b, sunI: 2.7, hemi: [0xffc7a8, 0x94708a, 2.5], sunDir: [.75, .33, .75], ground: 0xc79a6a, night: false, coast: true, traffic: 24 },
  { id: 'monsoon', name: 'Monsoon Night', blurb: 'Rain, neon and big hills', len: 4600, seed: 47,
    bend: [[.55, 520, 1], [.25, 260, .4]], hill: [[7, 560, 0], [2.4, 270, 1]],
    sky: [0x0b1030, 0x40336e], fog: 0x2a2752, fogNear: 60, fogFar: 330, sun: 0x9fb4ff, sunI: 1.1, hemi: [0x7f86d8, 0x4a3a62, 2], sunDir: [-.4, .8, -.3], ground: 0x3a3548, night: true, coast: false, traffic: 26 }
];

class Track {
  constructor(route) {
    this.route = route; this.len = route.len; this.step = 2; this.s0 = -160;
    const n = this.n = Math.ceil((route.len + 760) / 2);
    this.X = new Float32Array(n); this.Y = new Float32Array(n); this.Z = new Float32Array(n);
    this.H = new Float32Array(n); this.K = new Float32Array(n); this.G = new Float32Array(n);
    let x = 0, z = 0;
    for (let i = 0; i < n; i++) {
      const s = this.s0 + i * 2;
      const env = smooth(40, 260, s) * (1 - smooth(this.len - 60, this.len + 60, s) * .8); // straight start
      // Heading is a bounded sum of sines, so the road can never cross itself.
      let h = 0; for (const [a, w, p] of route.bend) h += a * Math.sin(s / w * TAU + p);
      let y = 0; for (const [a, w, p] of route.hill) y += a * (1 + Math.sin(s / w * TAU + p));
      this.H[i] = h * env; this.Y[i] = y * smooth(20, 300, s);
      if (i) { x += Math.sin(this.H[i]) * 2; z += Math.cos(this.H[i]) * 2; }
      this.X[i] = x; this.Z[i] = z;
    }
    for (let i = 0; i < n; i++) {
      const a = Math.max(0, i - 1), b = Math.min(n - 1, i + 1), d = (b - a) * 2;
      this.K[i] = (this.H[b] - this.H[a]) / d; this.G[i] = (this.Y[b] - this.Y[a]) / d;
    }
    this.out = { x: 0, y: 0, z: 0, h: 0, k: 0, g: 0 };
  }
  at(s, x = 0, o = this.out) {
    const f = clamp((s - this.s0) / 2, 0, this.n - 1.001), i = f | 0, t = f - i, L = A => A[i] + (A[i + 1] - A[i]) * t;
    const h = L(this.H);
    o.h = h; o.k = L(this.K); o.g = L(this.G);
    o.x = L(this.X) - Math.cos(h) * x; o.z = L(this.Z) + Math.sin(h) * x; o.y = L(this.Y);
    return o;
  }
  matrix(s, x, y = 0, turn = 0) {
    const p = this.at(s, x);
    return new THREE.Matrix4().makeRotationY(p.h + turn).setPosition(p.x, p.y + y, p.z);
  }
}

/* Bakes many small coloured shapes into one mesh, so a whole street block is one draw call. */
const GEO = {};
function initGeo() {
  GEO.box = new THREE.BoxGeometry(1, 1, 1);
  GEO.cyl = new THREE.CylinderGeometry(.5, .5, 1, 10);
  GEO.cyl6 = new THREE.CylinderGeometry(.5, .5, 1, 6);
  GEO.cone = new THREE.ConeGeometry(.5, 1, 9);
  GEO.tetra = new THREE.ConeGeometry(.5, 1, 3);
  GEO.ball = new THREE.SphereGeometry(.5, 14, 10);
  GEO.blob = new THREE.SphereGeometry(.5, 7, 5);
  GEO.dome = new THREE.SphereGeometry(.5, 12, 6, 0, TAU, 0, Math.PI / 2);
  GEO.tyre = new THREE.TorusGeometry(.27, .065, 8, 22);
  GEO.ring = new THREE.TorusGeometry(.5, .05, 6, 20);
  GEO.quad = new THREE.PlaneGeometry(1, 1);
  GEO.cap = new THREE.CapsuleGeometry(.5, 1, 4, 10); // 2 tall, 1 wide
}
const _m = new THREE.Matrix4(), _n = new THREE.Matrix3(), _v = new THREE.Vector3(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _s = new THREE.Vector3(), _c = new THREE.Color();
class Builder {
  constructor() { this.p = []; this.n = []; this.c = []; this.u = []; this.i = []; this.base = null; }
  at(m) { this.base = m; return this; }
  add(geo, x, y, z, sx, sy, sz, color, rx = 0, ry = 0, rz = 0, uv = null) {
    _m.compose(_v.set(x, y, z), _q.setFromEuler(_e.set(rx, ry, rz)), _s.set(sx, sy, sz));
    if (this.base) _m.premultiply(this.base);
    _n.getNormalMatrix(_m); _c.set(color);
    const off = this.p.length / 3, P = geo.attributes.position, N = geo.attributes.normal, U = geo.attributes.uv;
    for (let k = 0; k < P.count; k++) {
      _v.fromBufferAttribute(P, k).applyMatrix4(_m); this.p.push(_v.x, _v.y, _v.z);
      _v.fromBufferAttribute(N, k).applyMatrix3(_n).normalize(); this.n.push(_v.x, _v.y, _v.z);
      this.c.push(_c.r, _c.g, _c.b);
      if (uv) this.u.push(lerp(uv[0], uv[2], U.getX(k)), lerp(uv[1], uv[3], U.getY(k))); else this.u.push(U.getX(k), U.getY(k));
    }
    const I = geo.index; for (let k = 0; k < I.count; k++) this.i.push(I.getX(k) + off);
    return this;
  }
  box(...a) { return this.add(GEO.box, ...a); }
  cyl(...a) { return this.add(GEO.cyl, ...a); }
  ball(...a) { return this.add(GEO.ball, ...a); }
  /* A cylinder running between two points. */
  rod(a, b, r, color, geo = GEO.cyl6) {
    const d = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), l = d.length();
    const e = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()));
    return this.add(geo, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2, r * 2, l, r * 2, color, e.x, e.y, e.z);
  }
  get empty() { return !this.i.length; }
  geometry() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.u, 2));
    g.setIndex(this.i); g.computeBoundingSphere();
    return g;
  }
}
