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
{ // le banc est borné, et une partie d'avant la mer réaliste repart avec un vrai banc
  const b0 = S.nouvellePartie('Test', 'algues', 'bande'), plein = S.tailleBande(b0);
  assert.equal(S.valider({ ...b0, bande: 99 }).bande, plein); assert.equal(S.valider({ ...b0, bande: 0 }).bande, 0);
  assert.equal(S.valider({ ...b0, bande: 0, mer: undefined }).bande, plein / 2);
}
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
  const plein = S.tailleBande(p); p.bande = plein - 1; S.pas(m, 1 / 60, { x: 0, y: 0, chant: true }); assert.equal(m.partenaire, null, 'pas assez d’ADN');
  p.adn = 30; S.pas(m, 1 / 60, { x: 0, y: 0, chant: true }); assert.ok(m.partenaire);
  m.betes = [m.partenaire]; j.x = m.partenaire.x + m.U; j.y = m.partenaire.y; S.gerer(m);
  for (let i = 0; i < 200 && !S.gerer(m).some(e => e.t === 'ponte'); i++) S.pas(m, 1 / 60, { x: 0, y: 0 });
  assert.ok(!m.partenaire && !m.danse && d(p.ponte, j) < 3 * m.U);
  S.naitre(m); assert.equal(p.bande, plein, 'le banc grandit à chaque ponte, jamais plus que le maximum'); assert.equal(p.generation, 2); assert.equal(m.betes.filter(b => b.membre).length, plein);
  // La relève : chaque compagnon est une vie, l'ADN n'est perdu qu'à la fin
  for (let reste = plein - 1; reste >= 0; reste--) { m.betes = m.betes.filter(b => b.allie); j.pv = 0; p.adn = 30; S.pas(m, 1 / 60, { x: 0, y: 0 }); assert.equal(p.bande, reste); assert.ok(!m.mort && p.adn >= 30 && j.pv === j.pvMax); }
  m.betes = []; j.pv = 0; S.pas(m, 1 / 60, { x: 0, y: 0 }); assert.ok(m.mort); assert.equal(p.adn, 0);
  S.renaitre(m); assert.equal(p.bande, plein / 2);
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
  const loup = m.betes.find(b => !b.allie); Object.assign(loup, { esp: S.ESPECES.find(e => e.nom === 'Croquignol'), r: 1.42 * U, chef: null, affut: null });
  const g = { x: j.x, y: j.y, r: 2 * U, reste: 10, max: 10, t: 0, ph: 0, jardin: null };
  const vu = cache => { m.grosses = cache ? [g] : []; m.betes = [loup]; m.miettes = []; Object.assign(loup, { x: j.x + 6 * U, y: j.y, cible: null, mode: 'balade', tPense: 0, repos: 0 }); j.tMache = 0; S.pas(m, 1 / 60, { x: 0, y: 0 }); return loup.cible === j; };
  assert.equal(vu(true), false); assert.equal(vu(false), true);
  // Même s'il nage droit sur la cachette, il doit presque toujours passer à côté
  let blesses = 0;
  for (let k = 0; k < 40; k++) {
    const pv = j.pv = j.pvMax;
    m.grosses = [{ ...g, x: j.x, y: j.y }]; m.betes = [loup]; m.miettes = []; m.tPeuple = 1e9; j.protege = 0;
    Object.assign(loup, { x: j.x + Math.cos(k) * 10 * U, y: j.y + Math.sin(k) * 10 * U, cap: k + Math.PI, cible: null, mode: 'balade', tPense: 0, repos: 0, tCharge: 0, arme: 0, souffle: 1, fuite: 0, curee: null, pre: null });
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
  Object.assign(proie, { esp: S.ESPECES.find(e => e.nom === 'Gloupy'), r: U, pv: 0.1, x: ami.x + 1.6 * U, y: ami.y + 3 * U, fini: false, tMal: 0, sonne: 9, chef: null, affut: null });
  for (let i = 0; i < 240 && !proie.fini; i++) { m.visee = proie; m.tVisee = 1; j.x = ami.x - 3 * U; j.y = ami.y; S.pas(m, 1 / 60, { x: 0, y: 0 }); }
  const k = m.carcasses[0]; assert.ok(proie.fini && k && p.tues.Gloupy === 1, 'la meute abat une proie');
  for (let i = 0; i < 300; i++) { j.x = k.x + k.r + 2 * U; j.y = k.y; Object.assign(ami, { x: k.x, y: k.y }); S.pas(m, 1 / 60, { x: 0, y: 0 }); }
  assert.ok(p.croissance >= 4, `la carcasse que mange un compagnon compte (${p.croissance})`);
}

