/* Procedural models: materials, sign atlas, bikes, riders, traffic, pickups. Models face +z; their right side is -x. */
'use strict';
const MAT = {};
const SIGNS = [
  ['शर्मा स्वीट्स', '#c81d25', '#ffe9b0'], ['RAJU TYRES', '#ffc21a', '#1c1c1c'], ['चाय • CHAI', '#0c7c74', '#fff3d6'], ['BABLU MOBILE', '#1f4fd1', '#ffffff'],
  ['GUPTA SAREES', '#a3175e', '#ffe27a'], ['किराना STORE', '#f4efe0', '#c81d25'], ['PAAN CORNER', '#1c7a35', '#ffffff'], ['LUCKY TAILORS', '#f26b1d', '#ffffff'],
  ['MEDICAL +', '#ffffff', '#11803a'], ['जूस • JUICE', '#ffdd33', '#d1331f'], ['HOTEL PRIYA', '#5b2a86', '#ffd84d'], ['DOSA POINT', '#d7331f', '#ffffff'],
  ['CYBER CAFE', '#101a44', '#5fe3ff'], ['KULFI KING', '#ff8fb1', '#5c1130'], ['MISTRI & SONS', '#2a2a2a', '#ffc21a'], ['BIRYANI HOUSE', '#7c1616', '#ffd27a'],
  ['XEROX ₹1', '#ffffff', '#1f4fd1'], ['CHASHMA HUB', '#0f9bb0', '#ffffff'], ['PATEL HARDWARE', '#e9b949', '#3a1d00'], ['BAND BAJA', '#b3123a', '#ffe27a'],
  ['HORN OK PLEASE', '#ffc21a', '#c81d25'], ['BLOW HORN', '#0c7c74', '#ffe27a'], ['CITY BUS 42', '#1c1c1c', '#ffb020'], ['TAXI', '#1c1c1c', '#ffd84d'],
  ['JHATPAT', '#e2231a', '#ffffff'], ['PHATAPHAT', '#ffc21a', '#1c1c1c'], ['GARAM', '#f26b1d', '#ffffff'], ['CHUTKI', '#8e2bb8', '#ffffff'],
  ['DABBA', '#0c8a5b', '#ffffff'], ['POLICE', '#ffffff', '#1f3b99'], ['FINISH', '#f4efe0', '#111111'], ['START', '#0c7c74', '#ffffff']
];
const signUV = i => { const c = i % 4, r = i >> 2, e = .004; return [c / 4 + e, 1 - (r + 1) / 11 + e, (c + 1) / 4 - e, 1 - r / 11 - e]; };

function canvasTex(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
function initMaterials() {
  const atlas = canvasTex(1024, 1408, () => {});
  const pool = canvasTex(64, 64, g => { const r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, '#fff'); r.addColorStop(.35, '#999'); r.addColorStop(1, '#000'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); });
  MAT.solid = new THREE.MeshLambertMaterial({ vertexColors: true });
  MAT.paint = new THREE.MeshPhongMaterial({ vertexColors: true, shininess: 70, specular: 0x555555 });
  MAT.glow = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false });
  MAT.flood = new THREE.MeshLambertMaterial({ vertexColors: true }); // landmarks after dark: warm floodlight on top of the moonlight
  MAT.flood.onBeforeCompile = sh => { sh.fragmentShader = sh.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += vColor.rgb * vec3(.62, .46, .27);'); };
  MAT.sign = new THREE.MeshLambertMaterial({ map: atlas });
  MAT.neon = new THREE.MeshBasicMaterial({ map: atlas });
  MAT.plate = new THREE.MeshLambertMaterial({ map: canvasTex(1024, 384, () => {}) });
  MAT.pool = new THREE.MeshBasicMaterial({ map: pool, vertexColors: true, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, fog: false, opacity: .42, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 });
}
/* One texture holds every sign: 0-19 shops, 20-31 shared, 32-37 joke road boards, 38-40 film posters. Repainted for each city. */
const POSTERS = [['GUNDA GARDI 7|ab aur dhishoom', '#7c1616', '#ffe27a'], ['PYAAR KA PUNCTURE|SUPERHIT!', '#1f2f8a', '#ff8fb1'], ['DILWALE DELIVERY|le jayenge', '#ffc21a', '#a3175e']];
function paintSigns(city) {
  const tex = MAT.sign.map, g = tex.image.getContext('2d'), cells = SIGNS.map((s, i) => [i < 20 ? city.signs[i] : i === 20 ? city.truck : i === 22 ? city.bus : s[0], s[1], s[2]]).concat(city.boards.map(t => [t, '#0b6b3a', '#ffffff']), POSTERS);
  cells.forEach(([t, bg, fg], i) => {
    const x = i % 4 * 256, y = (i >> 2) * 128, L = t.split('|'); g.fillStyle = bg; g.fillRect(x, y, 256, 128); g.strokeStyle = fg; g.lineWidth = 5; g.strokeRect(x + 9, y + 9, 238, 110); g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle';
    L.forEach((line, k) => { let z = L.length > 1 ? 40 : 62; do { g.font = `700 ${z}px Rowdies,"Noto Sans Devanagari","Kohinoor Devanagari","Kohinoor Bangla",sans-serif`; z -= 1; } while (g.measureText(line).width > 214); g.fillText(line, x + 128, y + 67 + (k - (L.length - 1) / 2) * 44); });
  }); tex.needsUpdate = true;
}
/* Number plates: a made-up number for the city, with a joke below. 0-3 your bikes, 4-10 rivals, 11 the cop. */
const PLATES = ['EMI BAAKI HAI', 'HATT JA RE', 'MILEAGE? HAHA', 'PAKAD KE DIKHA', 'PAPA KA PAISA', 'PAPA KI PARI', 'MAA KI DUA', 'LATE HO GAYA', 'BRAKE FAIL HAI', 'SINGLE 4 EVER', 'HORN NAHI HAI', 'CHALLAN KATEGA'];
const plateCode = city => ({ Jaipur: 'RJ', Mumbai: 'MH', Kolkata: 'WB', Delhi: 'DL', Bengaluru: 'KA', Hyderabad: 'TG', Chennai: 'TN' }[city] || 'IN') + ' 00 420';
function paintPlates(city) {
  const tex = MAT.plate.map, g = tex.image.getContext('2d'); g.textAlign = 'center'; g.textBaseline = 'middle';
  PLATES.forEach((t, i) => {
    const x = i % 4 * 256, y = (i >> 2) * 128, cop = i === 11; g.fillStyle = cop ? '#ffffff' : '#ffc91f'; g.fillRect(x, y, 256, 128); g.strokeStyle = g.fillStyle = cop ? '#1f3b99' : '#15110c'; g.lineWidth = 6; g.strokeRect(x + 7, y + 7, 242, 114);
    [[cop ? 'POLICE' : plateCode(city.name), 40, 40], [t, 58, 86]].forEach(([line, z, dy]) => { do { g.font = `700 ${z}px Rowdies,sans-serif`; z -= 1; } while (g.measureText(line).width > 222); g.fillText(line, x + 128, y + dy); });
  }); tex.needsUpdate = true;
}
const mesh = (b, mat, shadow = true) => { const m = new THREE.Mesh(b.geometry(), mat); m.castShadow = shadow; m.receiveShadow = shadow; return m; };
const pivot = (parent, x, y, z) => { const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g); return g; };

