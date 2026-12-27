// node test.mjs — vérifie les règles et fait jouer un petit robot jusqu'au bout.
import assert from 'node:assert/strict';
import * as S from './sim.js';

const hasard = g => () => ((g = (g * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
const d = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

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
assert.equal(S.valider({ ...p0, social: 'bande', bande: 99 }).bande, 3);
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
  S.naitre(m); assert.equal(p.bande, 3); assert.equal(p.generation, 2); assert.equal(m.betes.filter(b => b.membre).length, 3);
  // La relève : chaque compagnon est une vie, l'ADN n'est perdu qu'à la fin
  for (let reste = 2; reste >= 0; reste--) { m.betes = m.betes.filter(b => b.allie); j.pv = 0; S.pas(m, 1 / 60, { x: 0, y: 0 }); assert.equal(p.bande, reste); assert.ok(!m.mort && p.adn >= 30 && j.pv === j.pvMax); }
  m.betes = []; j.pv = 0; S.pas(m, 1 / 60, { x: 0, y: 0 }); assert.ok(m.mort); assert.equal(p.adn, 0);
  S.renaitre(m); assert.equal(p.bande, 2);
}

// Un robot médiocre doit pouvoir finir la phase, dans les deux régimes
function robot(regime, social, graine) {
  const p = S.nouvellePartie('Robot', regime, social), m = S.creerMonde(p, hasard(graine)), j = m.joueur, dt = 1 / 30;
  const envies = ['epine', 'cils', 'propulseur', 'grandsyeux', 'carapace', 'electrique', 'poison', 'flagelle'];
  const paliers = [];
  let releves = 0, e = { x: 0, y: 0 };
  for (let k = 0; k < 90 * 60 * 30; k++) {
    if (k % 6 === 0) {
      const U = m.U, vers = c => { const n = d(c, j) || 1; return { x: (c.x - j.x) / n, y: (c.y - j.y) / n }; };
      const danger = m.betes.filter(b => b.cible === j && d(b, j) < 5 * U + b.r)[0];
      const achat = p.corps.pieces.length < S.places(p.niveau) && envies.find(id => p.debloque.includes(id) && p.adn >= S.prix(p, id) && !p.corps.pieces.some(q => q.id === id));
      if (danger) { const v = vers(danger); e = { x: -v.x, y: -v.y, bond: danger.arme > 0 && danger.arme < 0.2, zap: true }; }
      else if (m.surface) e = { x: 0, y: -1 };
      else if (m.partenaire) e = vers(m.partenaire);
      else if (achat && S.peutChanter(m)) e = { x: 0, y: 0, chant: true };
      else {
        const mets = m.miettes.filter(f => (f.type === 'algue' ? m.st.plantes : m.st.viande));
        if (m.st.viande) mets.push(...m.betes.filter(b => !b.allie && b.r < j.r * 0.78));
        if (m.capsule && d(m.capsule, j) < 30 * U) mets.push(...[m.capsule].map(c => ({ x: c.x, y: c.y, bonus: 1 })));
        const but = mets.sort((a, b) => d(a, j) * (a.bonus ? 0.4 : 1) - d(b, j) * (b.bonus ? 0.4 : 1))[0];
        e = but ? vers(but) : { x: 1, y: 0 };
      }
    }
    S.pas(m, dt, e);
    for (const ev of S.gerer(m)) {
      if (ev.t === 'niveau') paliers.push((p.temps / 60).toFixed(1));
      if (ev.t === 'releve') releves++;
      if (ev.t === 'ponte') {
        for (const id of envies) if (p.corps.pieces.length < S.places(p.niveau) && p.debloque.includes(id) && p.adn >= S.prix(p, id) && !p.corps.pieces.some(q => q.id === id)) { p.adn -= S.prix(p, id); p.corps.pieces.push({ id, a: S.PIECES[id].a, r: 0.55 }); }
        S.naitre(m);
      }
    }
    if (m.mort) S.renaitre(m);
    assert.ok(Number.isFinite(j.x + j.y + j.vx + j.dir) && m.betes.length < 60 && m.miettes.length < 400);
    if (p.fini) return { regime, social, minutes: +(p.temps / 60).toFixed(1), paliers, morts: p.morts, releves, generations: p.generation, style: S.styleDominant(p), pieces: p.corps.pieces.length, trouvees: p.debloque.length };
  }
  assert.fail(`le robot ${regime} ${social} n'a pas fini : niveau ${p.niveau}, ${p.morts} morts`);
}
const [,, R, V] = process.argv; // « node test.mjs viande bande » pour un seul style
for (const regime of R ? [R] : ['algues', 'viande']) for (const social of V ? [V] : ['solo', 'bande']) for (const g of [1, 7, 42]) console.log(JSON.stringify(robot(regime, social, g)));
console.log('Tout est bon.');