// La loi du nombre, le bond du costaud, le banc qui éclate, le ventre plein, les carcasses
{
  const rien = { x: 0, y: 0 }, bete = (m, nom, x, y, o) => { const U = m.U, j = m.joueur, b = Object.assign(m.betes.find(b => !b.allie) ?? assert.fail(), { esp: S.ESPECES.find(e => e.nom === nom) }); return { ...b, corps: b.esp.corps, st: S.stats(b.esp.corps), x: j.x + x * U, y: j.y + y * U, r: U, pv: 9, pvMax: 9, vx: 0, vy: 0, chef: null, affut: null, jardin: null, cible: null, mode: 'balade', tPense: 0, repos: 0, repu: 0, fuite: 0, ventre: 0, ...o }; };
  const scene = (regime, social) => { const p = S.nouvellePartie('Test', regime, social), m = S.creerMonde(p, hasard(4)); p.temps = 99; m.joueur.protege = 0; m.tPeuple = m.tVisite = 1e9; m.grosses = []; m.miettes = []; return m; };
  let m = scene('algues', 'solo'), j = m.joueur, a = bete(m, 'Croquignol', 5, 0), b = bete(m, 'Croquignol', 5, 2);
  m.betes = [a]; S.pas(m, 1 / 60, rien); assert.equal(a.cible, null, 'un chasseur de notre taille n’ose pas venir seul');
  a.tPense = 0; m.betes = [a, b]; S.pas(m, 1 / 60, rien); assert.ok(a.cible === j && b.cible === j, 'à deux, ils osent');
  Object.assign(a, { x: j.x + 2.6 * m.U, y: j.y, arme: 0.3, moral: 2 }); m.betes = [a]; const pv = a.pv;
  for (let i = 0; i < 20; i++) S.pas(m, 1 / 60, { x: 1, y: 0, bond: i === 0 || i === 1 });
  assert.ok(a.sonne > 0 && a.moral === 1 && a.pv === pv && j.pv === j.pvMax, 'le bond du costaud repousse sans blesser');
  m = scene('algues', 'bande'); a = bete(m, 'Croquignol', 3, 0, { arme: 0.3, mode: 'chasse', cible: m.joueur, tPense: 9 }); m.betes = [...m.betes.filter(b => b.membre), a];
  S.pas(m, 1 / 60, { x: -1, y: 0, bond: true }); assert.ok(a.sonne > 0 && !a.cible && !a.arme, 'le banc éclate, le chasseur est perdu');
  // Un poisson croqué, c'est un de moins dans le banc, et le chasseur digère
  const n = m.partie.bande, v = m.betes.find(b => b.membre); m.betes = [v, a]; Object.assign(a, { sonne: 0, cible: v, mode: 'chasse', tPense: 9, tCharge: 0.3, tMord: 0, vx: 0, vy: 0, dir: 0, x: v.x - a.r * 0.8, y: v.y });
  S.pas(m, 1 / 60, rien); assert.equal(m.partie.bande, n - 1); assert.ok(v.fini && a.repos > 10 && !a.cible, 'repu, il ne chasse plus');
  // Une grosse proie laisse une carcasse, qu'on mange sur place
  m = scene('viande', 'solo'); j = m.joueur; a = bete(m, 'Gloupy', 0, -2, { r: 1.2 * m.U, pv: 0.1 }); m.betes = [a]; j.dir = -Math.PI / 2;
  for (let i = 0; i < 30 && !m.carcasses.length; i++) S.pas(m, 1 / 60, { x: 0, y: -1 });
  const k = m.carcasses[0], avant = m.partie.croissance; assert.ok(k.reste > 3);
  for (let i = 0; i < 300; i++) { j.x = k.x; j.y = k.y; S.pas(m, 1 / 60, rien); } assert.ok(m.partie.croissance >= avant + 4 && k.reste === 0, 'la carcasse nourrit');
}

