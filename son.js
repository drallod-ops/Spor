// Bruitages et musique fabriqués en direct : aucun fichier audio.
let ctx, bruits, zik, minuteur, prochaine = 0, pasZik = 0;
export const reglages = { musique: true, bruits: true };
let niveau = 1;
export const ambiance = n => { niveau = n; };

// iOS n'autorise le son qu'après un toucher, et le coupe quand on quitte l'appli.
export function reveiller() {
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  if (!ctx) {
    ctx = new AC();
    bruits = ctx.createGain(); zik = ctx.createGain();
    bruits.connect(ctx.destination);
    const echo = ctx.createDelay(1), retour = ctx.createGain();
    echo.delayTime.value = 0.36; retour.gain.value = 0.35;
    zik.connect(ctx.destination); zik.connect(echo); echo.connect(retour); retour.connect(echo); retour.connect(ctx.destination);
    regler();
    minuteur = setInterval(composer, 200);
  }
  if (ctx.state !== 'running') ctx.resume().catch(() => {});
}
export const endormir = () => { if (ctx?.state === 'running') ctx.suspend().catch(() => {}); };
export function regler() { if (ctx) { bruits.gain.value = reglages.bruits ? 0.5 : 0; zik.gain.value = reglages.musique ? 0.16 : 0; } }

function note(sortie, f1, f2, duree, vol, type = 'sine', quand = ctx.currentTime) {
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type;
  o.frequency.setValueAtTime(f1, quand);
  o.frequency.exponentialRampToValueAtTime(Math.max(20, f2), quand + duree);
  g.gain.setValueAtTime(0.0001, quand);
  g.gain.exponentialRampToValueAtTime(vol, quand + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, quand + duree);
  o.connect(g).connect(sortie); o.start(quand); o.stop(quand + duree + 0.02);
}
function souffle(duree, vol, f1, f2) {
  const n = ctx.sampleRate * duree | 0, b = ctx.createBuffer(1, n, ctx.sampleRate), d = b.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
  const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(), t = ctx.currentTime;
  s.buffer = b; f.type = 'bandpass'; f.Q.value = 1.2; g.gain.value = vol;
  f.frequency.setValueAtTime(f1, t); f.frequency.exponentialRampToValueAtTime(f2, t + duree);
  s.connect(f).connect(g).connect(bruits); s.start();
}
const suite = (notes, ecart, duree, vol, type) => notes.forEach((f, i) => note(bruits, f, f, duree, vol, type, ctx.currentTime + i * ecart));

