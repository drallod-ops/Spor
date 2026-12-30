// node test-terre.mjs [algues|viande] [solo|bande] — règles de la terre ferme, puis un robot joue les quatre régions jusqu'au Grand Rassemblement.
import assert from 'node:assert/strict';
import * as S from './sim.js';
import * as T from './terre.js';
import { creerTerrain, NATURE, ORDRE, REGIONS } from './regions.js';
import { ligue, nouveauJour, rancune } from './social.js';
import { ameliorer, robot } from './robot.mjs';

const hasard = g => { g = g * 7919 + 13; return () => ((g = (g * 48271) % 2147483647) / 2147483647); };
const d = (a, b) => Math.hypot(a.x - b.x, a.y - b.y), rien = { x: 0, y: 0 }, dt = 1 / 30;
function nouvelle(regime, social, g = 5, ...ids) {
  const p = S.nouvellePartie('Test', regime, social); p.niveau = 5; p.pret = p.fini = true;
  T.debarquer(p, hasard(g)); for (const id of ids) p.corps.pieces.push(S.P2(id));
  const m = T.creerMonde(p, hasard(g)); m.joueur.protege = 0; m.tSituation = m.tZone = 1e9; T.gerer(m); return { p, m, j: m.joueur };
}
/** Laisse passer le temps ; jouer(m) = ce que fait le doigt. Renvoie tout ce qui s'est passé. */
function attendre(m, s, jouer = () => rien, fin = () => false) { const vus = []; for (let t = 0; t < s && !fin(vus); t += dt) { T.pas(m, dt, jouer(m, dt)); vus.push(...T.gerer(m)); } return vus; }
const placer = (b, o, x = 0, y = 0) => Object.assign(b, { x: o.x + x, y: o.y + y, vx: 0, vy: 0 });

// À l'arrivée et à la tanière, aucun arbre ne bouche la vue
for (const r of ORDRE) for (let g = 1; g <= 12; g++) { const C = creerTerrain(r, g * 7919); for (const p of [C.arrivee, C.taniere]) assert(!C.decor.some(e => e.t.startsWith('arbre') && Math.abs(e.x - p.x) < 3 && e.y > p.y && e.y < p.y + 7), `${r} ${g} : vue bouchée`); }

