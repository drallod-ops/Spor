// Un joueur robot pour les essais : il se promène, mange, parle et se bat à peu près comme quelqu'un.
import * as T from './terre.js';
import { PARADE } from './duel.js';
import { PIECES2, capacite } from './sim.js';

const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const DOIGT = { haut: { x: 0, y: 1 }, bas: { x: 0, y: -1 }, avant: { x: 1, y: 0 }, arriere: { x: -1, y: 0 }, droite: { x: 1, y: 0 }, gauche: { x: -1, y: 0 } };

/** but = 'ami' (gagner les cœurs), 'dur' (faire plier sans cogner) ou 'brute' (taper sur tout le monde) ; adresse = part de gestes réussis. */
export function robot(but = 'ami', adresse = 0.85, alea = Math.random) {
  const r = { but, geste: null, tGeste: 0, dernier: null, cible: null, tCible: 0, bloque: 0, evite: new Map(), cote: 1, jours: 0 };
  const faire = (g, t = 0.22) => { r.geste = g; r.tGeste = t; };
  const autre = g => ['haut', 'bas', 'avant', 'arriere'].filter(x => x !== g)[Math.floor(alea() * 3)];
  return (m, dt) => {
    const e = { x: 0, y: 0, geste: null }, j = m.joueur, st = m.st, P = m.partie.terre.peuples[m.R.clan];
    if (r.tGeste > 0) { r.tGeste -= dt; if (r.geste === 'tap') { if (r.tap) { e.tap = true; r.tap = false; } } else e.geste = DOIGT[r.geste]; }
    const libre = r.tGeste <= 0, taper = () => { r.tap = true; faire('tap', 0.16); };
    if (m.choix) { if ((r.tChoix = (r.tChoix ?? 0.8) - dt) <= 0) { r.tChoix = 0.8; e.choix = but === 'ami' || (but === 'dur' && alea() < 0.45) ? m.choix.options.find(o => o === 'epargner' || o === 'relacher') : m.choix.options.at(-1); } return e; }
    if (m.duel) {
      const d = m.duel, s = d.signe; if (!s || d.fin) { r.vu = null; return e; }
      const cle = `${s.type}${s.geste ?? ''}${s.coup ?? ''}${s.i ?? ''}`; if (r.vu !== s || r.cle !== cle) { r.vu = s; r.cle = cle; r.fait = 0; r.bon = alea() < adresse; r.delai = 0.4 + alea() * 0.55; r.avance = 0.06 + alea() * 0.5; }
      const ami = but === 'ami' && !d.fauve && d.epreuve !== 'duel', cogne = st.force && (d.combat || but === 'brute');
      if (s.type === 'appel' && libre && !r.fait && s.t > r.delai) { r.fait = 1; if (but === 'brute' && st.force) faire('avant'); else if (but === 'dur') faire('haut'); else { const g = r.bon ? s.geste : autre(s.geste); if (g === 'tap') taper(); else faire(g === 'avant' && s.geste !== 'avant' ? 'bas' : g); } }
      if (s.type === 'menace' && libre && !r.fait && s.t > 0.4) { r.fait = 1; faire(ami && !d.n.fier ? 'bas' : 'haut', 0.95); }
      if (s.type === 'attaque' && libre && s.t > s.duree - r.avance) faire(r.bon ? PARADE[s.coup] : autre(PARADE[s.coup]), r.avance + 0.14);
      if (s.type === 'ouverture' && libre && s.t > 0.3 && r.fait < 3) { r.fait++; if (d.fauve ? st.force : !ami && cogne && (d.foudre < 60 || but === 'brute')) faire('avant', 0.15), r.tGeste = 0.15; else if (d.fauve || !ami || d.n.fier) { if (r.fait === 1) faire(d.fauve && !st.force && d.parades > 0 ? 'arriere' : 'haut', 0.55); } else if (d.n.timide) { if (r.fait === 1) faire('bas', 0.55); } else taper(); }
      if (s.type === 'ouverture' && !libre && r.geste === 'avant' && r.tGeste < 0.02) { r.tGeste = 0; }
      if (s.type === 'danse' && s.moi && (ami || d.epreuve === 'ami')) { const t0 = s.pas * (s.suite.length + 2), k = s.notes.findIndex((n, i) => n === null && Math.abs(s.t - t0 - i * s.pas) < 0.06); if (k >= 0 && r.note !== s.suite.length * 100 + k) { r.note = s.suite.length * 100 + k; if (alea() < adresse) { if (s.suite[k] === 'tap') taper(); else faire(s.suite[k], 0.14); } } }
      if (s.type === 'defi' && (r.tTape = (r.tTape ?? 0) - dt) <= 0) { r.tTape = 0.17; e.tap = true; }
      if (s.type === 'offre' && libre && s.t > 0.9) { if (s.patience === 2) faire('arriere'); else if (m.partie.adn >= s.prix) faire('bas'); else if (s.patience > 0) faire('arriere'); r.vu = null; }
      return e;
    }
    if (m.prise) { const q = m.prise; if (q.dir && q.t > 0.35 && libre && r.ruade !== q.reste) { r.ruade = q.reste; faire(alea() < adresse ? q.dir : autre(q.dir), 0.2); } if (!q.dir) r.ruade = null; return e; }
    if (m.dodo || m.danse || m.mort) return e;
    // ── Au grand air ──
    const A = T.actions(m), a = id => A.find(x => x.id === id), vers = (o, stopA = 0) => { const d = dist(o, j) || 1; if (d < stopA) return true; if (r.bloque > 0) { r.bloque -= dt; e.x = -(o.y - j.y) / d * r.cote; e.y = (o.x - j.x) / d * r.cote; } else { e.x = (o.x - j.x) / d; e.y = (o.y - j.y) / d; } return false; };
    if ((r.tV = (r.tV ?? 1) - dt) <= 0) { r.tV = 1; if (r.px !== undefined && Math.hypot(j.x - r.px, j.y - r.py) < 0.5 && r.marche) { r.bloque = 1.2; r.cote = alea() < 0.5 ? 1 : -1; } r.px = j.x; r.py = j.y; }
    const chassant = m.betes.find(b => b.cible === j && b.role !== 'clan'), s = m.situation;
    if (chassant && !m.tCri && dist(chassant, j) < 5) e.cri = true;
    if (chassant && j.pv <= 2 && !m.tCri) e.cri = true;
    r.marche = true;
    if (a('alliance') && but !== 'brute') { e.action = 'alliance'; return e; }
    if (a('defier') && but !== 'ami' && j.pv >= j.pvMax - 1) { e.action = 'defier'; return e; }
    if (a('incliner')) { e.action = 'incliner'; return e; }
    if (m.final) { const c = m.betes.filter(b => b.role === 'chef' && !b.regle).sort((x, y) => dist(x, j) - dist(y, j))[0]; if (a('aborder')) e.action = 'aborder'; else if (c) vers(c, 2); return e; }
    if (a('offrir') && (A[0].txt === 'Rendre' || A[0].b.veut === j.porte?.g || (A[0].b === m.chef && j.porte.g === 'perle') || (A[0].b.n.aime?.includes(j.porte.g) && !A[0].b.cadeaux))) { e.action = 'offrir'; return e; }
    if (but === 'ami' && s) {
      if (s.type === 'perdu') { if (s.b.mode === 'suit') vers(m.terrain.village); else { vers(s.b, 1); } return e; }
      if (s.type === 'attaque') { const f = s.fauve; if (a('aborder')?.b === f) { e.action = 'aborder'; return e; } vers(f, 1); if (dist(f, j) < 4 && j.pv > 2) e.bond = true; return e; }
      if (s.type === 'voleur') { const o = m.objets.find(o => o.vole); if (j.porte?.vole) vers(m.terrain.village, 3); else if (o) vers(o); else { vers(s.b); if (dist(s.b, j) < 5) e.bond = true; } return e; }
    }
    const pret = T.chefPret(m); if (m.chef && pret === (but === 'ami' ? 'ami' : 'duel') && j.pv >= j.pvMax - 1) { vers(m.chef, 1.5); return e; }
    if (P.issue && (!s || but !== 'ami' || s.type === 'demande' || s.type === 'dispute')) { if (a('commere') && T.toutRegle(m.partie.terre)) { e.action = 'commere'; return e; } const o = T.objectif(m).cible; if (o) { vers(o, o === m.commere ? 1.5 : 0); return e; } }
    // Se nourrir
    const faim = j.pv < j.pvMax * 0.6 || m.partie.terre.niveau < 2 || (r.tMange > 0 && (r.tMange -= dt) > 0);
    if (j.pv < j.pvMax * 0.6 && !(r.tMange > 0)) r.tMange = 14;
    if (faim) {
      const L = [...(st.plantes ? m.terrain.buissons.filter(b => b.n > 1) : []), ...m.objets.filter(o => !o.h && !o.vole && (st.plantes ? 1 : 0)), ...(st.viande ? [...m.carcasses, ...m.betes.filter(b => b.role === 'proie' && !b.fuite)] : [])].filter(o => !(r.evite.get(o) > m.t)).sort((x, y) => dist(x, j) - dist(y, j));
      if (r.cible && (L.indexOf(r.cible) < 0 || (r.tCible += dt) > 15)) { if (r.tCible > 15) r.evite.set(r.cible, m.t + 40); r.cible = null; }
      r.cible ??= L[0] ?? null; if (r.cible !== r.cibleAvant) { r.tCible = 0; r.cibleAvant = r.cible; }
      if (r.cible) { const proie = r.cible.role === 'proie', d = dist(r.cible, j); if (proie && d < 9) e.tapi = d > 4; if (!(proie ? false : vers(r.cible, r.cible.n !== undefined && !r.cible.role ? 1.2 : 0.3))) if (proie) { vers(r.cible); if (d < 5.2) e.bond = true; } return e; }
    }
    // Se faire connaître
    const A3 = m.terrain.arene && !P.cle && m.betes.find(b => b.champion && !b.boude && !(r.evite.get(b) > m.t)), P2 = m.betes.filter(b => b.role === 'clan' && b.espece === m.R.clan && !b.enfant && !b.fuite && !b.ko && !b.nouvelle && !(r.evite.get(b) > m.t) && !b.boude && (but === 'ami' ? !b.ami : !b.plie)).sort((x, y) => dist(x, j) - dist(y, j)), c = A3 || P2[0] || (but !== 'ami' && m.betes.filter(b => b.role === 'clan' && b.espece === m.R.clan && !b.enfant && !b.fuite && !b.ko && !b.nouvelle && !b.boude && !(r.evite.get(b) > m.t))[0]);
    if (m.vise !== (A3 || c)) e.vise = A3 || c;
    if (A3) { if (dist(A3, m.terrain.arene) > 5) { vers(m.terrain.arene, 4); return e; } vers(A3, 1.2); if (a('aborder')?.b === A3) { r.evite.set(A3, m.t + 18); e.action = 'aborder'; } return e; }
    if (m.region === 'marais' && but === 'ami' && !P.cle && P.amis.length > 1) { if (j.porte?.g === 'perle') { vers(m.chef, 2); return e; } const q = m.objets.find(o => o.g === 'perle' && !o.h); if (q) { vers(q); if (a('prendre')) e.action = 'prendre'; return e; } }
    if (c) {
      const x = a('aborder'); if (x && x.b.role === 'clan' && (x.b === c || (but === 'ami' ? !x.b.ami : !x.b.plie)) && !(r.evite.get(x.b) > m.t)) { r.evite.set(x.b, m.t + 18); e.action = 'aborder'; return e; }
      const d = dist(c, j);
      const calme = c?.n.timide && m.betes.some(b => b.role === 'clan' && !b.ami && dist(b, j) < 11);
      if (calme && but === 'ami') { if (P.amis.length >= 2 && !P.cle && (r.attend = (r.attend ?? 9) - dt) > 0) { r.marche = false; return e; } if (r.attend < -14) r.attend = 9; if (d > 3) { vers(c); e.x *= 0.5; e.y *= 0.5; } r.marche = false; } else { vers(c, 1.2); if (but !== 'ami' && d < 12 && (c.n.timide || P.k > 50)) { e.x *= 0.5; e.y *= 0.5; } } return e;
    }
    const o = m.objets.filter(o => !o.h).sort((x, y) => dist(x, j) - dist(y, j))[0]; if (o && !j.porte) vers(o); else vers(m.terrain.village, 6);
    return e;
  };
}
/** Le robot s'achète ce qui l'aide, comme on le ferait dans l'éditeur. */
export function ameliorer(m) {
  const p = m.partie; let n = 0;
  for (const id of ['cornes', 'grossespattes', 'plumes', 'queue', 'longuespattes', 'carapace', 'bras', 'grandsyeux']) if (p.debloque.includes(id) && !p.corps.pieces.some(q => q.id === id) && p.corps.pieces.length < capacite(p)) { const prix = PIECES2[id].cout * (p.social === 'bande' ? 1.5 : 1); if (p.adn >= prix + 30) { p.adn -= prix; p.corps.pieces.push({ id, u: PIECES2[id].u, v: PIECES2[id].v }); n++; } }
  if (n) T.naitre(m); return n;
}