/* ---- bikes ---- */
const BIKES = [
  { name: 'Bijli 110', kind: 'Commuter', style: 'commuter', sit: .3, price: 0, color: 0xe2231a, trim: 0xffe9b0, vmax: 57, acc: 1, grip: 1.08, tough: 1, bars: [.55, .5, .85, .5] },
  { name: 'Toofan 150', kind: 'Street fighter', style: 'street', sit: .39, price: 2500, color: 0x1467d8, trim: 0xffffff, vmax: 60, acc: 1.12, grip: 1.12, tough: 1, bars: [.68, .64, .92, .5] },
  { name: 'Rani 350', kind: 'Café racer', style: 'cafe', sit: .52, price: 6000, color: 0x1e6b45, trim: 0xe8b83a, vmax: 61, acc: 1.05, grip: .98, tough: 1.55, bars: [.74, .58, .7, 1] },
  { name: 'Raftaar 400', kind: 'Superbike', style: 'super', sit: .66, price: 12000, color: 0xffb400, trim: 0x161616, vmax: 67, acc: 1.35, grip: 1.15, tough: 1.15, bars: [1, 1, .97, .62] }
];
const DARK = 0x1b1c20, STEEL = 0xb9bec6;
const GLASS = 0x2c3f4c, GOLD = 0xd9a441;
/* Skins a body panel over cross-sections, front or back first. Each section is [z, [x, y], ...], listing the right half from top to bottom. */
function loft(b, sections, color) {
  const rings = sections.map(([z, ...h]) => [...h.map(([x, y]) => [x, y, z]), ...h.slice().reverse().map(([x, y]) => [-x, y, z])]), n = rings[0].length, tri = [];
  for (let k = 0; k + 1 < rings.length; k++) for (let i = 0; i < n; i++) { const j = (i + 1) % n, A = rings[k], B = rings[k + 1]; tri.push([A[i], B[i], B[j]], [A[i], B[j], A[j]]); }
  const end = rings[rings.length - 1]; for (let i = 1; i + 1 < n; i++) tri.push([rings[0][0], rings[0][i], rings[0][i + 1]], [end[0], end[i + 1], end[i]]);
  let vol = 0; for (const [p, q, s] of tri) vol += p[0] * (q[1] * s[2] - q[2] * s[1]) - p[1] * (q[0] * s[2] - q[2] * s[0]) + p[2] * (q[0] * s[1] - q[1] * s[0]);
  if (vol < 0) for (const t of tri) t.reverse(); // faces must point outwards
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(tri.flat(2), 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(tri.length * 6), 2)); g.computeVertexNormals(); g.setIndex([...Array(tri.length * 3).keys()]);
  return b.add(g, 0, 0, 0, 1, 1, 1, color);
}
/* fat: tyre width, spokes: number, lip: coloured rim edge, disc: brake discs */
function wheel(rim, { fat = 1.25, spokes = 5, thin = .035, lip = null, disc = 0 } = {}) {
  const b = new Builder();
  b.add(GEO.tyre, 0, 0, 0, 1, 1, fat, 0x141416, 0, Math.PI / 2);
  b.add(GEO.ring, 0, 0, 0, .44, .44, .6 * fat, rim, 0, Math.PI / 2);
  if (lip != null) for (const x of [-.035, .035]) b.add(GEO.ring, x * fat, 0, 0, .47, .47, .35, lip, 0, Math.PI / 2);
  for (let i = 0; i < spokes; i++) b.box(0, 0, 0, .03, .44, thin, rim, i / spokes * Math.PI);
  if (disc) for (const x of [-.06, .06]) b.cyl(x, 0, 0, disc, .012, disc, STEEL, 0, 0, Math.PI / 2);
  b.cyl(0, 0, 0, .12, .16, .12, STEEL, 0, 0, Math.PI / 2);
  return mesh(b, MAT.paint);
}
const both = f => { f(1); f(-1); };
/* Each body adds paint (b), lights (g), and the parts that turn with the bars: f paint, h lights. */
const BODIES = {
  commuter: { plate: [.62, -.95, .15], bars: [.24, -.14, .4], fork: STEEL, forkR: .03, build(b, g, f, h, C, T) {
    for (let i = 0; i < 4; i++) b.box(0, .52 + i * .06, .2, .32, .02, .3, STEEL, .5);
    b.ball(0, .86, .2, .36, .3, .62, C); b.ball(0, .92, .2, .16, .22, .56, T);
    b.box(0, .84, -.32, .28, .1, .66, DARK, -.04); b.box(0, .77, -.5, .24, .1, .52, C, -.14);
    both(s => b.box(s * .15, .64, -.34, .06, .22, .36, C));
    b.box(0, .58, -.86, .16, .34, .05, C, .5); b.box(0, .62, -.93, .26, .12, .02, 0xf2f2f2, .15);
    b.rod([-.17, .36, .2], [-.19, .36, -.3], .04, STEEL); b.rod([-.19, .36, -.3], [-.2, .46, -.86], .07, 0x8d9299, GEO.cyl);
    b.box(0, .34, 0, .56, .04, .08, DARK); g.box(0, .76, -.86, .2, .07, .05, 0xff2418);
    f.ball(0, .08, .12, .26, .26, .24, C); f.box(0, -.12, .22, .15, .04, .44, C, .15); h.ball(0, .08, .2, .18, .18, .1, 0xfff3c4);
    both(s => { f.rod([s * .3, .24, -.14], [s * .4, .48, -.1], .012, DARK); f.box(s * .42, .5, -.1, .15, .09, .03, DARK); });
  } },
  street: { plate: [.62, -.97, .3], bars: [.25, -.1, .4], fork: GOLD, forkR: .036, front: { disc: .23 }, rear: { fat: 1.5, disc: .19 }, build(b, g, f, h, C, T) {
    loft(b, [[-.12, [0, .92], [.09, .9], [.11, .78], [.07, .7]], [.1, [0, 1.03], [.12, 1], [.2, .85], [.12, .7]], [.36, [0, 1.01], [.12, .98], [.21, .84], [.12, .7]], [.5, [0, .9], [.08, .88], [.12, .8], [.06, .74]]], C); // muscular tank
    loft(b, [[-.05, [0, .935], [.03, .935], [.03, .9]], [.1, [0, 1.045], [.035, 1.04], [.035, .98]], [.36, [0, 1.025], [.035, 1.02], [.035, .96]], [.5, [0, .915], [.03, .91], [.03, .88]]], T);
    both(s => { b.box(s * .2, .7, .36, .05, .26, .2, C, .5, s * .2); b.box(s * .225, .72, .34, .02, .05, .24, T, .5, s * .2); b.box(s * .13, .66, -.3, .04, .16, .3, DARK, -.3); });
    b.box(0, .87, -.24, .26, .08, .34, DARK, -.05);
    loft(b, [[-.36, [0, .92], [.13, .9], [.13, .82], [.06, .78]], [-.7, [0, 1], [.1, .98], [.1, .9], [.05, .87]], [-.98, [0, 1.02], [.04, 1.01], [.04, .97], [.02, .96]]], C); b.box(0, .965, -.56, .17, .05, .3, DARK, .2);
    loft(b, [[-.28, [0, .36], [.1, .34], [.12, .28], [.05, .2]], [.16, [0, .42], [.13, .4], [.15, .3], [.06, .2]], [.34, [0, .5], [.08, .48], [.08, .42], [.03, .38]]], C); // belly pan
    b.box(0, .6, -.95, .2, .12, .02, 0xf2f2f2, .3); b.rod([0, .9, -.8], [0, .62, -.95], .02, DARK); b.box(0, .42, -.08, .54, .035, .07, DARK);
    b.rod([-.14, .34, .16], [-.18, .34, -.2], .045, STEEL); b.rod([-.18, .34, -.18], [-.21, .5, -.56], .085, 0x2b2d33, GEO.cyl); b.rod([-.21, .5, -.56], [-.213, .515, -.6], .06, STEEL, GEO.cyl);
    g.box(0, .985, -.98, .15, .03, .03, 0xff2418);
    loft(f, [[-.02, [0, .32], [.09, .29], [.14, .12], [.07, -.02]], [.14, [0, .24], [.09, .22], [.13, .1], [.07, -.02]], [.26, [0, .1], [.05, .09], [.07, .04], [.04, 0]]], C); f.box(0, .3, .06, .16, .14, .015, GLASS, -.7);
    both(s => h.box(s * .062, .09, .235, .085, .035, .03, 0xfff3c4, 0, s * .5, s * .25)); f.box(0, -.12, .24, .14, .03, .4, C, .15);
    both(s => { f.rod([s * .3, .25, -.1], [s * .38, .42, -.08], .012, DARK); f.box(s * .4, .44, -.08, .13, .06, .03, DARK, 0, 0, s * .2); });
  } },
  cafe: { plate: [.66, -.97, .2], bars: [.17, -.08, .36], fork: STEEL, forkR: .036, front: { spokes: 12, thin: .012, disc: .2 }, rear: { fat: 1.45, spokes: 12, thin: .012 }, build(b, g, f, h, C, T) {
    for (let i = 0; i < 6; i++) { b.box(0, .5 + i * .045, .2, .34, .018, .28, STEEL, .35); b.box(0, .52 + i * .04, -.06, .28, .016, .2, STEEL, -.35); } b.cyl(0, .42, 0, .24, .36, .24, STEEL, 0, 0, Math.PI / 2);
    b.ball(0, .87, .14, .34, .29, .8, C); b.box(0, 1.005, .16, .07, .02, .4, T); both(s => { b.ball(s * .13, .86, .06, .1, .17, .4, STEEL); b.ball(s * .155, .89, .2, .06, .09, .22, T); });
    b.box(0, .85, -.32, .25, .07, .42, 0x6a3820, -.02); for (let i = 0; i < 4; i++) b.box(0, .888, -.18 - i * .09, .22, .012, .02, 0x4a2514);
    loft(b, [[-.48, [0, 1], [.11, .98], [.13, .86], [.09, .79]], [-.72, [0, .99], [.11, .97], [.12, .87], [.07, .81]], [-.94, [0, .9], [.05, .89], [.05, .86], [.03, .84]]], C); b.box(0, 1.0, -.6, .06, .02, .26, T);   // racing hump
    both(s => { b.cyl(s * .165, .67, -.34, .27, .02, .27, 0xf4efe0, 0, 0, Math.PI / 2); b.cyl(s * .16, .67, -.34, .31, .02, .31, T, 0, 0, Math.PI / 2); // number discs
      b.rod([s * .13, .52, .3], [s * .19, .32, .12], .035, STEEL); b.rod([s * .19, .32, .12], [s * .2, .32, -.3], .035, STEEL); b.rod([s * .2, .32, -.3], [s * .22, .38, -.95], .065, 0xd5d9df, GEO.cyl); b.rod([s * .22, .38, -.95], [s * .221, .383, -.98], .045, DARK, GEO.cyl); });
    b.box(0, .4, -.1, .54, .035, .07, DARK); b.box(0, .66, -.95, .2, .11, .02, 0xf2f2f2, .2); g.cyl(0, .87, -.95, .1, .03, .1, 0xff2418, Math.PI / 2);
    loft(f, [[-.06, [0, .42], [.12, .38], [.2, .16], [.1, -.04]], [.12, [0, .34], [.13, .3], [.2, .12], [.11, -.06]], [.3, [0, .19], [.08, .17], [.11, .07], [.06, -.03]]], C); // half fairing
    loft(f, [[-.1, [0, .5], [.08, .47], [.11, .38]], [.1, [0, .42], [.09, .39], [.12, .3]], [.2, [0, .3], [.06, .28], [.07, .24]]], GLASS); f.cyl(0, .08, .29, .21, .05, .21, STEEL, Math.PI / 2); h.cyl(0, .08, .315, .17, .03, .17, 0xfff3c4, Math.PI / 2);
    f.box(0, -.12, .22, .15, .03, .42, C, .15); f.box(0, -.1, .22, .04, .03, .43, T, .15); both(s => { f.cyl(s * .4, .1, -.08, .11, .02, .11, DARK, Math.PI / 2); });
  } },
  super: { plate: [.76, -1.04, .15], bars: [.11, -.07, .35], fork: GOLD, forkR: .042, front: { spokes: 3, thin: .05, disc: .24 }, rear: { fat: 1.85, spokes: 3, thin: .05, disc: .19 }, build(b, g, f, h, C, T) {
    loft(b, [[-.14, [0, .95], [.08, .93], [.1, .8], [.07, .72]], [.08, [0, 1.06], [.12, 1.03], [.19, .87], [.12, .72]], [.3, [0, 1.05], [.12, 1.02], [.18, .87], [.12, .72]], [.42, [0, .98], [.09, .95], [.13, .85], [.09, .74]]], C);
    loft(b, [[-.34, [0, .66], [.13, .62], [.15, .44], [.07, .24]], [0, [0, .78], [.21, .73], [.225, .46], [.1, .17]], [.24, [0, .84], [.235, .78], [.2, .5], [.08, .22]], [.37, [0, .84], [.2, .78], [.12, .6], [.05, .42]]], C); // full side fairing
    loft(b, [[-.36, [0, .3], [.09, .29], [.11, .24], [.05, .17]], [0, [0, .36], [.215, .35], [.17, .25], [.07, .145]], [.26, [0, .4], [.175, .39], [.12, .28], [.05, .19]]], T);
    loft(b, [[.2, [0, .98], [.16, .95], [.24, .78], [.2, .62]], [.52, [0, 1.05], [.15, 1.01], [.245, .85], [.16, .72]], [.8, [0, .96], [.12, .94], [.18, .84], [.09, .75]], [1.02, [0, .83], [.035, .82], [.05, .79], [.02, .77]]], C); // nose
    loft(b, [[.34, [0, 1.25], [.09, 1.22], [.14, 1.04]], [.56, [0, 1.16], [.1, 1.12], [.14, 1]], [.8, [0, .985], [.07, .97], [.08, .94]]], GLASS);
    both(s => { b.box(s * .235, .66, .14, .012, .07, .44, T, -.35, s * .06); b.box(s * .235, .56, .06, .012, .03, .4, 0xffffff, -.35, s * .04); b.box(s * .29, .72, .48, .13, .014, .15, DARK, 0, 0, s * -.15); b.box(s * .355, .7, .48, .012, .08, .15, DARK); // stripes and winglets
      b.box(s * .16, .93, .74, .012, .06, .2, T, .35, s * -.25); g.box(s * .098, .875, .885, .13, .038, .03, 0xeaf6ff, 0, s * .75, s * .3); });
    b.box(0, .8, .93, .07, .05, .06, 0x0c0c0e, .5);
    b.box(0, .89, -.24, .24, .07, .3, DARK, .04); loft(b, [[-.34, [0, .96], [.12, .94], [.14, .84], [.07, .78]], [-.66, [0, 1.07], [.1, 1.05], [.11, .95], [.05, .9]], [-1.04, [0, 1.12], [.03, 1.115], [.035, 1.08], [.02, 1.07]]], C); b.box(0, 1.06, -.62, .09, .03, .34, T, .2); // kicked-up tail
    both(s => { b.box(s * .085, .97, -.8, .03, .05, .22, DARK, .2); b.rod([s * .1, .74, -.36], [s * .1, .88, -.7], .05, STEEL, GEO.cyl); b.rod([s * .1, .86, -.66], [s * .1, .95, -.94], .06, 0x2b2d33, GEO.cyl); b.rod([s * .1, .95, -.94], [s * .1, .955, -.96], .045, GOLD, GEO.cyl); });
    b.box(0, .67, -.66, .14, .03, .34, DARK, -.05); b.box(0, .44, -.16, .5, .035, .07, DARK); g.box(0, 1.09, -1.04, .13, .025, .03, 0xff2418);
    f.box(0, -.09, .24, .17, .03, .36, C, .12); both(s => f.box(s * .085, -.16, .24, .015, .14, .26, C, .12));
  } }
};
function makeBike(spec) {
  const root = new THREE.Group(), C = spec.color, T = spec.trim, D = BODIES[spec.style || 'commuter'], b = new Builder(), g = new Builder(), f = new Builder(), h = new Builder(), F = STEEL;
  b.box(0, .5, .05, .26, .3, .42, 0x33353b); b.cyl(0, .62, .18, .24, .3, .24, 0x4a4d55, .5); // engine
  both(s => b.rod([s * .1, .5, .05], [s * .1, .32, -.66], .035, F));
  const [by, bz, bx] = D.bars; both(s => { f.rod([s * .1, .14, -.04], [s * .1, -.46, .22], D.forkR, D.fork); f.box(s * (bx - .04), by, bz, .16, .055, .055, 0x111111); }); f.rod([-bx, by, bz], [bx, by, bz], .022, DARK);
  D.build(b, g, f, h, C, T);
  const steer = pivot(root, 0, .78, .5); root.add(mesh(b, MAT.paint), mesh(g, MAT.glow, false)); steer.add(mesh(f, MAT.paint)); if (!h.empty) steer.add(mesh(h, MAT.glow, false));
  const lip = spec.style === 'super' ? C : null, front = wheel(T, { ...D.front, lip }), rear = wheel(T, { ...D.rear, lip }); front.position.set(0, -.45, .23); steer.add(front); rear.position.set(0, .33, -.66); root.add(rear);
  const [py, pz, tilt] = D.plate, n = spec.plate ?? Math.max(0, BIKES.findIndex(q => q.style === spec.style)), u = n % 4 / 4, v = 1 - (n >> 2) / 3, holder = pivot(root, 0, py, pz); holder.rotation.x = tilt;
  holder.add(mesh(new Builder().box(0, 0, 0, .4, .21, .03, DARK), MAT.paint), mesh(new Builder().add(GEO.quad, 0, 0, -.018, .38, .19, 1, 0xffffff, 0, Math.PI, 0, [u, v - 1 / 3, u + .25, v]), MAT.plate, false));
  if (spec.style === 'super') root.add(mesh(new Builder().rod([0, 1, -.86], [0, py, pz + .02], .02, DARK), MAT.paint));
  return { root, steer, front, rear, dispose() { root.traverse(o => o.geometry && o.geometry.dispose()); } };
}