// Sortie de l'eau : la bouche change, l'armure reste, ce qui servait à nager tombe et est remboursé ; un fichier trafiqué ne casse rien
{
  const p = S.nouvellePartie('Test', 'viande');
  p.niveau = 5; p.adn = 7; p.corps.pieces = ['trompe', 'grandsyeux', 'cils', 'epine', 'carapace', 'carapace'].map(id => ({ id, a: 1, r: 0.5 })); p.debloque = Object.keys(S.PIECES);
  assert.deepEqual(T.debarquer(p, hasard(1)), ['trompe', 'cils', 'epine', 'carapace']);
  assert.deepEqual(p.corps.pieces.map(q => q.id), ['gourmande', 'grandsyeux', 'carapace', 'petitespattes', 'petitespattes']); assert.equal(p.adn, 7 + 20 + 30 + 40); assert.ok(p.debloque.includes('cornes') && !p.debloque.includes('bras'));
  for (const [pieces, bouche] of [[['ventouse'], 'molaires'], [['machoires'], 'crocs'], [['machoires', 'ventouse'], 'gourmande']]) { const q = S.nouvellePartie('x', 'algues', 'bande'); q.corps.pieces = pieces.map(id => ({ id, a: 0, r: 0.5 })); T.debarquer(q, hasard(1)); assert.equal(q.corps.pieces[0].id, bouche); assert.ok(q.adn >= 90, 'de quoi se faire un corps'); }
  const relue = S.valider(JSON.parse(JSON.stringify(p))); assert.deepEqual(relue.corps, p.corps); assert.deepEqual(relue.terre.peuples, p.terre.peuples);
  const sale = S.valider({ ...JSON.parse(JSON.stringify(p)), corps: { pieces: [{ id: 'flagelle' }, { id: '__proto__' }] }, terre: { v: 2, niveau: 99, region: 'constructor', heritage: 'toString', graine: 'x', petits: 1e9, equipe: 'x', peuples: { toupi: { c: 1e9, k: NaN, pop: -4, s: [{ a: '__proto__', e: 'toupi' }] } }, echos: [null], vengeurs: [{ e: 'zz' }], dettes: 3, x: Infinity } });
  assert.deepEqual(sale.corps.pieces.map(q => q.id), ['molaires', 'petitespattes', 'petitespattes']); assert.equal(sale.terre.niveau, 5); assert.equal(sale.terre.region, 'prairie'); assert.equal(sale.terre.heritage, 'paisible'); assert.equal(sale.terre.peuples.toupi.c, 100); assert.deepEqual(sale.terre.vengeurs, []);
  attendre(T.creerMonde(sale, hasard(1)), 5);
}
// Silhouettes et échanges de pièces : une seule bouche, autant de pattes que la silhouette en veut, et pas un ADN de perdu
{
  const { p } = nouvelle('algues', 'solo'), l = p.corps.pieces, ids = () => p.corps.pieces.map(q => q.id).sort(), valeur = () => p.adn + p.corps.pieces.reduce((s, q) => s + S.prix(p, q.id), 0); p.adn = 200; const avant = valeur();
  assert.deepEqual(S.acheter(p, S.P2('gourmande')), { i: 0 }); assert.equal(l.filter(q => S.estBouche(q.id)).length, 1); assert.deepEqual(S.acheter(p, S.P2('gourmande')), { non: 'deja' }); assert.ok(!S.retirer(p, 0), 'toujours une bouche');
  const i = l.findIndex(q => q.u === 3); assert.deepEqual(S.acheter(p, S.P2('longuespattes'), i), { i }); assert.equal(l[i].u, 3, 'la nouvelle paire prend la place de l’ancienne'); assert.ok(S.dresser(p, 'debout')); assert.deepEqual(ids(), ['gourmande', 'longuespattes', 'petitsyeux'], 'on garde les meilleures pattes');
  assert.ok(S.dresser(p, 'six')); assert.deepEqual(p.corps.pieces.filter(q => S.estPatte(q.id)).map(q => q.u), S.POSTURES.six.pattes); assert.ok(S.retirer(p, p.corps.pieces.findIndex(q => q.id === 'longuespattes'))); assert.equal(p.corps.pieces.filter(q => q.id === 'petitespattes').length, 3);
  assert.equal(valeur(), avant); p.adn = 0; assert.deepEqual(S.acheter(p, S.P2('cornes')), { non: 'adn', manque: 30 }); while (p.corps.pieces.length < S.capacite(p)) p.corps.pieces.push(S.P2('plumes')); assert.equal(S.acheter(p, S.P2('petitsyeux')).non, 'place'); S.dresser(p, 'debout'); while (p.corps.pieces.length < S.capacite(p)) p.corps.pieces.push(S.P2('plumes')); assert.ok(!S.dresser(p, 'quatre'), 'pas de place pour des pattes en plus');
}
// Une partie d'avant les silhouettes : bouches converties, rien de perdu, et l'éditeur s'ouvrira une fois
{
  const { p } = nouvelle('algues', 'solo'), v2 = (...ids) => { const q = JSON.parse(JSON.stringify(p)); q.adn = 5; q.terre.v = 2; delete q.terre.atelier; delete q.corps.posture; q.corps.pieces = ids.map(([id, u]) => ({ id, u, v: 0 })); return S.valider(q); };
  const a = v2(['bec', 6], ['petitsyeux', 5], ['cornes', 5.1], ['petitespattes', 0.4], ['longuespattes', 2.7]); assert.deepEqual(a.corps.pieces.map(q => q.id), ['molaires', 'petitsyeux', 'cornes', 'petitespattes', 'longuespattes']); assert.deepEqual([a.adn, a.corps.posture, a.terre.atelier, a.terre.v], [5, 'quatre', false, 3]); assert.deepEqual(S.valider(JSON.parse(JSON.stringify(a))), a, 'convertie une seule fois');
  assert.equal(v2(['trompe', 6], ['petitespattes', 1]).corps.pieces[0].id, 'gourmande'); const b = v2(['bec', 6], ['crocs', 6], ['grossespattes', 1], ['longuespattes', 2], ['ressorts', 3], ['petitespattes', 3.5]); assert.equal(b.corps.pieces[0].id, 'gourmande'); assert.equal(b.corps.posture, 'six'); assert.equal(b.corps.pieces.length, 4);
}
// Une partie de la première version de la terre ferme reprend là où elle en était
{
  const vieille = { v: 1, phase: 2, nom: 'Zouzou', social: 'bande', bande: 3, adn: 120, niveau: 5, corps: { c1: '#ff8f6b', c2: '#c43d5e', motif: 'pois', forme: [1, 1, 1, 1, 1], pieces: [{ id: 'crocs', a: 0.1, r: 0.5 }, { id: 'cornes', a: -0.8, r: 0.5 }, { id: 'petitespattes', a: 1.5, r: 0.5 }] }, terre: { niveau: 4, amis: 2, vaincus: 1, issue: null, heritage: 'chasseur', petits: 1, taniere: { x: 19, y: 42 }, x: 58, y: 51 } };
  const p = S.valider(vieille), P = p.terre.peuples.toupi, u = p.corps.pieces.filter(q => S.estPatte(q.id)).map(q => q.u).sort();
  assert.equal(p.terre.niveau, 4); assert.equal(p.adn, 120); assert.equal(P.amis.length, 2); assert.equal(P.plies.length, 1); assert.equal(p.terre.equipe.length, 3); assert.deepEqual(u, [0.8, 3], 'des pattes devant et derrière');
  assert.equal(S.valider({ ...vieille, terre: { ...vieille.terre, issue: 'allie' } }).terre.peuples.toupi.issue, 'allie'); attendre(T.creerMonde(p, hasard(2)), 5);
}

