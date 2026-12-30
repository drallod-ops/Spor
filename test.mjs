// node test.mjs — vérifie les règles et fait jouer un petit robot jusqu'au bout.
import assert from 'node:assert/strict';
import * as S from './sim.js';
import { manette } from './manette.js';

const hasard = g => () => ((g = (g * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
const d = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

// Manette : aucun contact ne la confisque
{
  const j = manette(); j.poser(1, 100, 200); j.glisser(1, 152, 200); assert.equal(j.tient.x, 1);
  j.poser(2, 300, 200); j.glisser(2, 304, 200); j.lever(2); assert.equal(j.tient.id, 1, 'un simple toucher ailleurs ne la vole pas');
  j.poser(3, 150, 200); j.glisser(3, 130, 200); assert.ok(j.tient.id === 3 && j.tient.x < 0, 'le départ du doigt 1 n’a jamais été annoncé : le nouveau doigt dirige');
  j.lever(3); assert.equal(j.tient, null, 'et tout s’arrête quand il se lève');
}
{
  const j = manette(); j.poser(9, 10, 300, true); j.glisser(9, 14, 303); assert.equal(j.tient, null, 'la main posée au bord ne dirige pas');
  j.poser(1, 150, 200); j.glisser(1, 202, 200); j.glisser(9, 45, 300); assert.ok(j.tient.id === 1 && j.tient.x === 1, 'et ne vole pas la manette');
  j.poser(8, 90, 330); j.glisser(8, 104, 330); assert.equal(j.tient.id, 8); j.glisser(1, 204, 200); assert.equal(j.tient.id, 8, 'pas de va-et-vient au moindre tremblement');
  j.glisser(1, 216, 200); assert.ok(j.tient.id === 1 && j.tient.x === 1, 'le pouce la reprend en glissant');
}

// Sauvegarde : aller-retour, et fichier trafiqué
const p0 = S.nouvellePartie('Test', 'algues');
assert.deepEqual(S.valider(JSON.parse(JSON.stringify(p0))), p0);
for (const x of [null, 3, 'a', {}, { v: 2 }, { v: 1, corps: {} }]) assert.equal(S.valider(x), null);
const sale = S.valider({ v: 1, nom: 9, niveau: 99, adn: 'x', corps: { c1: 'url(x)', forme: [NaN, 50], pieces: [{ id: 'constructor' }, { id: 'epine', a: 1e9 }] }, debloque: ['zzz'], perdue: { piece: { id: '__proto__' } } });
assert.equal(sale.niveau, 5);
assert.equal(sale.corps.c1, '#6fd6a8');
assert.deepEqual(sale.corps.pieces.map(p => p.id), ['ventouse', 'epine']);
assert.equal(sale.perdue, null);
assert.equal(sale.social, 'solo');
assert.equal(S.valider({ ...p0, phase: undefined, terre: undefined }).phase, 1, 'les parties d’avant la terre ferme restent lisibles');
assert.equal(S.valider({ ...p0, social: 'bande', bande: 99 }).bande, 2);
assert.deepEqual(S.valider({ ...p0, social: undefined, bande: undefined, generation: undefined, ponte: undefined, nid: { x: 5, y: 5 } }), p0, 'les parties d’avant la reproduction restent lisibles');

// Mort : ADN perdu, dernière pièce laissée sur place, puis récupérée, puis perdue pour de bon
{
  const p = S.nouvellePartie('Test', 'viande'), m = S.creerMonde(p, hasard(1)), rien = { x: 0, y: 0 };
  p.adn = 33; m.joueur.pv = 0; S.pas(m, 1 / 60, rien);
  assert.ok(m.mort); assert.equal(p.adn, 0);
  assert.equal(p.perdue.piece.id, 'flagelle'); assert.equal(p.corps.pieces.length, 2);
  S.renaitre(m); m.betes = []; Object.assign(m.joueur, { x: p.perdue.x, y: p.perdue.y }); S.pas(m, 1 / 60, rien);
  assert.equal(p.perdue, null); assert.equal(p.corps.pieces.length, 3);
  for (let i = 0; i < 6; i++) { m.joueur.pv = 0; S.pas(m, 1 / 60, rien); S.renaitre(m); if (p.perdue) p.perdue.x += 1e5; }
  assert.deepEqual(p.corps.pieces.map(q => q.id), ['machoires'], 'il reste toujours une bouche');
}

// Reproduction : chanter, rejoindre le partenaire, pondre ; la bande se complète
{
  const p = S.nouvellePartie('Test', 'algues', 'bande'), m = S.creerMonde(p, hasard(3)), j = m.joueur;
  p.bande = 1; S.pas(m, 1 / 60, { x: 0, y: 0, chant: true }); assert.equal(m.partenaire, null, 'pas assez d’ADN');
  p.adn = 30; S.pas(m, 1 / 60, { x: 0, y: 0, chant: true }); assert.ok(m.partenaire);
  m.betes = [m.partenaire]; j.x = m.partenaire.x + m.U; j.y = m.partenaire.y; S.gerer(m);
  for (let i = 0; i < 200 && !S.gerer(m).some(e => e.t === 'ponte'); i++) S.pas(m, 1 / 60, { x: 0, y: 0 });
  assert.ok(!m.partenaire && !m.danse && d(p.ponte, j) < 3 * m.U);
  S.naitre(m); assert.equal(p.bande, 2, 'un petit de plus à chaque ponte'); assert.equal(p.generation, 2); assert.equal(m.betes.filter(b => b.membre).length, 2);
  S.naitre(m); assert.equal(p.bande, 2, 'jamais plus que le maximum');
  // La relève : chaque compagnon est une vie, l'ADN n'est perdu qu'à la fin
  for (let reste = 1; reste >= 0; reste--) { m.betes = m.betes.filter(b => b.allie); j.pv = 0; S.pas(m, 1 / 60, { x: 0, y: 0 }); assert.equal(p.bande, reste); assert.ok(!m.mort && p.adn >= 30 && j.pv === j.pvMax); }
  m.betes = []; j.pv = 0; S.pas(m, 1 / 60, { x: 0, y: 0 }); assert.ok(m.mort); assert.equal(p.adn, 0);
  S.renaitre(m); assert.equal(p.bande, 1);
}

// Un herbivore sans épine ne blesse personne, sa bande non plus ; avec une épine, si
for (const armee of [false, true]) {
  const p = S.nouvellePartie('Test', 'algues', 'bande'), m = S.creerMonde(p, hasard(5)), j = m.joueur;
  if (armee) { p.corps.pieces.push({ id: 'epine', a: 0.5, r: 0.5 }); S.majCorps(m); }
  const cible = m.betes.find(b => !b.allie);
  cible.pv = cible.pvMax = 50; j.dir = 0;
  for (let i = 0; i < 90; i++) { m.betes = m.betes.filter(b => b.allie || b === cible); cible.fini = false; cible.x = j.x + j.r + cible.r; cible.y = j.y; S.pas(m, 1 / 60, { x: 1, y: 0, bond: true }); }
  assert.equal(cible.pv < 50, armee, armee ? 'une épine doit blesser' : 'sans arme, pas d’attaque');
}

// Se cacher : immobile dans une grosse algue, le chasseur ne voit rien
{
  const p = S.nouvellePartie('Test', 'algues'), m = S.creerMonde(p, hasard(6)), j = m.joueur, U = m.U;
  p.temps = 99; j.protege = 0;
  const loup = m.betes.find(b => !b.allie); loup.esp = S.ESPECES.find(e => e.nom === 'Croquignol'); loup.r = 1.42 * U;
  const g = { x: j.x, y: j.y, r: 2 * U, reste: 10, max: 10, t: 0, ph: 0, jardin: null };
  const vu = cache => { m.grosses = cache ? [g] : []; m.betes = [loup]; m.miettes = []; Object.assign(loup, { x: j.x + 6 * U, y: j.y, cible: null, mode: 'balade', tPense: 0, repos: 0 }); j.tMache = 0; S.pas(m, 1 / 60, { x: 0, y: 0 }); return loup.cible === j; };
  assert.equal(vu(true), false); assert.equal(vu(false), true);
  // Même s'il nage droit sur la cachette, il doit presque toujours passer à côté
  let blesses = 0;
  for (let k = 0; k < 40; k++) {
    const pv = j.pv = j.pvMax;
    m.grosses = [{ ...g, x: j.x, y: j.y }]; m.betes = [loup]; m.miettes = []; m.tPeuple = 1e9; j.protege = 0;
    Object.assign(loup, { x: j.x + Math.cos(k) * 10 * U, y: j.y + Math.sin(k) * 10 * U, cap: k + Math.PI, cible: null, mode: 'balade', tPense: 0, repos: 0, tCharge: 0, arme: 0, chasse: 0 });
    for (let i = 0; i < 480 && j.pv === pv; i++) S.pas(m, 1 / 60, { x: 0, y: 0 });
    if (j.pv < pv) blesses++;
  }
  assert.ok(blesses <= 6, `blessé ${blesses} fois sur 40 dans une cachette`);
}

// Dans une grosse algue, on mange même la bouche tournée vers l'extérieur
{
  const p = S.nouvellePartie('Test', 'algues'), m = S.creerMonde(p, hasard(8)), j = m.joueur, U = m.U;
  m.betes = []; m.miettes = []; m.tPeuple = 1e9; j.dir = 0;
  m.grosses = [{ x: j.x - 1.2 * U, y: j.y, r: 1.8 * U, reste: 5, max: 5, t: 0, ph: 0, jardin: null }];
  for (let i = 0; i < 180; i++) S.pas(m, 1 / 60, { x: 0, y: 0 });
  assert.equal(p.croissance, 5, 'l’algue doit être entièrement mangée');
}

// Ce que la bande mange ou tue remplit la jauge
{
  const p = S.nouvellePartie('Test', 'viande', 'bande'), m = S.creerMonde(p, hasard(9)), j = m.joueur, U = m.U;
  const ami = m.betes.find(b => b.membre), proie = m.betes.find(b => !b.allie);
  const seul = betes => { m.betes = betes; m.grosses = []; m.tPeuple = 1e9; };
  seul([ami]); Object.assign(ami, { x: j.x - 2.5 * U, y: j.y, tPense: 0 });
  m.miettes = [{ type: 'viande', n: 2, x: ami.x - 0.5 * U, y: ami.y, vx: 0, vy: 0, r: 0.2 * U, ph: 0 }];
  for (let i = 0; i < 120; i++) S.pas(m, 1 / 60, { x: 0, y: 0 });
  assert.equal(p.croissance, 2, 'le repas d’un compagnon compte en entier');
  seul([ami, proie]); m.miettes = [];
  Object.assign(proie, { esp: S.ESPECES.find(e => e.nom === 'Gloupy'), r: U, pv: 0.1, x: ami.x + 1.6 * U, y: ami.y + 3 * U, fini: false, tMal: 0 });
  for (let i = 0; i < 240 && !proie.fini; i++) { m.visee = proie; m.tVisee = 1; j.x = ami.x - 3 * U; j.y = ami.y; S.pas(m, 1 / 60, { x: 0, y: 0 }); }
  assert.ok(proie.fini && p.croissance >= 5, `la victoire d’un compagnon compte (${p.croissance})`);
}

// Un robot médiocre doit pouvoir finir la phase, dans les deux régimes
function robot(regime, social, graine) {
  const p = S.nouvellePartie('Robot', regime, social), m = S.creerMonde(p, hasard(graine)), j = m.joueur, dt = 1 / 30;
  const envies = ['epine', 'cils', 'propulseur', 'grandsyeux', 'carapace', 'electrique', 'poison', 'flagelle'];
  const paliers = [];
  let releves = 0, conquis = 0, e = { x: 0, y: 0 };
  for (let k = 0; k < 90 * 60 * 30; k++) {
    if (k % 6 === 0) {
      const U = m.U, vers = (c, v = 1) => { const n = d(c, j) || 1; return { x: (c.x - j.x) / n * v, y: (c.y - j.y) / n * v }; };
      const garde = S.arme(m) && j.pv > 3 && m.jardin && !m.jardin.conquis && d(m.jardin, j) < 45 * U && m.betes.filter(b => b.jardin === m.jardin && b.esp.humeur === 'gardien').sort((a, b) => d(a, j) - d(b, j))[0];
      const danger = m.betes.filter(b => b.cible === j && !(garde && b.jardin) && d(b, j) < 5 * U + b.r)[0], abri = m.grosses.find(g => d(g, j) < g.r * 0.8);
      const achat = p.corps.pieces.length < S.places(p.niveau) && envies.find(id => p.debloque.includes(id) && p.adn >= S.prix(p, id) && !p.corps.pieces.some(q => q.id === id));
      const charge = (c, port) => ({ ...vers(c), bond: d(c, j) < port * U + j.r + c.r });
      if (danger && abri && !danger.arme && d(danger, j) > 2.5 * U + danger.r) e = { x: 0, y: 0 };
      else if (danger) { const v = vers(danger); e = { x: -v.x, y: -v.y, bond: danger.arme > 0 && danger.arme < 0.2, zap: true }; }
      else if (m.surface) e = { x: 0, y: -1 };
      else if (m.partenaire) e = vers(m.partenaire);
      else if (achat && S.peutChanter(m)) e = { x: 0, y: 0, chant: true };
      else if (garde) e = charge(garde, 2);
      else {
        const pese = (o, k) => ({ o, s: d(o, j) * k }), mets = m.miettes.filter(f => (f.type === 'algue' ? m.st.plantes : m.st.viande)).map(f => pese(f, 1));
        if (m.st.plantes) mets.push(...m.grosses.filter(g => !g.jardin || g.jardin.conquis).map(g => pese(g, 0.45)));
        if (m.st.viande) mets.push(...m.betes.filter(b => !b.allie && !b.jardin && b.esp.humeur !== 'chasseur' && b.r < j.r * 0.95).map(b => pese(b, 0.7)));
        if (m.capsule && d(m.capsule, j) < 30 * U) mets.push(pese(m.capsule, 0.4));
        const but = mets.sort((a, b) => a.s - b.s)[0]?.o;
        e = !but ? { x: 1, y: 0 } : but.esp ? (d(but, j) < 4.5 * U ? { ...charge(but, 2.2), ...vers(but, 0.55) } : vers(but)) : but.max && d(but, j) < but.r * 0.7 ? { x: 0, y: 0 } : vers(but);
      }
    }
    S.pas(m, dt, e);
    for (const ev of S.gerer(m)) {
      if (ev.t === 'niveau') paliers.push((p.temps / 60).toFixed(1));
      if (ev.t === 'releve') releves++;
      if (ev.t === 'conquis') conquis++;
      if (ev.t === 'ponte') {
        for (const id of envies) if (p.corps.pieces.length < S.places(p.niveau) && p.debloque.includes(id) && p.adn >= S.prix(p, id) && !p.corps.pieces.some(q => q.id === id)) { p.adn -= S.prix(p, id); p.corps.pieces.push({ id, a: S.PIECES[id].a, r: 0.55 }); }
        S.naitre(m);
      }
    }
    if (m.mort) S.renaitre(m);
    assert.ok(Number.isFinite(j.x + j.y + j.vx + j.dir) && m.betes.length < 70 && m.miettes.length < 400);
    if (p.fini) return { regime, social, minutes: +(p.temps / 60).toFixed(1), paliers, morts: p.morts, releves, conquis, generations: p.generation, style: S.styleDominant(p), pieces: p.corps.pieces.length, trouvees: p.debloque.length };
  }
  assert.fail(`le robot ${regime} ${social} n'a pas fini : niveau ${p.niveau}, ${p.morts} morts`);
}
const [,, R, V] = process.argv; // « node test.mjs viande bande » pour un seul style
for (const regime of R ? [R] : ['algues', 'viande']) for (const social of V ? [V] : ['solo', 'bande']) for (const g of [1, 7, 42]) console.log(JSON.stringify(robot(regime, social, g)));
console.log('Tout est bon.');
