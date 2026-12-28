// La mer de la phase cellule : un récif vu de haut, peint une fois, puis animé par la carte graphique
// (profondeur, reflets de lumière, rayons, plancton). Plus on grandit, plus l'eau s'éclaircit.
import { des, ovale, rond, ton } from './dessin.js';
import { pinceau } from './gl.js';

const TAU = Math.PI * 2, { sin, cos, max, min, abs, PI, sqrt, floor, hypot } = Math;
const vec = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255);
const toile = n => Object.assign(document.createElement('canvas'), { width: n, height: n });

// Une eau par niveau : haut, bas, couleur que prend le récif, lumière, netteté du fond, force des rayons
const EAUX = [
  { haut: '#3c3bab', bas: '#17133f', fond: '#6f74ff', lum: '#8fb4ff', net: 0.36, rais: 0.55, vif: 1 },
  { haut: '#2f60c4', bas: '#152666', fond: '#6fa0ff', lum: '#9fd0ff', net: 0.4, rais: 0.8, vif: 0.7 },
  { haut: '#1f8dcb', bas: '#113b82', fond: '#7fc4ff', lum: '#b8ecff', net: 0.42, rais: 0.95, vif: 0.35 },
  { haut: '#2ba6d8', bas: '#0f5a9c', fond: '#8cd0ff', lum: '#d2fff6', net: 0.45, rais: 1.05, vif: 0.12 },
  { haut: '#62dce4', bas: '#2a98cc', fond: '#c4f2ff', lum: '#fff4d2', net: 0.46, rais: 1.1, vif: 0 },
];