// Face-à-face avec un rôdeur : bien jouer se voit, mal jouer se paie, et sans arme on ne blesse personne
for (const [adresse, arme] of [[1, true], [1, false], [0, false]]) {
  const { m, j, p } = nouvelle('algues', 'solo', 5, ...(arme ? ['cornes'] : [])), b = m.betes.find(b => b.role === 'chasseur'), pv = b.pv;
  m.betes = [b]; m.commere = null; p.terre.dettes = []; placer(b, j, 2.4); b.cible = j; b.mode = 'chasse'; b.tPense = 9; m.tCri = 9; p.adn = 40;
  const vus = attendre(m, 90, robot('dur', adresse, hasard(3)), v => v.some(e => e.t === 'issue') && !m.duel), issue = vus.find(e => e.t === 'issue')?.issue;
  assert.equal(T.arme(m), arme); assert.ok(issue, 'un face-à-face finit toujours');
  if (adresse) { assert.equal(j.pv, j.pvMax, 'tout esquivé'); if (!arme) { assert.equal(b.pv, pv, 'sans arme, pas une égratignure'); assert.ok(!vus.some(e => e.t === 'gagne')); } } else { assert.equal(issue, 'perdu'); assert.ok(m.mort && p.adn === 0); }
}
// Conversation : imiter rend ami, se tromper lasse, et l'autre boude un moment
for (const adresse of [1, 0]) {
  const { m, j, p } = nouvelle('algues', 'solo', 7), b = m.betes.find(b => b.role === 'clan'); m.betes = [b]; m.commere = m.chef = null; placer(j, b, -3);
  attendre(m, 1, () => ({ ...rien, action: 'aborder' }), () => m.duel); assert.ok(m.duel);
  const issue = attendre(m, 90, robot('ami', adresse, hasard(4)), () => !m.duel).find(e => e.t === 'issue').issue;
  assert.equal(issue, adresse ? 'ami' : 'ennui'); assert.equal(p.terre.peuples.toupi.amis.includes(b.nom), !!adresse); assert.equal(b.boude > 0, !adresse);
}