/* ---- riders ---- */
function makeRider(look) {
  const root = new THREE.Group(), hip = pivot(root, 0, .92, -.28), part = (p, fn, m = MAT.solid) => { const b = new Builder(); fn(b); const o = mesh(b, m); p.add(o); return o; };
  const { shirt, pants, skin, helmet, brand } = look;
  const torso = pivot(hip, 0, 0, 0); torso.rotation.x = .3;
  part(torso, b => {
    b.add(GEO.cap, 0, .28, 0, .4, .3, .27, shirt); b.box(0, .05, 0, .34, .12, .24, pants);
    b.box(0, .3, .125, .05, .36, .03, 0xf5f5f0); b.box(0, .2, 0, .415, .045, .29, 0xf3f0c8);
    b.box(.13, .34, .1, .05, .4, .1, 0x222222); b.box(-.13, .34, .1, .05, .4, .1, 0x222222);
  });
  let logo = null;
  if (brand != null) { // delivery bag
    const c = new THREE.Color(SIGNS[brand][1]);
    part(torso, b => { b.box(0, .36, -.36, .54, .56, .42, c); b.box(0, .65, -.36, .56, .05, .44, 0x26262a); b.box(0, .36, -.36, .55, .035, .43, 0xe8e8e8); });
    logo = mesh(new Builder().add(GEO.quad, 0, .47, -.573, .5, .25, 1, 0xffffff, 0, Math.PI, 0, signUV(brand)), MAT.sign, false); torso.add(logo);
  }
  const head = pivot(torso, 0, .68, .04); head.rotation.x = -.24;
  part(head, b => { b.cyl(0, -.06, 0, .13, .14, .13, skin); b.ball(0, .08, .02, .24, .27, .25, skin); });
  part(head, b => { b.ball(0, .12, -.01, .33, .33, .36, helmet); b.box(0, .08, .15, .25, .11, .08, 0x14161c); b.box(0, .18, .17, .26, .03, .12, helmet, -.2); b.box(0, .12, -.01, .05, .335, .37, 0xffffff); }, MAT.paint);
  const arm = side => {
    const sh = pivot(torso, side * .24, .5, .02), el = new THREE.Group();
    part(sh, b => { b.add(GEO.cap, 0, -.14, 0, .13, .17, .13, shirt); });
    el.position.set(0, -.3, 0); sh.add(el);
    part(el, b => { b.add(GEO.cap, 0, -.13, 0, .1, .15, .1, skin); b.ball(0, -.29, 0, .13, .13, .13, 0x26262a); });
    return { sh, el };
  };
  const leg = side => {
    const th = pivot(hip, side * .13, 0, .02), kn = new THREE.Group();
    part(th, b => b.add(GEO.cap, 0, -.2, 0, .17, .23, .17, pants)); kn.position.set(0, -.42, 0); th.add(kn);
    part(kn, b => { b.add(GEO.cap, 0, -.18, 0, .135, .2, .135, pants); b.box(0, -.42, .06, .12, .1, .28, 0x1a1a1c); });
    return { th, kn };
  };
  const L = arm(1), R = arm(-1), lL = leg(1), lR = leg(-1);
  const bat = mesh(new Builder().cyl(0, -.42, 0, .045, .26, .045, 0x222222).box(0, -.82, 0, .12, .6, .055, 0xd9a860).box(0, -.72, 0, .125, .09, .06, 0xc81d25), MAT.solid); bat.visible = false; R.el.add(bat);
  const parcel = mesh(new Builder().box(0, .92, -.36, .42, .34, .36, 0xc98d4e).box(0, .92, -.36, .43, .35, .07, 0xffd43b).box(0, .92, -.36, .07, .35, .37, 0xffd43b), MAT.solid); parcel.visible = false; torso.add(parcel);
  const r = { root, hip, torso, head, L, R, lL, lR, bat, parcel, dispose() { root.traverse(o => o.geometry && o.geometry.dispose()); } };
  poseRider(r, { lean: 0 }); return r;
}
/* a.hit: 0..1 progress of an attack, a.side: -1 left / +1 right, a.kind: punch|kick|bat|throw */
function poseRider(r, a) {
  const setArm = (A, side, x, z, e) => { A.sh.rotation.set(x, 0, z * side); A.el.rotation.x = e; };
  const setLeg = (G, side, x, z, k) => { G.th.rotation.set(x, 0, z * side); G.kn.rotation.x = k; };
  const tuck = a.tuck || 0, sit = r.sit || .3, low = sit - .3; // racier bikes put the rider lower, with the feet further back
  r.torso.rotation.set(sit + tuck * (.35 - low * .5), 0, -(a.lean || 0) * .25); r.head.rotation.set(-.24 - low * .9 - tuck * .3, 0, 0);
  setArm(r.L, 1, -1.32, .16, -.12); setArm(r.R, -1, -1.32, .16, -.12);
  setLeg(r.lL, 1, -1.28, .2, 1.5 + low); setLeg(r.lR, -1, -1.28, .2, 1.5 + low);
  if (a.flail) {
    const t = a.flail; setArm(r.L, 1, Math.sin(t * 13) * 1.5, 1.3, -.6); setArm(r.R, -1, Math.cos(t * 12) * 1.5, 1.3, -.6);
    setLeg(r.lL, 1, -.4 + Math.sin(t * 9) * .7, .35, .7); setLeg(r.lR, -1, -.4 - Math.sin(t * 9) * .7, .35, .7);
  } else if (a.hit > 0 && a.hit < 1) {
    const h = a.hit, out = h < .3 ? -h / .3 * .5 : h < .5 ? lerp(-.5, 1, (h - .3) / .2) : 1 - (h - .5) / .5, ms = -a.side; // +1 is the model's left
    const A = ms > 0 ? r.L : r.R;
    if (a.kind === 'kick') { const G = ms > 0 ? r.lL : r.lR; setLeg(G, ms, lerp(-1.28, -.35, Math.abs(out)), Math.max(0, out) * 1.5 + .2, lerp(1.5, .1, Math.max(0, out))); r.torso.rotation.z = ms * Math.max(0, out) * .35; }
    else if (a.kind === 'throw') { setArm(r.R, -1, h < .4 ? lerp(-1.3, 2.2 - TAU + TAU, h / .4) : lerp(2.2, -1.9, (h - .4) / .6), .2, -.3); }
    else {
      // The bat is modelled in the right hand; on a left swing it sweeps across the body.
      const big = a.kind === 'bat';
      setArm(A, ms, lerp(-1.32, big ? -.4 : -.15, Math.abs(out)), out > 0 ? out * 1.65 : .3 - out * 1.2, out > 0 ? -.1 : -2 * -out);
      if (big && ms > 0) setArm(r.R, -1, -1.5, out > 0 ? -out * 1.2 : .4, 0);
      r.torso.rotation.y = -ms * out * .4; r.torso.rotation.z = -ms * Math.max(0, out) * .25; r.head.rotation.y = ms * .7;
    }
  }
}