// Un robot médiocre doit pouvoir finir la phase, dans les deux régimes. Il réagit à une charge sur deux.
function robot(regime, social, graine) {
  const alea = hasard(graine), p = S.nouvellePartie('Robot', regime, social), m = S.creerMonde(p, alea), j = m.joueur, dt = 1 / 30, solo = social === 'solo';
  const envies = ['epine', 'cils', 'propulseur', 'grandsyeux', 'carapace', 'electrique', 'poison', 'flagelle'];
  const paliers = [];
  let releves = 0, perdus = 0, conquis = 0, e = { x: 0, y: 0 }, elan = null, bon = false, delai = 0;
  for (let k = 0; k < 90 * 60 * 30; k++) {
    const U = m.U, vers = (c, v = 1) => { const n = d(c, j) || 1; return { x: (c.x - j.x) / n * v, y: (c.y - j.y) / n * v }; };
    const charge = (c, port) => ({ ...vers(c), bond: d(c, j) < port * U + j.r + c.r });
    const h = m.assauts.filter(b => d(b, j) < 6 * U + b.r).sort((a, b) => d(a, j) - d(b, j))[0];
    if (h !== elan) { elan = h; bon = h && alea() < 0.5; delai = 0.18 + alea() * 0.25; }
    if (elan && (delai -= dt) <= 0 && bon) { bon = false; const v = vers(elan, solo ? 1 : -1); e = { ...v, bond: true, zap: true }; } // le costaud fonce dedans, le banc éclate
    else if (k % 6) e = { x: e.x, y: e.y };
    else {
      const garde = S.arme(m) && (solo ? j.pv : p.bande) > 4 && m.jardin && !m.jardin.conquis && d(m.jardin, j) < 45 * U && m.betes.filter(b => b.jardin === m.jardin && b.esp.humeur === 'gardien').sort((a, b) => d(a, j) - d(b, j))[0];
      const danger = m.betes.filter(b => !b.allie && b.cible && (b.cible.joueur || b.cible.allie) && !b.jardin && d(b, j) < 7 * U + b.r).sort((a, b) => d(a, j) - d(b, j))[0], abri = m.grosses.find(g => d(g, j) < g.r * 0.7);
      const achat = p.corps.pieces.length < S.places(p.niveau) && envies.find(id => p.debloque.includes(id) && p.adn >= S.prix(p, id) && !p.corps.pieces.some(q => q.id === id));
      if (danger && !elan && m.st.plantes && abri && d(danger, j) > 3 * U + danger.r) e = { x: 0, y: 0 };
      else if (danger && !elan && danger.r > j.r * 1.5) e = vers(danger, -1);
      else if (m.surface) e = { x: 0, y: -1 };
      else if (m.partenaire) e = vers(m.partenaire);
      else if (achat && S.peutChanter(m)) e = { x: 0, y: 0, chant: true };
      else if (garde) e = charge(garde, 2);
      else {
        const pese = (o, k) => ({ o, s: d(o, j) * k }), mets = m.miettes.filter(f => (f.type === 'algue' ? m.st.plantes : m.st.viande)).map(f => pese(f, 1));
        if (m.st.plantes) mets.push(...m.grosses.filter(g => !g.jardin || g.jardin.conquis).map(g => pese(g, 0.45)));
        if (m.st.viande) mets.push(...m.carcasses.filter(k => k.reste > 0).map(k => pese(k, 0.3)), ...m.betes.filter(b => !b.allie && !b.jardin && !b.cachee && !['chasseur', 'grognon'].includes(b.esp.humeur) && !b.st.poison && !b.st.epines && b.r < j.r * (solo ? 0.95 : 1.3)).map(b => pese(b, 0.7)));
        if (m.capsule && d(m.capsule, j) < 30 * U) mets.push(pese(m.capsule, 0.4));
        const but = mets.sort((a, b) => a.s - b.s)[0]?.o;
        e = !but ? { x: 1, y: 0 } : but.esp ? (d(but, j) < 4.5 * U ? { ...charge(but, 2.2), ...vers(but, 0.55) } : vers(but)) : but.max && d(but, j) < but.r * 0.7 ? { x: 0, y: 0 } : vers(but);
      }
    }
    S.pas(m, dt, e);
    for (const ev of S.gerer(m)) {
      if (ev.t === 'niveau') paliers.push((p.temps / 60).toFixed(1));
      if (ev.t === 'releve') releves++;
      if (ev.t === 'compagnon') perdus++;
      if (ev.t === 'conquis') conquis++;
      if (ev.t === 'ponte') {
        for (const id of envies) if (p.corps.pieces.length < S.places(p.niveau) && p.debloque.includes(id) && p.adn >= S.prix(p, id) && !p.corps.pieces.some(q => q.id === id)) { p.adn -= S.prix(p, id); p.corps.pieces.push({ id, a: S.PIECES[id].a, r: 0.55 }); }
        S.naitre(m);
      }
    }
    if (m.mort) S.renaitre(m);
    assert.ok(Number.isFinite(j.x + j.y + j.vx + j.dir) && m.betes.length < 90 && m.miettes.length < 400);
    if (p.fini) return { regime, social, minutes: +(p.temps / 60).toFixed(1), paliers, morts: p.morts, releves, perdus, conquis, generations: p.generation, style: S.styleDominant(p), pieces: p.corps.pieces.length, trouvees: p.debloque.length };
  }
  assert.fail(`le robot ${regime} ${social} n'a pas fini : niveau ${p.niveau}, ${p.morts} morts`);
}
const [,, R, V] = process.argv; // « node test.mjs viande bande » pour un seul style
for (const regime of R ? [R] : ['algues', 'viande']) for (const social of V ? [V] : ['solo', 'bande']) for (const g of [1, 7, 42]) console.log(JSON.stringify(robot(regime, social, g)));
console.log('Tout est bon.');