// Rapports sociaux : ce que personne n'a vu n'est pas arrivé ; un témoin court le raconter ; acheter son silence marche
for (const cas of ['personne', 'temoin', 'silence']) {
  const { m, p } = nouvelle('viande', 'solo', 9), P = p.terre.peuples.toupi, [b, t] = m.betes.filter(b => b.role === 'clan'), avant = P.c;
  placer(b, { x: 62, y: 40 }); if (cas !== 'personne') placer(t, b, 5); m.betes = [b, t]; m.commere = m.chef = null; b.fini = true;
  assert.equal(!!T.acte(m, 'croquer', b), cas !== 'personne'); if (cas === 'silence') t.nouvelle = null;
  placer(m.joueur, { x: 10, y: 70 }); attendre(m, 40); assert.equal(P.c < avant - 15, cas === 'temoin', cas);
}
// Tabasser puis épargner n'efface rien : il t'en veut, une excuse par jour n'enlève qu'un cran, et le chef attend
{
  const { m, p, j } = nouvelle('viande', 'solo', 21, 'cornes'), P = p.terre.peuples.toupi, b = m.betes.find(b => b.role === 'clan'), avant = P.c; m.betes = [b]; m.commere = m.chef = null; placer(b, { x: 60, y: 40 }); placer(j, b, -3); j.pvMax = j.pv = 99;
  attendre(m, 60, (r => (q, t) => (q.choix ? { ...rien, choix: 'epargner' } : q.duel ? r(q, t) : { ...rien, action: P.rancunes.length ? null : 'aborder' }))(robot('brute', 1, hasard(2))), () => P.rancunes.length && !m.duel && !m.choix);
  assert.equal(rancune(P, b.nom).g, 3); placer(j, { x: 12, y: 70 }); attendre(m, 30); assert.ok(!b.ami && P.c < avant - 10 && b.c < 0, 'l’épargner ne le rend pas ami'); assert.ok(!p.terre.dettes.length, 'et il ne te doit rien'); P.c = 99; P.amis = ['a', 'b', 'c']; assert.equal(T.chefPret(m), null, 'le chef n’oublie pas non plus');
  const excuses = () => { Object.assign(b, { fuite: 0, repos: 0, boude: 0 }); placer(j, b, -3); return attendre(m, 90, (r => (q, t) => (q.duel ? r(q, t) : { ...rien, vise: b, action: 'aborder' }))(robot('ami', 1, hasard(3))), v => v.some(e => e.t === 'excuse' || e.t === 'refuse') && !m.duel); };
  assert.ok(excuses().some(e => e.t === 'excuse')); assert.equal(rancune(P, b.nom).g, 2); assert.ok(excuses().some(e => e.t === 'refuse'), 'une seule excuse par jour'); nouveauJour(p.terre, hasard(1)); assert.ok(excuses().some(e => e.t === 'excuse' && e.reste === 1)); nouveauJour(p.terre, hasard(1)); assert.equal(rancune(P, b.nom), null, 'une petite rancune passe avec la nuit');
}
// On ne touche pas au chef sans passer par ses gardes, et le village entier s'en mêle
{
  const { m, p, j } = nouvelle('viande', 'solo', 22, 'cornes'), P = p.terre.peuples.toupi, c = m.chef; m.betes = m.betes.filter(b => b.role === 'clan' && !b.visite || b === c); for (const b of m.betes) if (b !== c && d(b, c) < 5) b.x += 7; placer(j, c, -2.4);
  attendre(m, 2, () => ({ x: 1, y: 0, bond: true }), () => m.duel); assert.equal(m.duel.b.role, 'clan', 'un garde s’interpose'); assert.equal(m.duel.file.at(-1), c, 'le chef en dernier'); assert.ok(m.duel.file.length >= 4 && m.alarme && P.garde === 1);
  const vaincu = m.duel.b; vaincu.pv = 0.1; const vus = attendre(m, 20, () => ({ ...rien, geste: Math.floor(m.t * 4) % 2 ? { x: 1, y: 0 } : null }), v => v.some(e => e.t === 'relais')); assert.ok(vus.some(e => e.t === 'relais')); assert.ok(m.duel && m.duel.b !== vaincu && vaincu.ko, 'le suivant prend sa place');
}
// À pied d'une région à l'autre : on arrive par le chemin d'où l'on vient, blessé si on l'était, et on retrouve sa tanière
{
  const { m, p, j } = nouvelle('algues', 'solo', 23), T0 = p.terre, porte = m.terrain.passages.find(q => q.vers === 'bois'); m.betes = []; m.commere = m.chef = null; T0.taniere = { x: 30, y: 30 }; j.pv = 3; placer(j, porte, porte.dx * 4, porte.dy * 4);
  const vus = attendre(m, 3, () => ({ x: -porte.dx, y: -porte.dy }), v => v.some(e => e.t === 'passage')); assert.equal(vus.at(-1).vers, 'bois'); T.traverser(p, 'bois'); const m2 = T.creerMonde(p, hasard(4)), retour = m2.terrain.passages.find(q => q.vers === 'prairie');
  assert.equal(T0.jour, 1, 'aucune nuit ne passe'); assert.equal(m2.joueur.pv, 3); assert.ok(d(m2.joueur, retour) < 5.5); T.traverser(p, 'prairie'); assert.deepEqual(T0.taniere, { x: 30, y: 30 }); assert.equal(T0.region, 'prairie');
}
// Deux peuples amis poussés à bout se liguent et envoient trois costauds ; se faire pardonner d'un seul suffit à défaire la ligue
{
  const { p } = nouvelle('viande', 'solo', 24), Q = p.terre.peuples; assert.deepEqual(ligue(p.terre), []); for (const r of ORDRE) Q[REGIONS[r].clan].c = -50; const l = ligue(p.terre); assert.ok(l.length >= 2); p.terre.ligue = l; const m = T.creerMonde(p, hasard(2)); m.tSituation = m.tZone = 1e9; m.joueur.protege = 99; placer(m.joueur, { x: 60, y: 60 });
  assert.ok(attendre(m, 60, () => rien, v => v.some(e => e.t === 'traque')).some(e => e.t === 'traque')); assert.equal(m.betes.filter(b => b.ligue).length, 3); assert.equal(p.terre.poursuite, p.terre.jour); for (const e of l.slice(1)) Q[e].c = 0; assert.deepEqual(ligue(p.terre), []);
}
// Une dispute entre voisins : prendre parti plaît à l'un, fâche l'autre
{
  const { m, p, j } = nouvelle('algues', 'solo', 25), [b, o] = m.betes.filter(b => b.role === 'clan' && !b.visite); o.espece = 'grognac'; o.visite = true; o.porte = m.terrain.passages[0]; b.dispute = o; o.dispute = b; m.situation = { type: 'dispute', b, autre: o, t: 0, max: 70 }; placer(o, b, 2.4); placer(j, b, 0, 2.4); const [c, k] = [b.c, o.c];
  T.pas(m, dt, { ...rien, action: 'camp' }); assert.ok(b.c > c + 15 && o.c < k - 15 && !m.situation && o.depart);
}
// Chaque région a sa règle
{
  let m, j, vus; for (const ecart of [0, 9]) { ({ m, j } = nouvelle('algues', 'solo', 26)); m.betes = []; m.commere = m.chef = null; m.tPeuple = 1e9; placer(j, { x: 60, y: 40 }); m.tZone = 0; vus = attendre(m, 0.2); assert.ok(vus.some(e => e.t === 'gronde'), 'la terre gronde d’abord'); const pv = j.pv; j.y = m.cavalcade.y + ecart; attendre(m, 9); assert.equal(j.pv < pv, !ecart, ecart ? 'on s’écarte à temps' : 'resté dans la cavalcade'); }
  { const n = nouvelle('viande', 'solo', 26); m = n.m; j = n.j; m.betes = []; m.commere = m.chef = null; m.tPeuple = 1e9; j.pv = j.pvMax = 99; placer(j, { x: 60, y: 40 }); m.tZone = 0; const r = robot('dur', 1, hasard(2)); let b = null; // en attraper un au vol
    vus = attendre(m, 20, (q, t) => { if (q.prise) return r(q, t); b = q.betes.find(o => o.galop && Math.hypot(o.x - j.x, o.y - j.y) < 3); return b ? { x: b.x - j.x, y: b.y - j.y, bond: true } : rien; }, v => v.some(e => e.t === 'gagne')); assert.ok(vus.some(e => e.t === 'prise') && vus.some(e => e.t === 'gagne'), 'une bête attrapée en pleine cavalcade'); }
  const aller = r => { const n = nouvelle('algues', 'solo', 26); T.traverser(n.p, r); const m = T.creerMonde(n.p, hasard(3)); m.tSituation = m.tZone = 1e9; m.joueur.protege = 0; m.betes = m.betes.filter(b => b.role === 'chasseur').slice(0, 1); m.commere = m.chef = m.visiteur = null; m.tPeuple = 1e9; return m; };
  m = aller('bois'); j = m.joueur; const f = m.terrain.lumieres[0], chat = m.betes[0]; for (const [o, vu] of [[f, false], [{ x: 60, y: 9 }, true]]) { if (vu) m.terrain.lumieres = []; placer(j, o); m.terrain.hautes = []; placer(chat, j, 5); Object.assign(chat, { cible: null, repos: 0, tPense: 0, flair: 0 }); T.pas(m, dt, rien); assert.equal(chat.cible === j, vu, vu ? 'dans le noir, il attaque' : 'la lumière protège'); }
  m = aller('crocs'); j = m.joueur; const g = m.terrain.falaises[0]; placer(j, g, 0, 4); m.betes[0].pv = 5; placer(m.betes[0], j, 3, 1); vus = attendre(m, 3, () => ({ ...rien, cri: true })); assert.ok(vus.some(e => e.t === 'eboulis') && vus.some(e => e.t === 'pietine'), 'un cri fait tomber les pierres sur l’ennemi');
  m = aller('marais'); j = m.joueur; m.betes = []; const e = m.terrain.eaux[0]; placer(j, e); m.terrain.feuilles = []; attendre(m, 1, () => ({ x: 1, y: 0 })); assert.ok(j.eau && Math.hypot(j.vx, j.vy) < 3.5, 'on nage, lentement'); m.terrain.feuilles = [{ x: j.x, y: j.y, r: 3 }]; T.pas(m, dt, rien); assert.ok(!j.eau, 'au sec sur un nénuphar');
}
// Quelle que soit la carte tirée au sort, tout se rejoint à pied depuis l'arrivée
for (const r of ORDRE) for (let g = 1; g < 4; g++) {
  const { p } = nouvelle('viande', 'solo', 40 + g); p.terre.graine = g * 7717; if (r !== 'prairie') T.traverser(p, r); const m = T.creerMonde(p, hasard(g)), ter = m.terrain, q = 0.75, N = 2 * ter.L, vus = new Set(), pile = [[Math.round(p.terre.x * 2), Math.round(p.terre.y * 2)]];
  const libre = (x, y) => x > 2.8 && x < ter.L - 2.8 && y > 2.8 && y < ter.H - 2.8 && ter.solides.every(s => Math.hypot(x - s.x, y - s.y) > s.r + q) && (ter.nage || ter.eaux.every(e => Math.hypot((x - e.x) / (e.a + q), (y - e.y) / (e.b + q)) > 1));
  while (pile.length) { const [i, k] = pile.pop(), c = k * N + i; if (vus.has(c) || !libre(i / 2, k / 2)) continue; vus.add(c); pile.push([i + 1, k], [i - 1, k], [i, k + 1], [i, k - 1]); }
  const atteint = (o, d) => { for (let x = -d; x <= d; x += 0.5) for (let y = -d; y <= d; y += 0.5) if (Math.hypot(x, y) <= d && vus.has(Math.round((o.y + y) * 2) * N + Math.round((o.x + x) * 2))) return true; return false; };
  for (const [nom, l, d] of [['le chef', [m.chef], 2], ['la Commère', [m.commere], 2], ['la tanière', [p.terre.taniere], 2.5], ['un passage', ter.passages, 2], ['un buisson', ter.buissons, 2.2], ['un géant', ter.arbres.filter(a => a.geant), 3.5]]) for (const o of l) assert.ok(atteint(o, d), `${r}, carte ${g} : ${nom} (${o.x.toFixed(0)}, ${o.y.toFixed(0)}) hors d’atteinte`);
}
// Trahir un ami : tout le clan se ferme, les autres peuples l'apprennent, et il faut se racheter
{
  const { m, p, j } = nouvelle('viande', 'solo', 11, 'cornes'), P = p.terre.peuples.toupi, b = m.betes.find(b => b.role === 'clan'); P.issue = 'allie'; P.c = 70; b.ami = true; P.amis = [b.nom];
  m.betes = m.betes.filter(o => o === b || o === m.chef); placer(j, b, -3); m.vise = b; m.tVise = 9; const ailleurs = p.terre.peuples.lumignon.c; let k = 0;
  attendre(m, 60, () => (m.choix ? { ...rien, choix: 'epargner' } : m.duel ? { ...rien, geste: k++ % 16 < 6 ? { x: 1, y: 0 } : null } : { ...rien, action: k ? null : 'aborder' }), v => v.some(e => e.t === 'trahison') && v.some(e => e.t === 'rumeur'));
  assert.equal(P.issue, null); assert.ok(P.faute > 0 && P.c < 0 && p.terre.peuples.lumignon.c < ailleurs); assert.equal(T.chefPret(m), null, 'plus d’alliance avant de s’être racheté');
}
// La peur s'use, l'amitié reste
{
  const { p } = nouvelle('viande', 'solo', 12), Q = p.terre.peuples; Q.toupi.issue = 'domine'; Q.toupi.k = 80; Q.lumignon.issue = 'allie'; Q.lumignon.c = 70;
  const l = []; for (let i = 0; i < 14; i++) l.push(...nouveauJour(p.terre, hasard(1))); assert.equal(Q.toupi.issue, null); assert.ok(l.some(n => /révoltent/.test(n.txt))); assert.equal(Q.lumignon.issue, 'allie');
}
// Le dernier d'une espèce : le jeu demande avant, et son absence change la région
{
  const { m, p, j } = nouvelle('viande', 'solo', 13), b = m.betes.find(b => b.role === 'proie'), Q = p.terre.peuples[b.espece]; Q.pop = 1; m.betes = [b]; m.commere = m.chef = null; placer(j, b, -1); j.sens = 1;
  attendre(m, 30, (r => (q, t) => (q.prise ? r(q, t) : q.choix ? rien : { x: b.x - j.x, y: b.y - j.y, bond: true }))(robot('dur', 1, hasard(2))), () => m.choix); assert.equal(m.choix?.type, 'dernier');
  const vus = attendre(m, 1, () => ({ ...rien, choix: 'croquer' })); assert.equal(Q.pop, 0); assert.ok(vus.some(e => e.t === 'disparu')); assert.ok(!T.creerMonde(p, hasard(3)).betes.some(o => o.espece === b.espece), 'on ne le reverra plus');
}