const PLEIN = `#version 300 es
void main(){ vec2 p=vec2(gl_VertexID==1?3.:-1., gl_VertexID==2?3.:-1.); gl_Position=vec4(p,0.,1.); }`;
const EAU = `#version 300 es
precision highp float; uniform vec2 u_ecran, u_a, u_b, u_c; uniform float u_dpr, u_t, u_tuile, u_flou, u_net, u_rais, u_vif, u_caust, u_surf; uniform vec3 u_haut, u_bas, u_fond, u_lum;
uniform sampler2D u_recif, u_algues, u_eclats; out vec4 o;
float h(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
vec3 plancton(vec2 x, float pas, float t){ vec2 g=floor(x/pas), f=fract(x/pas)-.5; float v=h(g), w=h(g+7.3), z=h(g+3.1); if(v<.55) return vec3(0.); vec2 q=(f-(vec2(w,z)-.5)*.7)*pas; q.y+=sin(t*.8+v*40.)*3.; float d=length(q), r=.7+2.*z*z;
 float s=(.45+.55*sin(t*(1.+w)+v*60.)); vec3 c=mix(u_lum,mix(vec3(.35,1.,.95),vec3(1.,.5,.9),step(.6,w)),u_vif); return c*(smoothstep(r+.8,r-.5,d)*(.16+.5*u_vif*s)+u_vif*s*.2*exp(-d*d/(r*r*14.))); }
void main(){ vec2 s=vec2(gl_FragCoord.x/u_dpr,u_ecran.y-gl_FragCoord.y/u_dpr), p=s-u_ecran*.5; float y=s.y/u_ecran.y;
 vec2 ond=vec2(sin(s.y*.013+u_t*.7)+sin(s.y*.031-u_t*.45)*.4,cos(s.x*.011+u_t*.6))*.0032;
 vec2 ua=p/u_tuile+u_a+ond, ub=p/(u_tuile*1.45)+u_b+ond*2.2;
 vec3 A=texture(u_recif,ua,u_flou).rgb; vec4 B=texture(u_algues,ub,u_flou*.7); A*=1.-.5*texture(u_algues,ub-vec2(.018,.03),u_flou+1.4).a;
 vec2 uc=ua*2.7; float ca=min(texture(u_eclats,uc+u_t*vec2(.016,.011)).r,texture(u_eclats,uc*1.19-u_t*vec2(.013,-.015)+.37).r); ca=ca*ca*1.6;
 float haut=smoothstep(1.15,-.15,y+p.x/u_ecran.x*.35); vec3 eau=mix(u_bas,u_haut,haut);
 vec3 teinte=u_fond*(.62+.75*haut); vec3 c=mix(eau,A*teinte*1.25,u_net); c+=u_lum*A*ca*u_caust*(.4+haut);
 vec3 bc=B.a>.01?B.rgb/B.a:vec3(0.); c=mix(c,mix(eau*.72,bc*teinte,u_net*.75)+u_lum*bc*ca*u_caust*.3,B.a*.92);
 c+=u_vif*.55*(smoothstep(.62,.98,max(A.r,A.b))*A*vec3(.7,.55,1.))*(1.-B.a)*(.65+.35*sin(u_t*.9+ua.x*20.));
 vec2 q=s-vec2(u_ecran.x*.24,-u_ecran.y*.9); float a=atan(q.x,q.y); float r=texture(u_eclats,vec2(a*.42+u_t*.004,.21),3.2).r*texture(u_eclats,vec2(a*.83-u_t*.007,.67),2.4).r;
 c+=u_lum*smoothstep(.05,.42,r)*u_rais*.34*max(0.,1.05-y*.95);
 c+=plancton(s+u_c,58.,u_t)+plancton(s+u_c*1.45+31.,97.,u_t*.8)*1.2;
 c+=u_haut*.16*exp(-dot(p,p)/(u_ecran.y*u_ecran.y*.16));
 vec2 k=p/u_ecran; c*=1.-.62*smoothstep(.32,.8,length(k*vec2(1.,.92)));
 if(u_surf>-9999.){ float d=(s.y-u_surf-sin(s.x*.02+u_t*1.6)*5.-sin(s.x*.047-u_t*2.1)*3.)/u_ecran.y; float v=texture(u_eclats,vec2(s.x*.0016+u_t*.02+u_c.x*.0012,(s.y-u_surf)*.004-u_t*.03)).r;
  c+=vec3(1.,.96,.82)*exp(-max(d,0.)*2.6)*(.5+.5*v+.4*smoothstep(.05,.4,r)); c=mix(c,mix(vec3(1.,.99,.93),vec3(.72,.92,1.),smoothstep(0.,-.5,d)),smoothstep(.02,-.02,d)); c+=smoothstep(.02,.0,abs(d))*.35; }
 o=vec4(c+(h(gl_FragCoord.xy)-.5)/160.,1.); }`;