/* ---- traffic ---- */
const wheels4 = (b, w, z1, z2, r) => { for (const x of [-w, w]) for (const z of [z1, z2]) { b.cyl(x, r, z, r * 2, .24, r * 2, 0x151517, 0, 0, Math.PI / 2); b.cyl(x * 1.02, r, z, r, .25, r, 0x9a9da3, 0, 0, Math.PI / 2); } };
function vehicle(def) { // returns a factory that shares its geometry
  const solid = new Builder(), glow = new Builder(), sign = new Builder(); def.build(solid, glow, sign);
  const gs = solid.geometry(), gg = glow.empty ? null : glow.geometry(), gn = sign.empty ? null : sign.geometry();
  return () => { const g = new THREE.Group(), m = new THREE.Mesh(gs, MAT.paint); m.castShadow = m.receiveShadow = true; g.add(m); if (gg) g.add(new THREE.Mesh(gg, MAT.glow)); if (gn) g.add(new THREE.Mesh(gn, MAT.sign)); return g; };
}
const lamps = (g, w, y, zf, zb) => { for (const x of [-w, w]) { g.box(x, y, zf, .24, .16, .04, 0xfff1c0); g.box(x, y, zb, .2, .14, .04, 0xe01b12); } };
const VEHICLES = {
  auto: { hl: 1.35, hw: .7, v: 13, build(b, g, n) {
    b.box(0, .62, -.35, 1.3, .62, 1.75, 0x1c8a3f); b.box(0, .6, .85, .8, .6, .7, 0x1c8a3f); b.ball(0, .62, 1.15, .8, .62, .5, 0x1c8a3f);
    b.box(0, .95, -.35, 1.31, .07, 1.76, 0xffd21f); b.box(0, 1.72, -.2, 1.34, .16, 2, 0xffc21a); b.box(0, 1.8, -.25, 1.1, .1, 1.7, 0xffc21a);
    b.box(0, 1.35, -1.17, 1.3, .7, .06, 0xffc21a); b.box(0, 1.42, -1.21, .7, .34, .02, 0x26343c);
    for (const x of [-.62, .62]) { b.box(x, 1.32, .72, .06, .75, .06, 0x222222, -.18); b.box(x, 1.32, -.2, .05, .75, .05, 0x222222); }
    b.box(0, 1.35, .8, 1.16, .6, .03, 0x9fc6d4, -.18); b.box(0, 1, -.6, 1.1, .5, .16, 0x3b2a20); b.box(0, .85, -.4, 1.1, .16, .55, 0x5a3b28);
    b.add(GEO.cap, 0, 1.15, .25, .4, .3, .3, 0xb99a62); b.ball(0, 1.55, .27, .24, .27, .24, 0x8d5a3a);
    b.cyl(0, .24, 1.1, .48, .14, .48, 0x151517, 0, 0, Math.PI / 2); for (const x of [-.56, .56]) b.cyl(x, .24, -.8, .48, .16, .48, 0x151517, 0, 0, Math.PI / 2);
    g.box(0, .75, 1.4, .2, .2, .04, 0xfff1c0); for (const x of [-.52, .52]) g.box(x, .72, -1.24, .14, .14, .03, 0xe01b12);
    n.add(GEO.quad, 0, .55, -1.235, .8, .3, 1, 0xffffff, 0, Math.PI, 0, signUV(21)); } },
  taxi: { hl: 2.1, hw: .9, v: 17, build(b, g, n) {
    b.box(0, .62, 0, 1.72, .5, 4.1, 0x17181b); b.ball(0, .72, 1.5, 1.7, .5, 1.3, 0x17181b); b.ball(0, .72, -1.5, 1.7, .5, 1.3, 0x17181b);
    b.box(0, 1.12, -.15, 1.5, .55, 1.95, 0x263a44); b.box(0, 1.42, -.15, 1.44, .12, 1.75, 0xffc21a); for (const z of [-1.05, -.15, .78]) b.box(0, 1.12, z, 1.53, .55, .09, 0xffc21a);
    b.box(0, .45, 2.08, 1.6, .14, .1, STEEL); b.box(0, .45, -2.08, 1.6, .14, .1, STEEL); b.box(0, .7, 2.06, .8, .2, .06, STEEL);
    wheels4(b, .8, 1.3, -1.3, .33); lamps(g, .62, .72, 2.1, -2.08); n.add(GEO.quad, 0, 1.6, -.1, .8, .26, 1, 0xffffff, 0, Math.PI, 0, signUV(23)).add(GEO.quad, 0, 1.6, -.08, .8, .26, 1, 0xffffff, 0, 0, 0, signUV(23)); } },
  ytaxi: { hl: 2.1, hw: .9, v: 16, build(b, g, n) { // the round old Kolkata cab
    const Y = 0xffc414; b.box(0, .66, 0, 1.7, .5, 4, Y); b.ball(0, .8, 1.35, 1.66, .72, 1.7, Y); b.ball(0, .78, -1.45, 1.66, .7, 1.5, Y); b.box(0, .62, 0, 1.74, .1, 3.7, 0x1f3b99); b.box(0, 1.2, -.15, 1.46, .55, 1.9, 0x263a44); b.ball(0, 1.42, -.15, 1.62, .55, 2.2, Y); for (const z of [-1, -.1, .78]) b.box(0, 1.2, z, 1.5, .55, .1, Y);
    b.box(0, .42, 2.02, 1.6, .15, .12, STEEL); b.box(0, .42, -2.05, 1.6, .15, .12, STEEL); b.cyl(0, .72, 2.1, .7, .1, .4, STEEL, Math.PI / 2); wheels4(b, .8, 1.25, -1.25, .33); lamps(g, .6, .8, 2.12, -2.08); for (const o of [0, 1]) n.add(GEO.quad, 0, 1.82, -.1 - o * .02, .8, .26, 1, 0xffffff, 0, o * Math.PI, 0, signUV(23)); } },
  tram: { hl: 6.2, hw: 1.2, v: 10, build(b, g, n) {
    for (const z of [-3.15, 3.15]) { b.box(0, 1.5, z, 2.36, 2.2, 5.9, 0x2f6fb5); b.box(0, 1.15, z, 2.4, .3, 5.92, 0xf4efe0); b.box(0, 2.05, z, 2.4, .8, 5.4, 0xffd98a); for (let k = -2.4; k <= 2.4; k += 1.2) b.box(0, 2.05, z + k, 2.43, .84, .16, 0x2f6fb5); b.box(0, 2.72, z, 2.3, .26, 5.8, 0xf4efe0); b.box(0, .35, z, 1.8, .4, 4.6, 0x222222); }
    b.box(0, 1.5, 0, 1.6, 1.9, .5, 0x222222); b.rod([0, 2.8, -3], [0, 5.6, -5], .05, 0x333333); lamps(g, .8, .9, 6.13, -6.13); n.add(GEO.quad, 0, 2.05, -6.13, 1.9, .75, 1, 0xffffff, 0, Math.PI, 0, signUV(22)).add(GEO.quad, 0, 2.05, 6.13, 1.9, .75, 1, 0xffffff, 0, 0, 0, signUV(22)); } },
  car: { hl: 1.9, hw: .86, v: 19, build(b, g) {
    b.box(0, .65, 0, 1.66, .55, 3.7, 0xf0f1f3); b.box(0, 1.15, -.3, 1.46, .56, 2.1, 0x25333c); b.box(0, 1.45, -.35, 1.4, .1, 1.8, 0xf0f1f3); b.box(0, .92, 1.25, 1.55, .12, 1.1, 0xf0f1f3, .1);
    b.box(0, .42, 0, 1.7, .12, 3.75, 0x2a2b2e); wheels4(b, .76, 1.15, -1.15, .31); lamps(g, .62, .76, 1.87, -1.87); } },
  bus: { hl: 4.6, hw: 1.25, v: 12, build(b, g, n) {
    b.box(0, 1.6, 0, 2.46, 2.3, 9.1, 0xd1261d); b.box(0, 2.05, 0, 2.5, .8, 8.6, 0x22323b); b.box(0, 1.35, 0, 2.5, .16, 9.12, 0xffe9b0); b.box(0, 2.78, 0, 2.4, .12, 9, 0xf2efe6);
    for (let z = -3.9; z < 4.4; z += 1.12) b.box(0, 2.05, z, 2.53, .82, .12, 0xd1261d);
    b.box(0, 1.95, 4.56, 2.1, 1.1, .04, 0x8fb7c6); b.box(0, 2, -4.56, 1.9, .8, .04, 0x22323b); b.box(0, .5, 0, 2.3, .3, 8.8, 0x222222);
    wheels4(b, 1.1, 2.9, -2.7, .5); lamps(g, .95, .85, 4.58, -4.58); n.add(GEO.quad, 0, 1.12, -4.58, 1.9, .5, 1, 0xffffff, 0, Math.PI, 0, signUV(21)).add(GEO.quad, 0, 2.66, 4.59, 1.6, .34, 1, 0xffffff, 0, 0, 0, signUV(22)); } },
  truck: { hl: 3.9, hw: 1.22, v: 12.5, build(b, g, n) {
    b.box(0, 1.55, 2.75, 2.3, 1.9, 1.9, 0xf07b12); b.box(0, 2.62, 2.75, 2.42, .34, 2.1, 0xc81d25); b.box(0, 1.9, 3.72, 2, .75, .04, 0x8fb7c6); b.box(0, 1.05, 3.74, 1.5, .5, .06, 0x1d1d1f);
    for (let i = 0; i < 7; i++) b.add(GEO.cone, -1.05 + i * .35, 2.98, 3.5, .3, .4, .1, i % 2 ? 0xffd21f : 0x0c9a8d);
    b.box(0, 1, -1, 2.3, .16, 5.7, 0x333333); b.box(0, 1.8, -1, 2.4, 1.5, 5.6, 0x0c7c74); b.box(0, 2.6, -1, 2.46, .16, 5.7, 0xffc21a); b.box(0, 1.2, -1, 2.46, .14, 5.7, 0xffc21a);
    for (let z = -3.3; z < 1.7; z += .95) for (const x of [-1.21, 1.21]) { b.ball(x, 1.9, z, .06, .6, .6, 0xc81d25); b.ball(x * 1.01, 1.9, z, .06, .3, .3, 0xffe27a); }
    b.add(GEO.blob, .3, 2.7, -.2, 1.8, 1, 2, 0xb59a63); b.add(GEO.blob, -.3, 2.7, -2.1, 1.8, 1.1, 2, 0xc7ab72);
    b.box(0, 1.8, -3.82, 2.38, 1.5, .05, 0xc81d25); for (const x of [-.85, .85]) { b.cyl(x, 2.25, -3.86, .42, .04, .42, 0xffe27a, Math.PI / 2); b.cyl(x, 2.25, -3.88, .2, .04, .2, 0x0c7c74, Math.PI / 2); }
    wheels4(b, 1.05, 2.6, -2.5, .5); wheels4(b, 1.05, -1.4, -1.4, .5); lamps(g, .95, .95, 3.78, -3.86); n.add(GEO.quad, 0, 1.6, -3.87, 2, .72, 1, 0xffffff, 0, Math.PI, 0, signUV(20)); } },
  cow: { hl: 1, hw: .5, v: 0, build(b) {
    const c = 0xf1e9dc, d = 0xb98e63; b.add(GEO.ball, 0, 1.05, -.1, .72, .74, 1.7, c); b.ball(0, 1.42, .35, .4, .4, .5, c); b.ball(.12, 1.1, -.45, .55, .5, .6, d);
    for (const x of [-.22, .22]) for (const z of [.4, -.6]) { b.cyl(x, .4, z, .15, .8, .15, c); b.cyl(x, .05, z, .17, .1, .17, 0x3b2d24); }
    b.rod([0, 1.25, .55], [0, 1.5, .95], .17, c, GEO.cyl); b.ball(0, 1.55, 1.1, .32, .34, .56, c); b.ball(0, 1.46, 1.34, .24, .2, .2, 0xd6a08c);
    for (const x of [-1, 1]) { b.rod([x * .1, 1.7, .98], [x * .24, 1.95, 1.02], .035, 0x4a3a2c); b.ball(x * .24, 1.6, .95, .26, .1, .12, d); b.ball(x * .14, 1.6, 1.24, .05, .06, .05, 0x111111); }
    b.rod([0, 1.2, -.92], [.05, .6, -1.08], .03, d); b.ball(.05, .55, -1.08, .1, .2, .1, 0x3b2d24); b.add(GEO.ring, 0, 1.38, .72, .5, .5, 1.4, 0xf26b1d, -.9); } },
  cart: { hl: 1.1, hw: .75, v: 1.5, build(b) {
    b.box(0, .85, 0, 1.4, .1, 2.1, 0x8a5a2e); b.box(0, .95, 0, 1.44, .16, 2.14, 0x1f7ac2); for (const x of [-.7, .7]) for (const z of [-.7, .7]) { b.add(GEO.ring, x, .4, z, .74, .74, 1, 0x222222, 0, Math.PI / 2); }
    for (let i = 0; i < 26; i++) b.add(GEO.blob, (i % 5 - 2) * .25, 1.08 + (i > 14 ? .13 : 0), ((i / 5 | 0) - 2) * .36, .24, .24, .24, [0xf26b1d, 0xffc21a, 0x3da63d][i % 3]);
    for (const z of [-.9, .9]) b.cyl(0, 1.6, z, .05, 1.4, .05, 0x5a3b28); b.box(-.42, 2.3, 0, .95, .04, 2.3, 0xe2231a, 0, 0, .3); b.box(.42, 2.3, 0, .95, .04, 2.3, 0xfff3d6, 0, 0, -.3);
    b.add(GEO.cap, 0, .95, -1.35, .4, .45, .3, 0x3f6fb5); b.ball(0, 1.55, -1.35, .25, .28, .25, 0x8d5a3a); } }
};