// Mourir : l'ADN est perdu, une pièce reste sur place ; jamais la dernière bouche ni les pattes
{
  const { m, p, j } = nouvelle('viande', 'bande', 14, 'cornes'), tomber = () => { const b = m.betes.find(o => o.role === 'chasseur') ?? m.betes[0]; j.protege = 0; j.pv = 1; b.pv = b.pvMax; placer(b, j, 2); b.cible = j; b.mode = 'chasse'; b.tPense = 9; b.repos = 0; m.tCri = 9; return attendre(m, 90, robot('dur', 0, hasard(6)), () => m.mort || (!m.duel && j.pv === j.pvMax)); };
  p.adn = 50; for (let n = p.bande; n > 0; n--) { tomber(); assert.ok(!m.mort && p.adn >= 50, 'un compagnon prend la relève'); assert.equal(p.bande, n - 1); }
  const n = p.corps.pieces.length; tomber(); assert.ok(m.mort); assert.equal(p.adn, 0); assert.equal(p.perdue.piece.id, 'cornes');
  T.renaitre(m); assert.ok(d(j, p.terre.taniere) < 1); assert.equal(p.corps.pieces.length, n - 1); placer(j, p.perdue); attendre(m, 0.2); assert.equal(p.perdue, null); assert.equal(p.corps.pieces.length, n);
  for (let i = 0; i < 12; i++) { p.terre.equipe = []; m.betes = m.betes.filter(b => !b.allie); if (p.perdue) p.perdue.x = 999; tomber(); if (m.mort) T.renaitre(m); }
  assert.ok(p.corps.pieces.some(q => S.estBouche(q.id)) && p.corps.pieces.some(q => S.estPatte(q.id)));
}
// Hautes herbes : cachée on n'est pas vue, à découvert si
for (const cache of [true, false]) {
  const { m, j } = nouvelle('viande', 'solo', 8), b = m.betes.find(b => b.role === 'chasseur'); m.betes = [b]; placer(j, { x: 60, y: 40 }); m.terrain.hautes = cache ? [{ x: 60, y: 40, r: 3 }] : []; placer(b, j, 5); Object.assign(b, { cible: null, repos: 0, tPense: 0 });
  T.pas(m, dt, rien); T.pas(m, 0.3, rien); assert.equal(b.cible === j, !cache);
}