// ───────────── Peinture du récif, vu de haut ─────────────
const N = 1024;
const TEINTES = ['#ff7f8f', '#ffa35c', '#ffd36b', '#a878ff', '#e65fb5', '#37cfc0', '#9fd95c', '#ffe3bd', '#5b8cff', '#ff6f6b'];
const tache = (c, r, h, bosses = 9, creux = 0.24) => { const P = [], d = h() * 9; for (let i = 0; i < bosses; i++) P.push([i / bosses * TAU + d, r * (1 - creux * h())]); c.beginPath(); P.forEach(([a, R], i) => { const [b, Q] = P[(i + 1) % bosses], x = cos(a) * R, y = sin(a) * R, X = cos(b) * Q, Y = sin(b) * Q; if (!i) c.moveTo((x + X) / 2, (y + Y) / 2); const [e, S] = P[(i + 2) % bosses]; c.quadraticCurveTo(X, Y, (X + cos(e) * S) / 2, (Y + sin(e) * S) / 2); }); c.closePath(); };
const bombe = (c, r, coul) => { const g = c.createRadialGradient(-r * 0.4, -r * 0.45, r * 0.05, 0, 0, r * 1.1); g.addColorStop(0, ton(coul, 0.75)); g.addColorStop(0.4, coul); g.addColorStop(1, ton(coul, -0.8)); return g; };
const ombre = (c, r, k = 1) => { c.save(); c.translate(r * 0.16, r * 0.24); const g = c.createRadialGradient(0, 0, r * 0.5, 0, 0, r * 1.25); g.addColorStop(0, `rgba(18,8,50,${0.62 * k})`); g.addColorStop(1, 'rgba(18,8,50,0)'); c.fillStyle = g; rond(c, 0, 0, r * 1.25); c.fill(); c.restore(); };
const CORAUX = {
  cerveau(c, r, coul, h) {
    ombre(c, r); c.fillStyle = bombe(c, r, coul); tache(c, r * 1.04, h, 11, 0.09); c.fill(); c.save(); c.clip(); c.lineCap = 'round';
    for (let R = 0.12; R < 1.05; R += 0.135) { const n = 5 + floor(h() * 4), d = h() * 9; for (const [dx, coul2, a, w] of [[0.018, -0.9, 0.55, 0.055], [-0.02, 0.8, 0.5, 0.03]]) { c.strokeStyle = ton(coul, coul2); c.globalAlpha = a; c.lineWidth = r * w; c.beginPath(); for (let i = 0; i <= 60; i++) { const b = i / 60 * TAU, q = r * (R + 0.045 * sin(b * n + d) + 0.02 * sin(b * n * 2.3)); c.lineTo(cos(b) * q + dx * r, sin(b) * q + dx * r); } c.stroke(); } }
    c.restore();
  },
  table(c, r, coul, h) {
    ombre(c, r, 1.15); const n = 9 + floor(h() * 5), d = h() * 9;
    [[1, -0.55], [0.93, 0], [0.72, 0.28], [0.5, -0.15], [0.3, 0.45]].forEach(([k, t], j) => { c.fillStyle = j === 1 ? bombe(c, r, coul) : ton(coul, t); c.globalAlpha = j === 1 ? 1 : 0.75; c.beginPath(); for (let i = 0; i <= 90; i++) { const a = i / 90 * TAU, R = r * k * (0.88 + 0.12 * abs(sin(a * n / 2 + d + j * 0.6))); c.lineTo(cos(a) * R - j * r * 0.012, sin(a) * R - j * r * 0.018); } c.fill(); });
    c.globalAlpha = 0.35; c.strokeStyle = ton(coul, 0.8); c.lineWidth = r * 0.018; for (let i = 0; i < n * 3; i++) { const a = i / n / 3 * TAU + d; c.beginPath(); c.moveTo(cos(a) * r * 0.2, sin(a) * r * 0.2); c.lineTo(cos(a) * r * 0.86, sin(a) * r * 0.86); c.stroke(); } c.globalAlpha = 1;
  },
  tubes(c, r, coul, h) {
    ombre(c, r * 0.95); const T = Array.from({ length: 6 + floor(h() * 5) }, () => { const a = h() * TAU, d = sqrt(h()) * r * 0.7; return [cos(a) * d, sin(a) * d, r * (0.2 + 0.16 * h())]; }).sort((a, b) => a[1] - b[1]);
    for (const [x, y, q] of T) { c.save(); c.translate(x, y); c.fillStyle = ton(coul, -0.7); rond(c, q * 0.18, q * 0.28, q * 1.08); c.fill(); c.fillStyle = bombe(c, q, coul); rond(c, 0, 0, q); c.fill(); c.fillStyle = ton(coul, -0.95); rond(c, q * 0.04, q * 0.05, q * 0.56); c.fill(); c.strokeStyle = ton(coul, 0.75); c.lineWidth = q * 0.16; c.beginPath(); c.arc(0, 0, q * 0.76, 2.6, 5.4); c.stroke(); c.restore(); }
  },
  branches(c, r, coul, h) {
    const L = [], n = 7 + floor(h() * 3), d = h() * 9; const pousse = (x, y, a, l, w, k) => { const X = x + cos(a) * l, Y = y + sin(a) * l; L.push([x, y, X, Y, w, k]); if (k < 3) for (const s of [-1, 1]) if (h() < 0.92) pousse(X, Y, a + s * (0.35 + 0.3 * h()), l * (0.62 + 0.2 * h()), w * 0.68, k + 1); };
    for (let i = 0; i < n; i++) pousse(0, 0, i / n * TAU + d + h() * 0.3, r * 0.34, r * 0.17, 0);
    c.lineCap = 'round'; for (const [dx, dy, t, plus] of [[r * 0.12, r * 0.18, null, r * 0.05], [0, 0, -0.75, r * 0.045], [0, 0, 0, 0], [-r * 0.012, -r * 0.018, 0.5, -r * 0.05]]) { for (const [x, y, X, Y, w, k] of L) { if (w + plus < 1) continue; c.strokeStyle = t === null ? 'rgba(18,8,50,.32)' : ton(coul, t + (t > -0.5 ? k * 0.14 : 0)); c.lineWidth = w + plus; c.beginPath(); c.moveTo(x + dx, y + dy); c.lineTo(X + dx, Y + dy); c.stroke(); } }
    c.fillStyle = ton(coul, 0.85); for (const [, , X, Y, w, k] of L) if (k === 3) { rond(c, X, Y, w * 0.62); c.fill(); }
  },
  anemone(c, r, coul, h) {
    ombre(c, r); c.lineCap = 'round'; const T = Array.from({ length: 52 }, () => { const a = h() * TAU; return [a, r * (0.62 + 0.42 * h()), (h() - 0.5) * 1.1]; });
    for (const [a, l, q] of T) for (const [w, t] of [[0.105, -0.8], [0.07, 0.05]]) { c.strokeStyle = ton(coul, t); c.lineWidth = r * w; c.beginPath(); c.moveTo(cos(a) * r * 0.18, sin(a) * r * 0.18); c.quadraticCurveTo(cos(a) * l * 0.6, sin(a) * l * 0.6, cos(a + q * 0.5) * l, sin(a + q * 0.5) * l); c.stroke(); }
    for (const [a, l, q] of T) { c.fillStyle = ton(coul, 0.85); rond(c, cos(a + q * 0.5) * l, sin(a + q * 0.5) * l, r * 0.055); c.fill(); }
    c.fillStyle = bombe(c, r * 0.26, ton(coul, 0.35)); rond(c, 0, 0, r * 0.24); c.fill(); c.fillStyle = ton(coul, -0.8); ovale(c, 0, 0, r * 0.1, r * 0.05); c.fill();
  },
  touffe(c, r, coul, h) {
    ombre(c, r * 0.8, 0.8); const n = 16 + floor(h() * 8), F = Array.from({ length: n }, (_, i) => [i * 2.4 + h(), r * (1.05 - 0.6 * i / n), (h() - 0.5) * 0.9, i / n]);
    for (const [a, l, q, k] of F) { const X = cos(a + q) * l, Y = sin(a + q) * l, mx = cos(a) * l * 0.55, my = sin(a) * l * 0.55, w = l * 0.15, nx = -sin(a) * w, ny = cos(a) * w; c.fillStyle = ton(coul, -0.6 + k * 0.95 - (cos(a) + sin(a)) * 0.16); c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(mx + nx, my + ny, X, Y); c.quadraticCurveTo(mx - nx, my - ny, 0, 0); c.fill(); c.strokeStyle = ton(coul, 0.45); c.globalAlpha = 0.4; c.lineWidth = r * 0.014; c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(mx, my, X, Y); c.stroke(); c.globalAlpha = 1; }
  },
  oursin(c, r, coul, h) { ombre(c, r * 0.8, 0.8); c.lineCap = 'round'; for (let i = 0; i < 40; i++) { const a = h() * TAU, l = r * (0.7 + 0.35 * h()); c.strokeStyle = i % 3 ? '#2d1c56' : '#8f77d8'; c.lineWidth = r * 0.055; c.beginPath(); c.moveTo(0, 0); c.lineTo(cos(a) * l, sin(a) * l); c.stroke(); } c.fillStyle = bombe(c, r * 0.5, '#4a357f'); rond(c, 0, 0, r * 0.48); c.fill(); },
  etoile(c, r, coul, h) { const d = h() * 9; ombre(c, r * 0.75, 0.7); for (const [k, t] of [[1, -0.7], [0.88, 0.1], [0.45, 0.55]]) { c.fillStyle = ton(coul, t); c.beginPath(); for (let i = 0; i < 60; i++) { const a = i / 60 * TAU, R = r * k * (0.36 + 0.64 * abs(cos(a * 2.5)) ** 1.6); c.lineTo(cos(a + d) * R, sin(a + d) * R); } c.fill(); } c.fillStyle = ton(coul, 0.9); for (let i = 0; i < 5; i++) for (const q of [0.3, 0.52, 0.72]) { const a = i / 5 * TAU + d; rond(c, cos(a) * r * q, sin(a) * r * q, r * 0.04); c.fill(); } },
};
/** Pose un élément sur une toile qui se répète : ce qui dépasse d'un bord revient de l'autre côté. */
const poser = (c, n, x, y, r, graine, f) => { for (const dx of [-n, 0, n]) for (const dy of [-n, 0, n]) { if (x + dx < -r || x + dx > n + r || y + dy < -r || y + dy > n + r) continue; let i = 0; c.save(); c.translate(x + dx, y + dy); f(() => des(graine, i++, 4)); c.restore(); } };