/* ---- pickups ---- */
const PICKUPS = {
  chai: { label: 'Cutting chai: nitro up', c: 0xffa63d, build: b => b.cyl(0, 0, 0, .42, .62, .42, 0xc77a3a).cyl(0, .3, 0, .46, .1, .46, 0xf2dcc0).cyl(0, -.28, 0, .46, .1, .46, 0xf2dcc0) },
  samosa: { label: 'Samosa: health up', c: 0x7be05a, build: b => b.add(GEO.tetra, 0, 0, 0, 1, .8, 1, 0xd9983f).add(GEO.tetra, 0, -.33, 0, 1.08, .14, 1.08, 0xb87527) },
  bat: { label: 'Cricket bat! Punch to swing it', c: 0xffffff, build: b => b.box(0, .12, 0, .26, .85, .1, 0xe0b069, 0, 0, .5).cyl(-.26, -.42, 0, .09, .4, .09, 0x222222, 0, 0, .5).box(.05, .2, 0, .27, .1, .11, 0xc81d25, 0, 0, .5) },
  chappal: { label: 'Chappal x3', c: 0x5fc8ff, build: b => b.add(GEO.cap, 0, 0, 0, .34, .42, .1, 0xf3f3f3, 0, 0, .3).box(-.03, .1, .07, .06, .34, .05, 0x1f4fd1, 0, 0, .75).box(-.03, .1, .07, .06, .34, .05, 0x1f4fd1, 0, 0, -.2) },
  bomb: { label: 'Sutli bomb x2', c: 0xff5a4a, build: b => { b.ball(0, 0, 0, .62, .62, .62, 0x1d7a3e); for (let i = 0; i < 4; i++) b.add(GEO.ring, 0, 0, 0, .62, .62, .7, 0x2fa557, i * .8, i * 1.1); b.rod([0, .28, 0], [.12, .52, 0], .03, 0xe9d9a8); } },
  coin: { label: '', c: 0, build: b => b.cyl(0, 0, 0, .55, .09, .55, 0xffc21a, Math.PI / 2).cyl(0, 0, 0, .4, .11, .4, 0xffe27a, Math.PI / 2) },
  parcel: { label: '', c: 0xffd43b, build: b => b.box(0, .1, 0, .8, .62, .7, 0xc98d4e).box(0, .1, 0, .82, .64, .13, 0xffd43b).box(0, .1, 0, .13, .64, .72, 0xffd43b) }
};
function makePickup(type) {
  const g = new THREE.Group(), d = PICKUPS[type], b = new Builder(); d.build(b); g.add(mesh(b, type === 'coin' ? MAT.glow : MAT.paint));
  if (d.c) g.add(mesh(new Builder().add(GEO.ring, 0, 0, 0, 1.35, 1.35, .8, d.c), MAT.glow, false));
  return g;
}