let gamme = 0, dernier = 0;
const SONS = {
  miam() { // la note monte quand on enchaîne
    gamme = ctx.currentTime - dernier < 1.2 ? Math.min(gamme + 1, 11) : 0; dernier = ctx.currentTime;
    const f = 330 * 2 ** ([0, 2, 4, 7, 9][gamme % 5] / 12 + Math.floor(gamme / 5)); note(bruits, f * 0.7, f * 1.25, 0.11, 0.35);
  },
  gobe() { note(bruits, 420, 110, 0.2, 0.6); note(bruits, 160, 620, 0.12, 0.35, 'sine', ctx.currentTime + 0.17); },
  bond() { souffle(0.28, 0.6, 500, 2200); note(bruits, 180, 520, 0.18, 0.3); },
  mal() { note(bruits, 300, 90, 0.25, 0.6, 'triangle'); souffle(0.12, 0.6, 900, 300); },
  touche() { note(bruits, 240, 130, 0.1, 0.4, 'triangle'); },
  bloque() { note(bruits, 1300, 900, 0.12, 0.25, 'triangle'); },
  pop() { note(bruits, 200, 900, 0.1, 0.5); souffle(0.18, 0.5, 1600, 500); },
  zap() { for (let i = 0; i < 5; i++) note(bruits, 900 + Math.random() * 1200, 200, 0.07, 0.16, 'sawtooth', ctx.currentTime + i * 0.045); },
  pouet() { note(bruits, 230, 120, 0.32, 0.28, 'sawtooth'); },
  alerte() { suite([520, 390], 0.12, 0.12, 0.35, 'triangle'); },
  soin() { suite([660, 880], 0.08, 0.16, 0.25); },
  trouve() { suite([523, 659, 784, 1047, 1319], 0.08, 0.3, 0.3, 'triangle'); },
  niveau() { suite([392, 523, 659, 784, 1047, 784, 1047, 1319], 0.1, 0.35, 0.35, 'triangle'); },
  mort() { suite([440, 370, 311, 220], 0.17, 0.35, 0.4, 'triangle'); },
  chant() { [[392, 523], [523, 659], [659, 880]].forEach(([a, b], i) => note(bruits, a, b, 0.34, 0.4, 'sine', ctx.currentTime + i * 0.26)); [[784, 988], [988, 784]].forEach(([a, b], i) => note(bruits, a, b, 0.3, 0.14, 'sine', ctx.currentTime + 1.15 + i * 0.24)); },
  danse() { suite([523, 659, 784, 659, 880, 784, 1047, 1319], 0.24, 0.32, 0.3, 'triangle'); },
  geste0() { suite([523, 659], 0.12, 0.28, 0.4); },
  geste1() { suite([392, 494, 392], 0.09, 0.14, 0.4, 'triangle'); },
  geste2() { suite([784, 1047], 0.05, 0.4, 0.3, 'triangle'); },
  parfait() { suite([659, 988, 1319], 0.05, 0.2, 0.35, 'triangle'); },
  rate() { suite([300, 220], 0.1, 0.18, 0.4, 'triangle'); },
  frappe() { note(bruits, 320, 80, 0.14, 0.6, 'triangle'); souffle(0.1, 0.5, 1400, 400); },
  cri() { note(bruits, 150, 420, 0.25, 0.4, 'sawtooth'); note(bruits, 420, 130, 0.5, 0.45, 'sawtooth', ctx.currentTime + 0.22); },
  secoue() { for (let i = 0; i < 3; i++) setTimeout(() => souffle(0.12, 0.35, 2600, 1200), i * 90); },
  dodo() { suite([523, 440, 392, 330], 0.4, 0.6, 0.25); },
  releve() { suite([330, 247, 392, 523], 0.09, 0.2, 0.4, 'triangle'); },
  clic() { note(bruits, 500, 760, 0.07, 0.3); },
  pose() { note(bruits, 260, 640, 0.1, 0.4); },
  ote() { note(bruits, 640, 240, 0.12, 0.35); },
};
export function jouer(nom) { if (ctx?.state === 'running' && reglages.bruits) SONS[nom]?.(); }

// Petite musique au hasard sur une gamme douce, un peu plus claire à chaque taille
function composer() {
  if (ctx.state !== 'running' || !reglages.musique) { prochaine = 0; return; }
  if (prochaine < ctx.currentTime) prochaine = ctx.currentTime + 0.1;
  while (prochaine < ctx.currentTime + 0.5) {
    const base = 130.8 * 2 ** ([0, 2, 3, 5, 7][niveau - 1] / 12), accord = [0, 9, 5, 7][Math.floor(pasZik / 16) % 4];
    const f = d => base * 2 ** (d / 12);
    if (pasZik % 16 === 0) for (const d of [0, 7, 12]) note(zik, f(accord + d), f(accord + d), 4.6, 0.22, 'sine', prochaine);
    if (pasZik % 8 === 0) note(zik, f(accord - 12), f(accord - 12), 1.4, 0.5, 'triangle', prochaine);
    if (Math.random() < (pasZik % 2 ? 0.3 : 0.62)) { const d = [12, 14, 16, 19, 21, 24, 26, 28][Math.random() * 8 | 0]; note(zik, f(d), f(d), 0.7, 0.38, 'triangle', prochaine); }
    pasZik++; prochaine += 0.29;
  }
}