function peindreRecif() {
  const k = toile(N), c = k.getContext('2d'); let i = 0; const h = () => des(11, i++, 2);
  c.fillStyle = '#cdb489'; c.fillRect(0, 0, N, N);
  for (let n = 0; n < 150; n++) { const r = 20 + h() * 70, q = h(); poser(c, N, h() * N, h() * N, r, n, () => { c.globalAlpha = 0.1; c.fillStyle = q < 0.5 ? '#8a6f63' : '#ffeec2'; ovale(c, 0, 0, r, r * 0.55, q * 6); c.fill(); }); }
  for (let n = 0; n < 34; n++) poser(c, N, h() * N, h() * N, 110, n + 200, z => { c.rotate(0.5 + z() * 0.5); c.lineCap = 'round'; for (let j = 0; j < 7; j++) for (const [d, coul, a] of [[3, '#7a5f5c', 0.3], [0, '#fff2cc', 0.42]]) { c.globalAlpha = a; c.strokeStyle = coul; c.lineWidth = 4; const l = 40 + 45 * sin((j + 1) / 8 * PI); c.beginPath(); for (let q = -l; q <= l; q += 8) c.lineTo(q, j * 16 - 48 + d + sin(q * 0.07 + j) * 4); c.stroke(); } });
  for (let n = 0; n < 260; n++) { const r = 2 + h() * 6; poser(c, N, h() * N, h() * N, r * 2, n + 300, z => { c.fillStyle = 'rgba(30,14,60,.35)'; ovale(c, r * 0.3, r * 0.4, r, r * 0.8); c.fill(); c.fillStyle = bombe(c, r, ['#a99bc9', '#e7d3b0', '#8d7fb4', '#cfa58c'][floor(z() * 4)]); ovale(c, 0, 0, r, r * 0.78, z() * 3); c.fill(); }); }
  // Massifs rocheux
  const massifs = Array.from({ length: 11 }, (_, n) => [h() * N, h() * N, 95 + h() * 115, n + 700]);
  for (const [x, y, r, g] of massifs) poser(c, N, x, y, r * 1.6, g, z => {
    ombre(c, r, 1.1); c.fillStyle = '#4a3b78'; tache(c, r * 1.02, z, 12, 0.34); c.fill(); c.save(); c.clip(); const d = c.createLinearGradient(-r, -r, r, r); d.addColorStop(0, '#9a83c4'); d.addColorStop(0.5, '#5d4a90'); d.addColorStop(1, '#2a1c55'); c.fillStyle = d; c.fillRect(-r * 1.2, -r * 1.2, r * 2.4, r * 2.4);
    for (let j = 0; j < 70; j++) { const a = z() * TAU, q = sqrt(z()) * r, s = r * (0.05 + 0.13 * z()), l = (cos(a) + sin(a)) * q / r; c.save(); c.translate(cos(a) * q, sin(a) * q); c.globalAlpha = 0.34; c.fillStyle = l + z() * 0.8 - 0.4 < 0 ? '#c9b2ea' : '#1f1244'; tache(c, s, z, 7, 0.4); c.fill(); c.restore(); }
    for (let j = 0; j < 46; j++) { const a = z() * TAU, q = sqrt(z()) * r * 0.95; c.globalAlpha = 0.6; c.fillStyle = ['#3fa08c', '#6fc48a', '#2f7f88', '#b46fb0'][floor(z() * 4)]; ovale(c, cos(a) * q, sin(a) * q, r * (0.02 + 0.05 * z()), r * (0.015 + 0.03 * z()), z() * 3); c.fill(); } c.restore();
  });
  // Coraux : serrés sur les massifs, rares sur le sable
  const noms = ['cerveau', 'table', 'tubes', 'branches', 'anemone', 'touffe', 'branches', 'table'], P = [];
  const planter = (x, y, r, nom, coul, g) => { x = (x + N) % N; y = (y + N) % N; for (const [a, b, q] of P) { const dx = abs(a - x), dy = abs(b - y); if (hypot(min(dx, N - dx), min(dy, N - dy)) < (q + r) * 0.74) return; } P.push([x, y, r]); poser(c, N, x, y, r * 1.5, g, z => CORAUX[nom](c, r, coul, z)); };
  massifs.forEach(([x, y, R], m) => { for (let j = 0; j < 15; j++) { const a = h() * TAU, q = sqrt(h()) * R * 0.98, r = 20 + h() ** 1.6 * 46, u = h(); planter(x + cos(a) * q, y + sin(a) * q, r, noms[floor(h() * noms.length)], u < 0.5 ? TEINTES[(m * 3 + floor(h() * 3)) % TEINTES.length] : TEINTES[floor(h() * TEINTES.length)], m * 40 + j + 1000); } });
  for (let j = 0; j < 46; j++) { const u = h(); planter(h() * N, h() * N, 13 + h() * 17, u < 0.3 ? 'etoile' : u < 0.5 ? 'oursin' : u < 0.75 ? 'touffe' : 'tubes', u >= 0.5 && u < 0.75 ? '#3f9f86' : TEINTES[floor(h() * TEINTES.length)], j + 3000); }
  return k;
}
/** Plan intermédiaire : grandes algues et éventails, entre le fond et les nageurs. */
function peindreAlgues() {
  const n = 768, k = toile(n), c = k.getContext('2d'); let i = 0; const h = () => des(23, i++, 6);
  for (const [x, y, r, nom, coul] of [[150, 170, 120, 'touffe', '#2f7fa0'], [520, 120, 86, 'branches', '#a0509f'], [640, 470, 130, 'touffe', '#5a54b8'], [250, 560, 96, 'table', '#7a4f9f'], [420, 380, 70, 'touffe', '#2f8f8f'], [60, 420, 64, 'anemone', '#b0567f']]) poser(c, n, x, y, r * 1.5, floor(h() * 900), z => CORAUX[nom](c, r, coul, z));
  return k;
}
/** Mailles de lumière qui dansent au fond de l'eau. */
function peindreEclats() {
  const n = 256, k = toile(n), c = k.getContext('2d'), d = c.createImageData(n, n), P = Array.from({ length: 26 }, (_, i) => [des(i, 3, 8) * n, des(i, 5, 8) * n]);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { let a = 9e9, b = 9e9; for (const [u, v] of P) { let dx = abs(u - x), dy = abs(v - y); if (dx > n / 2) dx = n - dx; if (dy > n / 2) dy = n - dy; const q = dx * dx + dy * dy; if (q < a) { b = a; a = q; } else if (q < b) b = q; } const v = max(0, 1 - (sqrt(b) - sqrt(a)) / 15), q = (y * n + x) * 4; d.data[q] = d.data[q + 1] = d.data[q + 2] = 255 * (v * v * 0.8 + 0.2 * v); d.data[q + 3] = 255; }
  c.putImageData(d, 0, 0); return k;
}