/** Un joueur moyen, un geste sur cinq raté : il doit régler les quatre régions, puis le Grand Rassemblement. */
function campagne(regime, social, but, graine) {
  const alea = hasard(graine), p = S.nouvellePartie('Robot', regime, social); p.niveau = 5; p.debloque.push('epine'); T.debarquer(p, alea); if (but === 'dur') p.corps.pieces.push(S.P2('cornes'));
  let m = T.creerMonde(p, alea), jouer = robot(but, 0.8, alea); const aller = f => { f(); const q = JSON.parse(JSON.stringify(p)); if (q.terre.porte?.vole) q.terre.porte = null; assert.deepEqual(S.valider(JSON.parse(JSON.stringify(p))).terre, q.terre, 'la sauvegarde garde tout'); m = T.creerMonde(p, alea); jouer = robot(but, 0.8, alea); };
  for (let t = 0; t < 60 * 45; t += dt) {
    T.pas(m, dt, jouer(m, dt));
    let vers = null; for (const e of T.gerer(m)) { if (e.t === 'mort') T.renaitre(m); if (e.t === 'niveau' || e.t === 'trouve') ameliorer(m); if (e.t === 'region') ameliorer(m); if (e.t === 'passage') vers = e.vers; if (e.t === 'commere' && T.toutRegle(p.terre)) vers = 'final'; }
    assert.ok(Number.isFinite(m.joueur.x + m.joueur.y + m.joueur.pv) && m.joueur.pv <= m.joueur.pvMax && m.betes.length < 70 && p.bande === p.terre.equipe.length);
    if (p.terre.final) return { regime, social, but, minutes: +(t / 60).toFixed(1), fin: p.terre.final, morts: p.morts, niveau: p.terre.niveau, relations: ORDRE.map(r => p.terre.peuples[REGIONS[r].clan].issue).join(' ') };
    if (m.fini) m = T.creerMonde(p, alea);
    if (vers) aller(() => (vers === 'final' ? T.rassemblement(p, alea) : T.traverser(p, vers)));
  }
  assert.fail(`le robot ${regime} ${social} ${but} est resté bloqué : ${m.region}, ${T.objectif(m).txt}`);
}
const [,, R, V] = process.argv;
for (const regime of R ? [R] : ['algues', 'viande']) for (const social of V ? [V] : ['solo', 'bande']) console.log(JSON.stringify(campagne(regime, social, (regime === 'algues') === (social === 'solo') ? 'ami' : 'dur', 3)));
console.log('Tout est bon.');
