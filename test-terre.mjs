// node test-terre.mjs [algues|viande] [solo|bande] — règles de la terre ferme, puis un petit robot règle la région.
import assert from 'node:assert/strict';
import * as S from './sim.js';
import * as T from './terre.js';

const hasard = g => () => ((g = (g * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
const d = (a, b) => Math.hypot(a.x - b.x, a.y - b.y), rien = { x: 0, y: 0 }, dt = 1 / 60;
const pousser = (p, ...ids) => { for (const id of ids) p.corps.pieces.push(S.P2(id)); };
function nouvelle(regime, social, g = 5, ...ids) {
  const p = S.nouvellePartie('Test', regime, social);
  p.niveau = 5; p.pret = p.fini = true;
  T.debarquer(p, hasard(g)); pousser(p, ...ids);
  return { p, m: T.creerMonde(p, hasard(g)) };
}
const vider = m => { m.betes = []; m.tPeuple = 1e9; m.tCapsule = 1e9; m.troupeaux = []; };

// Sortie de l'eau : chaque pièce a sa version terrestre, rien ne se perd
{
  const p = S.nouvellePartie('Test', 'viande');
  p.niveau = 5; p.corps.pieces = ['trompe', ...Object.keys(S.PIECES).slice(6)].map(id => ({ id, a: 1, r: 0.5 })); p.debloque = Object.keys(S.PIECES);
  T.debarquer(p, hasard(1));
  assert.equal(p.corps.pieces.length, 9); assert.equal(S.capacite(p), 9);
  assert.ok(p.corps.pieces.every(q => S.PIECES2[q.id] && Math.abs(q.a) <= Math.PI)); assert.ok(p.debloque.includes('cornes') && !p.debloque.includes('bras'));
  assert.deepEqual(S.valider(JSON.parse(JSON.stringify(p))), p, 'la partie sur terre se sauvegarde et se relit à l’identique');
  const sale = S.valider({ ...JSON.parse(JSON.stringify(p)), corps: { pieces: [{ id: 'flagelle' }, { id: '__proto__' }] }, terre: { niveau: 99, issue: 'zzz', heritage: 'constructor', graine: 'x', petits: 1e9 } });
  assert.deepEqual(sale.corps.pieces.map(q => q.id), ['bec', 'petitespattes']); assert.equal(sale.terre.niveau, 5); assert.equal(sale.terre.issue, null); assert.equal(sale.terre.heritage, 'paisible'); assert.equal(sale.terre.graine, 1);
  T.creerMonde(sale, hasard(1));
}

// Duel : bien joué on gagne, mal joué on perd un cœur ; sans arme on ne peut qu'esquiver, et l'autre se lasse
function duel(m, b, viser) {
  T.engager(m, b, false);
  const vus = [];
  for (let i = 0; i < 6000 && m.duel; i++) { const q = m.duel; T.pas(m, dt, { ...rien, tap: !q.pause && q.t >= q.duree * viser }); vus.push(...T.gerer(m).map(e => e.t)); }
  assert.equal(m.duel, null, 'un duel finit toujours');
  return vus;
}
for (const arme of [true, false]) {
  const { p, m } = nouvelle('algues', 'solo', 5, ...(arme ? ['cornes'] : [])), j = m.joueur;
  const b = m.betes.find(b => b.role === 'chasseur'); vider(m); m.betes = [b]; b.mode = 'chasse';
  assert.equal(T.arme(m), arme);
  const vus = duel(m, b, 1), pv = j.pv;
  assert.equal(pv, j.pvMax, 'tout esquivé'); assert.equal(vus.includes('gagne'), arme); assert.equal(vus.includes('lasse'), !arme);
  const { m: m2 } = nouvelle('algues', 'solo', 6), b2 = m2.betes.find(b => b.role === 'chasseur'); b2.mode = 'chasse'; b2.esp = { ...b2.esp, nom: 'Méchant' };
  duel(m2, b2, 0.5); assert.ok(m2.mort, 'tout raté : on y reste'); assert.equal(m2.partie.adn, 0);
  T.renaitre(m2); assert.ok(d(m2.joueur, p.terre.taniere) < 1); assert.equal(m2.joueur.pv, m2.joueur.pvMax);
}

// Imitation : refaire la suite rend ami, se tromper non ; les plumes pardonnent une erreur
for (const [plumes, erreurs, ami] of [[false, 0, true], [false, 1, false], [true, 1, true], [true, 2, false]]) {
  const { m, p } = nouvelle('algues', 'solo', 7, ...(plumes ? ['plumes'] : [])), j = m.joueur, b = m.betes.find(b => b.role === 'peuple');
  Object.assign(j, { x: b.x - 2, y: b.y, protege: 0 }); let reste = erreurs;
  T.pas(m, dt, { ...rien, action: 'imiter' }); assert.equal(m.imite, null, 'trop jeune pour les Toupis'); p.terre.niveau = T.NIVEAU_PEUPLE;
  T.pas(m, dt, { ...rien, action: 'imiter' }); assert.ok(m.imite);
  for (let i = 0; i < 3000 && m.imite; i++) { const q = m.imite; let geste = null; if (q.phase === 'joue' && i % 30 === 0) { geste = q.suite[q.i]; if (reste) { reste--; geste = (geste + 1) % 3; } } T.pas(m, dt, { ...rien, geste }); }
  assert.equal(m.imite, null); assert.equal(!!b.ami, ami); assert.equal(p.terre.amis, ami ? 1 : 0);
}

// Hautes herbes : cachée on n'est pas vue, à découvert si
{
  const { m } = nouvelle('viande', 'solo', 8), j = m.joueur, b = m.betes.find(b => b.role === 'chasseur');
  const vu = cache => { vider(m); m.betes = [b]; m.duel = null; m.herbes = cache ? [{ x: 60, y: 40, r: 3 }] : []; Object.assign(j, { x: 60, y: 40, vx: 0, vy: 0, protege: 0 }); Object.assign(b, { x: 65, y: 40, cible: null, repos: 0, tPense: 0 }); T.pas(m, dt, rien); T.pas(m, 0.3, rien); return b.cible === j; };
  assert.equal(vu(true), false); assert.equal(vu(false), true);
}

// Bande : un ordre d'attaque ramène une proie, un petit grandit
{
  const { m, p } = nouvelle('viande', 'bande', 9), j = m.joueur, b = m.betes.find(b => b.espece === 'gambadou'), tr = b.tr;
  const amis = m.betes.filter(b => b.role === 'membre'); vider(m); m.betes = [...amis, b]; m.troupeaux = [tr]; tr.nb = 0;
  Object.assign(j, { x: 60, y: 40 }); amis.forEach(a => Object.assign(a, { x: 59, y: 40 })); Object.assign(b, { x: 66, y: 40, mou: true }); Object.assign(tr, { x: 66, y: 40, bx: 66, by: 40, tBut: 1e9 });
  T.pas(m, dt, { ...rien, action: 'ordre' }); assert.equal(m.ordre, b);
  for (let i = 0; i < 1200 && !b.fini; i++) { m.duel = null; T.pas(m, dt, rien); Object.assign(j, { x: b.x - 5, y: b.y }); }
  assert.ok(b.fini, 'la bande attrape la proie désignée'); assert.ok(m.carcasses.length || p.adn > 3);
  m.ordre = null; p.adn = 0; const avant = p.bande; T.naitre(m); assert.equal(p.terre.petits, 1);
  p.terre.niveau = 3; for (let i = 0; i < 60 * 50; i++) T.pas(m, dt, rien);
  assert.equal(p.terre.petits, 0); assert.equal(p.bande, avant + 1); assert.equal(m.betes.filter(b => b.role === 'membre').length, p.bande);
}

// Un robot moyen (un appui sur cinq raté) doit finir la région, avec les quatre styles
function robot(regime, social, graine) {
  const alea = hasard(graine * 31), { p, m } = nouvelle(regime, social, graine), j = m.joueur, st = {}, paliers = [];
  const envies = regime === 'algues' ? ['cornes', 'plumes', 'bras', 'longuespattes', 'carapace', 'queue', 'oreilles', 'cornes'] : ['cornes', 'longuespattes', 'queue', 'carapace', 'bras', 'grossespattes', 'oreilles', 'plumes'];
  let e = rien, vise = null, releves = 0, duels = 0, attente = 0;
  const vers = (o, v = 1) => { const n = d(o, j) || 1; return { x: (o.x - j.x) / n * v, y: (o.y - j.y) / n * v }; };
  for (let k = 0; k < 60 * 60 * 60; k++) {
    const D = m.duel, I = m.imite;
    if (D) { if (!D.pause) { vise ??= D.duree + (alea() < 0.2 ? 0.3 : (alea() - 0.5) * 0.22); } else vise = null; e = { ...rien, tap: vise !== null && !D.pause && D.t >= vise }; if (e.tap) vise = null; }
    else if (I) { attente -= dt; e = rien; if (I.phase === 'joue' && attente <= 0) { attente = 0.5; const g = I.suite[I.i]; e = { ...rien, geste: alea() < 0.95 ? g : (g + 1) % 3 }; } }
    else if (k % 6 === 0) {
      const act = T.actions(m), a = id => act.find(q => q.id === id), herbe = m.herbes.map(h => ({ h, s: d(h, j) })).sort((a, b) => a.s - b.s)[0];
      const danger = m.betes.filter(b => b.cible === j).sort((a, b) => d(a, j) - d(b, j))[0], arme = T.arme(m), t = p.terre;
      const achat = p.corps.pieces.length < S.capacite(p) && envies.find((id, i) => p.debloque.includes(id) && p.adn >= S.prix(p, id) + S.PRIX_CHANT(p) && p.corps.pieces.filter(q => q.id === id).length <= envies.slice(0, i).filter(v => v === id).length);
      if (danger && arme && j.pv > 3) e = { ...vers(danger), bond: d(danger, j) < 4 };
      else if (danger) e = herbe.s < herbe.h.r * 0.6 ? rien : vers(herbe.h);
      else if (j.pv <= 2) e = a('dormir') ? { ...rien, action: 'dormir' } : a('nicher') ? { ...rien, action: 'nicher' } : vers(t.taniere);
      else if (m.partenaire) e = vers(m.partenaire);
      else if (achat && T.peutChanter(m)) e = { ...rien, chant: true };
      else if (m.capsule && d(m.capsule, j) < 35) e = vers(m.capsule);
      else if (t.niveau >= ((regime === 'algues' ? t.amis : t.vaincus) >= T.POUR_LE_CHEF ? T.NIVEAU_CHEF : T.NIVEAU_PEUPLE) && j.pv >= j.pvMax - 1) { // au village
        const doux = regime === 'algues', c = (doux ? t.amis : t.vaincus) >= T.POUR_LE_CHEF ? m.chef : m.betes.filter(b => b.role === 'peuple' && !b.ami && !b.soumis && !b.tImite).sort((a, b) => d(a, j) - d(b, j))[0], id = doux ? 'imiter' : 'attaquer';
        e = !c ? rien : a(id)?.b === c ? { ...rien, action: id } : vers(c);
      } else if (regime === 'algues') {
        const f = m.fruits.filter(f => d(f, j) < 9).sort((a, b) => d(a, j) - d(b, j))[0];
        const l = [...m.buissons.filter(b => b.n > 1).map(o => ({ o, s: d(o, j) })), ...m.arbres.filter(q => q.n > 1 && !q.geant).map(o => ({ o, s: d(o, j) * 0.7 }))].sort((a, b) => a.s - b.s)[0]?.o;
        const mange = m.buissons.find(b => b.n && d(b, j) < j.r + b.r + 0.4);
        e = f ? vers(f) : mange ? rien : a('secouer') && !a('secouer').a.geant ? { ...rien, action: 'secouer' } : l ? vers(l) : rien;
      } else {
        const c = m.carcasses.filter(c => d(c, j) < 30).sort((a, b) => d(a, j) - d(b, j))[0], v = c && m.betes.find(b => b.role === 'voleur' && d(b, c) < 3);
        const q = m.betes.filter(b => b.role === 'proie').map(o => ({ o, s: d(o, j) + (o.mou ? 0 : 4) })).sort((a, b) => a.s - b.s)[0]?.o;
        e = v ? { ...vers(v), bond: d(v, j) < 4 } : c ? (d(c, j) < j.r + 0.8 ? rien : vers(c)) : a('ordre') && !m.ordre && d(a('ordre').b, j) < 9 ? { ...rien, action: 'ordre' } : q ? { ...vers(q, d(q, j) < 7 && !q.fuite ? 0.5 : 1), bond: d(q, j) < 3.6 } : rien;
      }
    } else e = { ...e, action: null, chant: false };
    T.pas(m, dt, e);
    for (const ev of T.gerer(m)) {
      st[ev.t] = (st[ev.t] ?? 0) + 1;
      if (ev.t === 'niveau') paliers.push((p.terre.temps / 60).toFixed(1));
      if (ev.t === 'releve') releves++;
      if (ev.t === 'duel') duels++;
      if (ev.t === 'ponte') {
        envies.forEach((id, i) => { if (p.corps.pieces.length < S.capacite(p) && p.debloque.includes(id) && p.adn >= S.prix(p, id) && p.corps.pieces.filter(q => q.id === id).length <= envies.slice(0, i).filter(v => v === id).length) { p.adn -= S.prix(p, id); pousser(p, id); } });
        T.naitre(m);
      }
    }
    if (m.mort) T.renaitre(m);
    assert.ok(p.bande >= 0 && p.terre.petits >= 0 && p.bande + p.terre.petits <= T.tailleBande(p) + 1, 'bande cohérente');
    assert.ok(Number.isFinite(j.x + j.y + j.vx + j.pv) && m.betes.length < 70 && m.traces.length < 400 && j.pv <= j.pvMax);
    if (p.terre.issue) return { regime, social, minutes: +(p.terre.temps / 60).toFixed(1), paliers, issue: p.terre.issue, morts: p.morts, releves, duels, gagnes: st.gagne ?? 0, bande: p.bande, generations: p.generation, pieces: p.corps.pieces.length, repere: st.repere ?? 0, seme: st.seme ?? 0, imitations: (st.ami ?? 0) + '/' + ((st.faux ?? 0) + (st.ami ?? 0)), voleurs: st.voleur ?? 0 };
  }
  assert.fail(`le robot ${regime} ${social} n'a pas fini : niveau ${p.terre.niveau}, ${p.morts} morts, ${JSON.stringify(p.terre)} ${JSON.stringify(st)}`);
}
const [,, R, V] = process.argv;
for (const regime of R ? [R] : ['algues', 'viande']) for (const social of V ? [V] : ['solo', 'bande']) for (const g of [1, 7, 42]) console.log(JSON.stringify(robot(regime, social, g)));
console.log('Tout est bon.');