export function creerMer(ecran) {
  const P = pinceau(ecran); if (!P) return null;
  const { gl } = P, images = [peindreRecif(), peindreAlgues(), peindreEclats()]; let prog, tex, vide, L = 1, H = 1, avant = null; const a = { x: 0, y: 0 }, b = { x: 0.3, y: 0.6 }, k = { x: 0, y: 0 };
  function installer() {
    prog = P.programme(PLEIN, EAU); vide = gl.createVertexArray(); gl.useProgram(prog.p); ['u_recif', 'u_algues', 'u_eclats'].forEach((n, i) => gl.uniform1i(prog.u[n], i));
    tex = images.map(s => { const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, s); gl.generateMipmap(gl.TEXTURE_2D); for (const [n, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.REPEAT], [gl.TEXTURE_WRAP_T, gl.REPEAT]]) gl.texParameteri(gl.TEXTURE_2D, n, v); return t; });
    gl.bindTexture(gl.TEXTURE_2D, P.tex[0]);
  }
  installer(); P.reprises.push(installer);
  return {
    taille(l, h, r) { L = l; H = h; P.taille(l, h, r); },
    /** cam = point du monde au centre ; niveau de 1 à 5, avec virgule pendant les passages ; surface = sa hauteur à l'écran. Rend le chemin parcouru, en pixels. */
    rendre(cam, zoom, niveau, t, surface = -1e5) {
      if (gl.isContextLost()) return k;
      const n = max(0, min(3.999, niveau - 1)), i = floor(n), q = n - i, A = EAUX[i], B = EAUX[i + 1], e = f => A[f] + (B[f] - A[f]) * q, tuile = 760 - n * 75; // plus on est grand, plus le récif paraît petit
      const dx = avant ? (cam.x - avant.x) * zoom : 0, dy = avant ? (cam.y - avant.y) * zoom : 0; avant = { x: cam.x, y: cam.y };
      if (hypot(dx, dy) < 400) { a.x += dx * 0.34 / tuile; a.y += dy * 0.34 / tuile; b.x += dx * 0.6 / tuile / 1.45; b.y += dy * 0.6 / tuile / 1.45; k.x += dx * 0.8; k.y += dy * 0.8; } // au-delà, c'est un saut : le fond ne file pas
      gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, ecran.width, ecran.height); gl.disable(gl.BLEND); gl.useProgram(prog.p); gl.bindVertexArray(vide);
      tex.forEach((x, j) => { gl.activeTexture(gl.TEXTURE0 + j); gl.bindTexture(gl.TEXTURE_2D, x); });
      const u = prog.u, un = (nom, v) => gl.uniform1f(u[nom], v), deux = (nom, x, y) => gl.uniform2f(u[nom], x, y);
      deux('u_ecran', L, H); deux('u_a', a.x % 1, a.y % 1); deux('u_b', b.x % 1, b.y % 1); deux('u_c', k.x % 48000, k.y % 48000); un('u_dpr', ecran.width / L); un('u_t', t % 3000); un('u_tuile', tuile); un('u_flou', 3 - n * 0.3); un('u_net', e('net')); un('u_rais', e('rais')); un('u_vif', e('vif')); un('u_caust', 0.24 + n * 0.13); un('u_surf', surface);
      for (const f of ['haut', 'bas', 'fond', 'lum']) { const x = vec(A[f]), y = vec(B[f]); gl.uniform3f(u[`u_${f}`], x[0] + (y[0] - x[0]) * q, x[1] + (y[1] - x[1]) * q, x[2] + (y[2] - x[2]) * q); }
      gl.drawArrays(gl.TRIANGLES, 0, 3); gl.bindVertexArray(null);
      tex.forEach((_, j) => { gl.activeTexture(gl.TEXTURE0 + j); gl.bindTexture(gl.TEXTURE_2D, P.tex[j]); }); // la terre ferme retrouve ses images
      return k;
    },
  };
}
