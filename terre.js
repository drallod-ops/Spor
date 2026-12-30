// La terre ferme : quatre régions, la cueillette, la chasse et la vie des clans. Règles sans affichage (voir test-terre.mjs).
import { P2, PIECES, PIECES2, DE_BASE2, VERS_TERRE, MODES, PRIX_CHANT, camper, capacite, estBouche, estPatte, styleDominant } from './sim.js';
import { REGIONS, ORDRE, NATURE, PASSAGES, NOMS_BANDE, CHOSES, L, H, affinite, creerTerrain, clanDe } from './regions.js';
import { CARACTERES, COMBIEN, SEUIL_AMI, SEUIL_CRAINTE, adoucir, apprendre, attitude, effet, envouloir, famine, ligue, nouveauJour, nouveauxPeuples, perte, rancune, reglee, retentir } from './social.js';
import { ouvrir, pasDuel, prestance, zoneDe } from './duel.js';

const TAU = Math.PI * 2;
const borne = (v, a, b) => Math.max(a, Math.min(b, v));
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const ecart = (a, b) => dist(a, b) - (a.r ?? 0) - (b.r ?? 0);
const vitesse = b => Math.hypot(b.vx, b.vy);

export const NIVEAUX2 = ['Tout mouillé', 'Curieux', 'Débrouillard', 'Rusé', 'Légendaire'];
export const SEUILS2 = [90, 200, 340, 520, 760];
export const tailleBande = p => (p.social === 'bande' ? Math.min(5, p.terre.niveau + 1) : 0);
const PETITS = ['Pitchoune', 'Bouton', 'Miette', 'Puce', 'Biquet', 'Pépin', 'Crevette', 'Noisette'];

/** Sortie de l'eau : la bouche devient une bouche de terre, les yeux et l'armure restent, tout ce qui servait à nager tombe et est remboursé. Renvoie ce qui tombe. */
export function debarquer(p, alea = Math.random) {
  const heritage = styleDominant(p), a = id => p.corps.pieces.some(q => q.id === id), l = p.corps.pieces, garde = l.filter((q, i) => VERS_TERRE[q.id] === q.id && l.findIndex(o => o.id === q.id) === i), tombe = l.filter(q => !garde.includes(q)).map(q => q.id), prix = MODES[p.social].prix;
  p.phase = 2; p.corps.posture = 'quatre';
  p.corps.pieces = [P2(a('trompe') || (a('machoires') && a('ventouse')) ? 'gourmande' : a('machoires') ? 'crocs' : 'molaires'), ...garde.map(q => P2(q.id))]; camper(p.corps);
  p.adn = Math.max(p.adn + tombe.filter(id => !estBouche(id)).reduce((s, id) => s + PIECES[id].cout * prix, 0), 60 * prix); // de quoi se faire un vrai corps de terre
  p.corps.forme = [...p.corps.forme.slice(0, 5), 1];
  p.debloque = Object.keys(PIECES2).filter(id => DE_BASE2.includes(id) || p.debloque.some(v => VERS_TERRE[v] === id));
  p.terre = nouvelleTerre(alea, heritage);
  p.bande = p.social === 'bande' ? 2 : 0; p.terre.equipe = NOMS_BANDE.slice(0, p.bande).map(nom => ({ nom, loy: 70 }));
  p.perdue = null; p.pret = p.fini = false; return tombe;
}
export function nouvelleTerre(alea, heritage) {
  const graine = 1 + Math.floor(alea() * 1e9), A = creerTerrain('prairie', graine).arrivee;
  return { v: 3, atelier: false, niveau: 1, croissance: 0, temps: 0, jour: 1, region: 'prairie', graine, taniere: null, tanieres: {}, x: A.x, y: A.y, pv: null, petits: 0, equipe: [], heritage, peuples: nouveauxPeuples(), echos: [], dettes: [], vengeurs: [], invites: [], ligue: [], poursuite: 0, vues: ['prairie'], gardes: [], porte: null, don: 0, amadouee: false, rassemblement: false, final: null };
}

export function stats(p) {
  const n = (id, max = 9) => Math.min(max, p.corps.pieces.filter(q => q.id === id).length), solo = p.social === 'solo';
  const bouche = n('crocs') ? 1.1 : n('gourmande') ? 0.6 : 0, cornes = 0.85 * n('cornes', 2), pose = p.corps.posture;
  return {
    plantes: !n('crocs'), viande: n('crocs') + n('gourmande') > 0,
    force: (bouche + cornes) * (1 + 0.12 * n('grossespattes', 2)) * (solo ? 1.3 : 0.85),
    vitesse: ({ coureur: 1.07, six: 0.96 }[pose] ?? 1) * (1 + 0.1 * n('longuespattes', 2)) * (1 - 0.06 * n('carapace', 2)) * (1 - 0.05 * n('grossespattes', 2)),
    pvMax: 5 + (solo ? 2 : 0) + n('carapace', 2) + n('grossespattes', 1) + (pose === 'six' ? 1 : 0),
    recharge: 1.5 * (1 - 0.28 * n('ressorts', 2)), bond: (1 + 0.22 * n('ressorts', 2)) * MODES[p.social].bond,
    lecture: n('grandsyeux') ? 1.14 : 1, vue: n('grandsyeux') ? 1.15 : n('tiges') ? 1.1 : n('petitsyeux') ? 1 : 0.85,
    panache: (pose === 'debout' ? 0.06 : 0) + 0.1 * n('cornes', 2) + 0.09 * n('grossespattes', 2) + 0.06 * n('carapace', 2) + 0.05 * n('crocs', 1) + 0.04 * n('plumes', 1),
    esquive: 1 + 0.4 * n('queue', 1) + (pose === 'quatre' ? 0.12 : 0), bras: n('bras') > 0, plumes: n('plumes') > 0, oreilles: n('oreilles') > 0, alerte: n('tiges') > 0,
    carapace: n('carapace') > 0, poison: n('poison') > 0, electrique: n('electrique') > 0,
  };
}
export const arme = m => m.st.force > 0;

// ───────────── Le monde ─────────────

const evt = (m, t, o = {}) => m.evts.push({ t, ...o });
export const gerer = m => m.evts.splice(0);
export const peuple = (m, e = m.R.clan) => m.partie.terre.peuples[clanDe(e)];
const CARS = Object.keys(CARACTERES);
export const caractere = nom => CARS[[...nom].reduce((a, c) => (a * 31 + c.charCodeAt(0)) % 9973, 7) % CARS.length];
/** Une émotion passagère : visage et bulle. */
export const emouvoir = (b, h, bulle, t = 1.8) => { b.emo = { h, bulle: bulle ? [].concat(bulle) : null, t }; };

export function creerMonde(partie, alea = Math.random) {
  const T = partie.terre, R = REGIONS[T.region], ter = creerTerrain(T.region, T.graine);
  T.taniere ??= T.tanieres[T.region] ?? { ...ter.taniere };
  const m = { partie, alea, region: T.region, R, terrain: ter, t: 0, evts: [], betes: [], carcasses: [], objets: [], traces: [], capsule: null, tCapsule: 25, mort: false, partenaire: null, danse: 0, dodo: 0, tChant: 0, tCri: 0, duel: null, choix: null, prise: null, ordre: null, tVoleur: 0, situation: null, tSituation: 28, final: null, alarme: 0, bagarre: null, passe: null, visiteur: null, tVisite: 0, tLigue: 22, chutes: [], tZone: 35 + alea() * 30, cavalcade: null };
  m.joueur = { joueur: true, x: T.x, y: T.y, vx: 0, vy: 0, r: 1, sens: 1, pv: 1, pvMax: 1, bouche: 0, protege: 4, faim: 0, tMal: 0, tCharge: 0, tRechargeBond: 0, elan: 0, cachee: false, tapi: false, dresse: 0, chasseurs: 0, porte: T.porte };
  m.secourir = d => secourir(m, d); m.alarmer = d => { if (!sport(m, d.b)) d.file = alerter(m, d.b); }; m.marchandise = () => marchandise(m); m.conclure = s => conclure(m, s);
  majCorps(m); rassembler(m); m.joueur.pv = borne(T.pv ?? 99, 1, m.joueur.pvMax);
  if (T.rassemblement && T.region === 'prairie') { assembler(m); return m; }

  const V = ter.village, P = peuple(m);
  P.noms ??= NATURE[R.clan].noms.slice(0, P.pop);
  P.noms = P.noms.slice(0, P.pop); while (P.noms.length < P.pop) P.noms.push(NATURE[R.clan].noms.find(n => !P.noms.includes(n)) ?? `Petit ${NATURE[R.clan].nom} ${P.noms.length}`);
  P.noms.slice(0, 7).forEach((nom, i) => villageois(m, nom, i));
  if (P.pop > 0) { const c = m.chef = creerBete(m, R.chef, V.x, V.y - 1.4, { nom: NATURE[R.chef].nom }); c.poste = { x: V.x, y: V.y - 1.4 }; c.ami = P.issue === 'allie'; c.plie = P.issue === 'domine'; }
  m.troupeaux = ter.troupeaux.map(([espece, x, y], i) => ({ espece, x, y, bx: x, by: y, i, tBut: 0, fuite: 0, tTrace: 0 }));
  for (const e of R.proies) { const l = m.troupeaux.filter(t => t.espece === e); for (let i = 0; i < T.peuples[e].pop; i++) ajouterProie(m, l[i % l.length]); }
  ter.arbres.filter(a => a.geant).forEach((a, i) => { const b = creerBete(m, R.garde, a.x + 2.8, a.y + 2); b.arbre = a; b.rangGarde = `${T.region}${i}`; b.ami = T.gardes.includes(b.rangGarde); });
  m.commere = creerBete(m, 'commere', ter.carrefour.x + 1.6, ter.carrefour.y - 0.8); m.commere.poste = { x: m.commere.x, y: m.commere.y };
  if (P.pop > 1 && !P.issue && NATURE[R.clan].marchand) chaineDeTrocs(m);
  for (const q of T.vengeurs.filter(q => q.r === T.region)) { const b = creerBete(m, q.e, borne(m.joueur.x + 24, 6, L - 6), borne(m.joueur.y + 10, 6, H - 6), { nom: q.n, vengeur: q.pour }); b.pv = b.pvMax = b.n.pv + 2; b.r *= 1.1; }
  recevoir(m); peupler(m); for (let i = 0; i < 9; i++) semer(m); liguer(m); // la rumeur a couru pendant la nuit
  return m;
}

export function majCorps(m) {
  const { partie: p, joueur: j } = m, avant = j.pvMax; m.st = stats(p);
  j.pvMax = m.st.pvMax; j.pv = borne(j.pv + Math.max(0, j.pvMax - avant), 0, j.pvMax);
  j.r = (0.9 + 0.07 * p.terre.niveau) * MODES[p.social].taille;
}

function creerBete(m, espece, x, y, plus = {}) {
  const n = NATURE[espece], P = m.partie.terre.peuples[clanDe(espece)], pv = Math.round(n.pv * (n.role === 'clan' || n.role === 'chef' ? 0.85 + 0.1 * m.partie.terre.niveau : 1)); // les villages s'endurcissent avec toi
  const b = { espece, n, role: n.role, nom: null, car: null, x, y, vx: 0, vy: 0, r: n.r * (0.95 + m.alea() * 0.1), sens: m.alea() < 0.5 ? 1 : -1, pv, pvMax: pv, mode: 'balade', cible: null, menace: null, repos: 0, fuite: 0, tPense: m.alea() * 0.3, tMal: 0, tFrappe: 0, bouche: 0, chasse: 0, cap: m.alea() * TAU, c: P?.c ?? 0, k: P?.k ?? 0, emo: null, nouvelle: null, cadeaux: 0, ...plus };
  m.betes.push(b); return b;
}
function villageois(m, nom, i) {
  const V = m.terrain.village, P = peuple(m), A = m.terrain.arene, a = 0.25 + i * 1.05, b = creerBete(m, m.R.clan, V.x + Math.cos(a) * V.r * 0.66, V.y + Math.sin(a) * V.r * 0.46 + 1, { nom, car: caractere(nom) });
  if (A && i === 1) { b.x = A.x; b.y = A.y; b.champion = true; }
  else if (i > 1 && i < 2 + P.garde && !P.issue) { b.sentinelle = true; const [dx, dy] = [[-1.05, 0.12], [0.15, 0.95], [1.05, 0.2]][i - 2]; b.x = V.x + dx * V.r; b.y = V.y + dy * V.r; } // un village qui s'est fait attaquer monte la garde
  b.poste = { x: b.x, y: b.y }; b.ami = P.issue === 'allie' || P.amis.includes(nom); b.plie = !b.ami && (P.issue === 'domine' || P.plies.includes(nom)); b.acc = ['fleur', 'chapeauPaille', null][i % 3];
  if (b.ami) b.c = Math.max(b.c, 60);
  return b;
}
function ajouterProie(m, tr) {
  const a = m.alea() * TAU, d = 1.5 + m.alea() * 3, b = creerBete(m, tr.espece, borne(tr.x + Math.cos(a) * d, 3, L - 3), borne(tr.y + Math.sin(a) * d * 0.8, 3, H - 3));
  return Object.assign(b, { tr, ox: Math.cos(a) * d, oy: Math.sin(a) * d * 0.8, mou: m.betes.filter(o => o.tr === tr).length % 3 === 0 }); // un sur trois traîne la patte
}

// ───────────── Les peuples se rendent visite ─────────────

const habitant = (m, b) => b.role === 'clan' && b.espece === m.R.clan && !b.enfant && !b.fini;
/** Qui est de passage ici : ton compagnon d'un jour, la ligue qui te cherche, des amis du village… ou des voisins fâchés, un jour sur trois. */
export function deVisite(T) {
  const ici = REGIONS[T.region].clan, autres = ORDRE.map(r => REGIONS[r].clan).filter(e => e !== ici && T.peuples[e].pop > 2), l = T.ligue.filter(e => autres.includes(e));
  const ami = T.invites.find(q => q.e !== ici); if (ami) return ami.e; if (l.length) return l[T.jour % l.length];
  const amis = autres.filter(e => affinite(e, ici) > 0), froids = autres.filter(e => affinite(e, ici) < 0), choix = T.jour % 3 === 2 && froids.length ? froids : amis;
  return choix[T.jour % choix.length] ?? null;
}
function recevoir(m) {
  const T = m.partie.terre, j = m.joueur; m.visiteur = deVisite(T);
  T.invites = T.invites.filter(q => q.e === m.R.clan || q.e === m.visiteur);
  for (const q of T.invites) { const b = m.betes.find(b => b.nom === q.n && b.espece === q.e) ?? creerBete(m, q.e, j.x - 2, j.y + 1.5, { nom: q.n, car: caractere(q.n), ami: true }); Object.assign(b, { x: j.x - 2.5, y: j.y + 1.5 }); accompagner(b); }
  if (m.visiteur && !T.vengeurs.some(q => q.r === T.region)) for (const i of [0, 1]) visiteur(m, i, i || m.alea() < 0.5);
}
/** Deux voisins arrivent par leur chemin, bavardent devant le village, puis rentrent chez eux raconter ce qu'ils ont vu. */
function visiteur(m, i, arrive = false) {
  const T = m.partie.terre, e = m.visiteur, P = T.peuples[e], V = m.terrain.village, porte = m.terrain.passages.find(q => q.vers === NATURE[e].region) ?? m.terrain.passages[0];
  P.noms ??= NATURE[e].noms.slice(0, P.pop); const nom = P.noms.filter(n => !T.invites.some(q => q.n === n)).at(-1 - i); if (!nom) return;
  const o = { x: V.x - 5.5 + i * 3.2, y: V.y + V.r * 0.68 }, b = creerBete(m, e, arrive ? o.x : porte.ax, arrive ? o.y : porte.ay + i * 1.7, { nom, car: caractere(nom), visite: true, porte, poste: o });
  b.ami = P.issue === 'allie' || P.amis.includes(nom); b.plie = !b.ami && (P.issue === 'domine' || P.plies.includes(nom)); if (b.ami) b.c = Math.max(b.c, 60); b.tVisite = 70 + m.alea() * 60;
}
const accompagner = b => Object.assign(b, { invite: true, visite: false, role: 'membre', allie: true, gabarit: 1, rang: 5, age: 0, n: { ...b.n, role: 'clan' } });

/** Complète la bande et les petits d'après la partie. */
function rassembler(m) {
  const { joueur: j, partie: p } = m, T = p.terre;
  p.bande = T.equipe.length;
  const la = m.betes.filter(b => b.role === 'membre' && !b.invite), ajouter = (petit, nom, i) => {
    const b = { role: petit ? 'petit' : 'membre', allie: true, espece: 'joueur', n: { nom: p.nom, vit: 5.6, role: 'membre' }, nom, car: nom ? caractere(nom) : null, x: j.x - 2 - m.alea() * 2, y: j.y + (m.alea() - 0.5) * 4, vx: 0, vy: 0, gabarit: petit ? 0.45 : 0.68 + m.alea() * 0.1, sens: 1, pv: petit ? 2 : 3, pvMax: petit ? 2 : 3, tMal: 0, tFrappe: 0, bouche: 0, age: 0, rang: i, emo: null };
    b.r = j.r * b.gabarit; m.betes.push(b);
  };
  T.equipe.forEach((q, i) => { if (!la.some(b => b.nom === q.nom)) ajouter(false, q.nom, i); });
  for (let n = m.betes.filter(b => b.role === 'petit').length; n < T.petits; n++) ajouter(true, null, n);
  for (const role of ['membre', 'petit']) m.betes.filter(b => b.role === role && !b.invite).forEach((b, i) => { b.rang = i; b.r = j.r * b.gabarit; });
}
export const membres = m => m.betes.filter(b => b.role === 'membre' && !b.fini);
const presDe = (m, o, d) => membres(m).filter(b => dist(b, o) < d);

function peupler(m) {
  const { joueur: j, partie: p, terrain: ter, R } = m, T = p.terre, P = T.peuples[R.rodeur];
  const ici = m.betes.filter(b => b.role === 'chasseur' && !b.assaut).length, loinDe = o => dist(o, j) > 24 && dist(o, T.taniere) > 13 && dist(o, ter.village) > 17 && dist(o, ter.carrefour) > 9 && ter.sol(o.x, o.y) !== 'eau';
  // Ceux qui restaient à la maison sortent quand le village se vide
  const C = peuple(m), dehors = m.betes.filter(b => b.nom && b.espece === R.clan && (b.role === 'clan' || b.invite) && !b.enfant && !b.fini);
  if (C.issue !== 'disparu' && dehors.length < Math.min(7, C.pop)) { const nom = (C.noms ?? []).find(n => !dehors.some(b => b.nom === n)); if (nom) { const b = villageois(m, nom, 5 + Math.floor(m.alea() * 3)), V = ter.village; Object.assign(b, { x: V.x + (m.alea() < 0.5 ? -4.5 : 4.5), y: V.y - 4.4 }); emouvoir(b, 'surpris', 'question', 2); } }
  if (m.visiteur && !m.alarme && (m.tVisite -= 3) <= 0) { const n = m.betes.filter(b => b.visite && !b.fini).length; if (n < 2 && T.peuples[m.visiteur].pop > 2) { visiteur(m, n ? +(m.betes.find(b => b.visite && !b.fini).nom === T.peuples[m.visiteur].noms.at(-1)) : 0); m.tVisite = 24; } }
  const veut = Math.min(P.pop, 3 + +(T.niveau > 2) + famine(T, m.region));
  for (let n = ici, e = 0; n < veut && e < 30; e++) { const o = { x: 26 + m.alea() * (L - 32), y: 5 + m.alea() * (H - 10) }; if (loinDe(o)) { creerBete(m, R.rodeur, o.x, o.y); n++; } }
}
/** Un petit quelque chose à ramasser, posé quelque part. */
function semer(m) {
  if (m.objets.filter(o => o.libre).length >= 9) return;
  const g = m.R.sol[Math.floor(m.alea() * m.R.sol.length)], ter = m.terrain;
  for (let i = 0; i < 12; i++) {
    let x = 5 + m.alea() * (L - 10), y = 4 + m.alea() * (H - 8);
    if (g === 'perle' && ter.feuilles?.length) { const f = ter.feuilles[Math.floor(m.alea() * ter.feuilles.length)]; if (dist(f, m.joueur) > 8 && !m.objets.some(o => dist(o, f) < 1)) { m.objets.push({ g, x: f.x, y: f.y, h: 0, t: 300, libre: true }); return; } continue; }
    if (g === 'poisson') { const e = ter.eaux[Math.floor(m.alea() * ter.eaux.length)], a = m.alea() * TAU; x = e.x + Math.cos(a) * e.a * 1.12; y = e.y + Math.sin(a) * e.b * 1.18; }
    if (x > 3 && x < L - 3 && y > 3 && y < H - 3 && ter.sol(x, y) !== 'eau' && dist({ x, y }, m.joueur) > 8) { m.objets.push({ g, x, y, h: 0, t: 200, libre: true }); return; }
  }
}

// ───────────── Déplacements ─────────────

function avancer(m, b, dx, dy, v, accel, dt) {
  // On contourne les étangs au lieu de s'y cogner
  if (v > 0.3 && !(m.terrain.nage && nageur(b))) for (const e of m.terrain.eaux) { const X = (b.x - e.x) / (e.a + b.r), Y = (b.y - e.y) / (e.b + b.r), d = Math.hypot(X, Y); if (d < 1.4 && dx * X + dy * Y < 0) { const s = -Y * dx + X * dy >= 0 ? 1 : -1, k = borne((1.4 - d) / 0.4, 0, 1), n = Math.hypot(X, Y) || 1; dx = dx * (1 - k) - s * Y / n * k; dy = dy * (1 - k) + s * X / n * k; } }
  const f = 1 - Math.exp(-accel * dt); b.vx += (dx * v - b.vx) * f; b.vy += (dy * v - b.vy) * f;
  if (Math.abs(b.vx) > 0.4) b.sens = b.vx > 0 ? 1 : -1;
}
const vers = (m, b, o, v, accel, dt) => { const d = dist(o, b) || 1; avancer(m, b, (o.x - b.x) / d, (o.y - b.y) / d, v, accel, dt); return d; };
const fuir = (m, b, o, v, dt) => { const d = dist(o, b) || 1; let dx = (b.x - o.x) / d, dy = (b.y - o.y) / d; if (b.x < 6) dx += 0.8; if (b.x > L - 6) dx -= 0.8; if (b.y < 5) dy += 0.8; if (b.y > H - 5) dy -= 0.8; const n = Math.hypot(dx, dy) || 1; avancer(m, b, dx / n, dy / n, v, 4, dt); };
const stop = (m, b, dt) => avancer(m, b, 0, 0, 0, 5, dt);
const regarder = (b, o) => { if (Math.abs(o.x - b.x) > 0.3) b.sens = o.x > b.x ? 1 : -1; };

function bouger(m, b, dt) {
  b.x += b.vx * dt; b.y += b.vy * dt;
  if (vitesse(b) > 0.05 || b.joueur) {
    const q = b.r * 0.55;
    for (const s of m.terrain.solides) { const dx = b.x - s.x, dy = b.y - s.y, R = s.r + q; if (dx > R || dx < -R || dy > R || dy < -R) continue; const d = Math.hypot(dx, dy); if (d < R && d > 0) { b.x += dx / d * (R - d); b.y += dy / d * (R - d); } }
    if (!(m.terrain.nage && nageur(b))) for (const e of m.terrain.eaux) { const X = (b.x - e.x) / (e.a + q), Y = (b.y - e.y) / (e.b + q), d = Math.hypot(X, Y); if (d < 1 && d > 0) { b.x = e.x + X / d * (e.a + q); b.y = e.y + Y / d * (e.b + q); } }
  }
  if (!b.galop) b.x = borne(b.x, 1.5 + b.r, L - 1.5 - b.r); b.y = borne(b.y, 1.5 + b.r, H - 1.5 - b.r);
}
/** Tu viens de la mer, et les gens du marais y sont nés : là-bas, l'eau se traverse. */
const nageur = b => b.joueur || b.allie || b.n?.region === 'marais';
/** Dans l'eau du marais, sauf sur un nénuphar. */
export const dansEau = (m, o) => !!m.terrain.nage && m.terrain.eaux.some(e => Math.hypot((o.x - e.x) / e.a, (o.y - e.y) / e.b) < 0.96) && !m.terrain.feuilles.some(f => Math.hypot(f.x - o.x, (f.y - o.y) * 1.4) < f.r);
/** Au Bois Murmure : près des champignons lumineux, des maisons, d'un Lumignon ou d'un champignon tenu dans la gueule, il fait clair. */
export const eclaire = (m, o) => m.region !== 'bois' || (o === m.joueur && o.porte?.g === 'champignon') || m.terrain.lumieres.some(f => dist(f, o) < f.r) || m.betes.some(b => (b.espece === 'lumignon' || b.role === 'chef') && !b.fini && dist(b, o) < 4.2);
const abri = (m, o) => m.terrain.hautes.find(h => Math.hypot(h.x - o.x, (h.y - o.y) / 0.8) < h.r);
/** 0 = invisible. Seule on est discrète, en bande on se remarque. */
const visible = m => (m.joueur.cachee ? 0 : m.partie.social === 'solo' ? 0.72 : 0.95 + 0.04 * m.partie.bande) * (m.st.viande ? 0.92 : 1.08) * (m.joueur.tapi ? 0.6 : 1);
/** Distance à laquelle les proies entendent venir un carnivore. */
export const bruit = m => (!m.st.viande || m.mort ? 0 : m.joueur.cachee ? 0.4 : (0.9 + 5 * borne(vitesse(m.joueur) / 5, 0, 1)) * (m.joueur.tapi ? 0.55 : 1) * (m.partie.social === 'solo' ? 0.8 : 1 + 0.05 * m.partie.bande));

export function pas(m, dt, e) {
  const { partie: p, joueur: j, st } = m, T = p.terre;
  m.t += dt; if (!m.mort) { p.temps += dt; T.temps += dt; }
  j.bouche = Math.max(0, j.bouche - dt * 3);
  for (const b of m.betes) if (b.emo && (b.emo.t -= dt) <= 0) b.emo = null;
  if (m.duel) { const issue = pasDuel(m, dt, e); public_(m, dt); if (issue) apresDuel(m, issue); return; }
  if (m.choix) { public_(m, dt); if (e.choix) trancher(m, e.choix); return; }
  if (m.danse) { danser(m, dt); return; }
  if (m.dodo) { dormir(m, dt); return; }
  if (m.passe) return;
  for (const k of ['tChant', 'tCri', 'tVoleur']) m[k] = Math.max(0, m[k] - dt);
  if (m.alarme && !(m.alarme = Math.max(0, m.alarme - dt * (dist(j, m.terrain.village) > m.terrain.village.r + 14 ? 4 : 1)))) evt(m, 'finAlarme');
  m.meute = 0;
  if (m.prise) pasPrise(m, dt, e);
  else if (!m.mort) {
    T.x = j.x; T.y = j.y; T.pv = j.pv; T.porte = j.porte;
    for (const k of ['tMal', 'tCharge', 'tRechargeBond', 'protege', 'elan', 'dresse']) j[k] = Math.max(0, j[k] - dt);
    const n = Math.hypot(e.x, e.y), k = n > 1 ? 1 / n : 1, h = abri(m, j), v = vitesse(j);
    j.tapi = !!e.tapi && !j.tCharge; j.cachee = !!h && (v < 2.8 || j.tapi) && !j.tCharge; if (!h && !st.viande && !j.tCharge && amiDuTroupeau(m)) j.cachee = true;
    if (j.cachee || j.tapi) j.elan = 1.2;
    j.eau = !j.tCharge && dansEau(m, j); if (j.eau) { j.tapi = false; j.cachee = false; }
    if (e.bond && !j.tRechargeBond) {
      const a = n > 0.2 ? Math.atan2(e.y, e.x) : j.sens > 0 ? 0 : Math.PI;
      const f = 13 * st.bond * (j.eau ? 0.55 : 1); Object.assign(j, { tCharge: 0.34, tRechargeBond: st.recharge, vx: Math.cos(a) * f, vy: Math.sin(a) * f, surprise: j.elan > 0, tapi: false });
      if (Math.abs(j.vx) > 0.4) j.sens = j.vx > 0 ? 1 : -1;
      evt(m, 'bond', { x: j.x, y: j.y });
    }
    if (!j.tCharge) avancer(m, j, e.x * k, e.y * k, 5 * st.vitesse * (h ? 0.85 : 1) * (j.eau ? 0.6 : 1) * (j.tapi ? 0.48 : 1) * (j.dresse ? 0.2 : 1), 7, dt);
    if (e.cri && !m.tCri) crier(m);
    if (e.chant && peutChanter(m)) chanter(m);
    if (e.vise) { m.vise = e.vise; m.tVise = 6; } if (m.vise && ((m.tVise -= dt) <= 0 || m.vise.fini || dist(m.vise, j) > 6)) m.vise = null; // à qui tu t'adresses, quand ils sont plusieurs
    if (e.ordre) ordonner(m, e.ordre);
    if (e.action) agir(m, e.action);
    if (m.duel || m.dodo) return;
  }
  if (m.troupeaux) for (const tr of m.troupeaux) vivreTroupeau(m, tr, dt);
  for (const b of m.betes) vivre(m, b, dt);
  if (!m.mort && !m.prise) bouger(m, j, dt);
  for (const b of m.betes) if (b !== m.prise?.b) bouger(m, b, dt);
  if (!m.prise) contacts(m, dt);
  m.betes = m.betes.filter(b => !b.fini);
  if (m.ordre?.fini) m.ordre = null;
  if (m.mort || m.duel || m.final) return;
  manger(m, dt); trouvailles(m, dt); situations(m, dt); cercle(m, dt); traque(m, dt); ZONES[m.region](m, dt); if (m.mort || m.duel) return;
  const q = !m.partenaire && m.terrain.passages.find(q => dist(q, j) < 2.3); if (q) { m.passe = q; T.pv = j.pv; T.x = q.ax; T.y = q.ay; evt(m, 'passage', { vers: q.vers }); }
  if ((m.tPeuple = (m.tPeuple ?? 3) - dt) <= 0) { m.tPeuple = 3; peupler(m); semer(m); champion(m); }
}
/** Un herbivore aimé d'un troupeau s'y fond : les rôdeurs ne le voient plus. */
const amiDuTroupeau = m => m.betes.filter(b => b.role === 'proie' && dist(b, m.joueur) < 4.2 && m.partie.terre.peuples[b.espece].c >= 15).length >= 3;

// ───────────── Manger, ramasser, grandir ─────────────

const comestible = (m, g) => { const o = CHOSES[g]; return (m.st.plantes && o.veg) || (m.st.viande && o.car) || 0; };
function manger(m, dt) {
  const { joueur: j, st, terrain: ter, partie: p } = m, vite = st.bras ? 0.65 : 1, lent = 1 + famine(p.terre, m.region);
  for (const b of ter.buissons) {
    if (b.n < b.max && (b.t += dt) > 15 * lent) { b.t = 0; b.n++; }
    if (!st.plantes || !b.n || dist(b, j) > j.r + b.r + 0.5) continue;
    if ((b.tM = (b.tM ?? 0) - dt) <= 0) { b.tM = 0.4 * vite; b.n--; b.t = 0; croquer(m, b, 'baies', 1); }
  }
  for (const a of ter.arbres) if (a.n < a.max && (a.t += dt) > (a.geant ? 16 : 26) * lent) { a.t = 0; a.n++; }
  for (const o of m.objets) {
    o.t -= dt; o.h = Math.max(0, o.h - dt * 5); if (o.h || o.t <= 0 || dist(o, j) > j.r + 0.7) continue;
    if (o.pose > 0) { o.pose -= dt; continue; }
    // On ramasse d'abord, on mange ensuite : la gueule sert de poche
    if (!j.porte) { prendre(m, o); continue; }
    const n = comestible(m, o.g); if (n && !o.vole) { o.t = 0; croquer(m, o, o.g, n); }
  }
  m.objets = m.objets.filter(o => o.t > 0);
  for (const c of m.carcasses) {
    c.t -= dt;
    if (st.viande && dist(c, j) < j.r + 1.1 && (c.tM = (c.tM ?? 0.3) - dt) <= 0) {
      c.tM = 0.4 * vite; c.reste--; croquer(m, c, 'viande', 3);
      if (c.reste <= 0 && !j.porte) { j.porte = { g: 'gibier' }; evt(m, 'prend', { g: 'gibier' }); }
    }
    if (p.bande && st.viande && presDe(m, c, 2).length && (c.tB = (c.tB ?? 0.5) - dt) <= 0) { c.tB = 0.8; c.reste--; evt(m, 'miam', { x: c.x, y: c.y, g: 'viande', n: 3, allie: true }); gagner(m, 3); }
  }
  m.carcasses = m.carcasses.filter(c => c.reste > 0 && c.t > 0);
  const c = m.carcasses.find(c => c.reste > 3);
  if (c && !m.tVoleur && !m.betes.some(b => b.role === 'voleur')) { m.tVoleur = 14; const a = m.alea() * TAU, v = creerBete(m, m.R.voleur, borne(c.x + Math.cos(a) * 15, 3, L - 3), borne(c.y + Math.sin(a) * 12, 3, H - 3)); v.butin = c; evt(m, 'voleur', { b: v }); }
}
function croquer(m, o, g, n) { m.joueur.bouche = 1; evt(m, 'miam', { x: o.x, y: o.y, g, n }); gagner(m, n); }
function prendre(m, o) {
  const j = m.joueur; if (j.porte) lacher(m);
  j.porte = { g: o.g, vole: o.vole, de: o.de }; o.t = 0; evt(m, 'prend', { g: o.g, vole: o.vole });
}
function lacher(m) { const j = m.joueur; if (!j.porte) return; m.objets.push({ ...j.porte, x: j.x + j.sens * 1.2, y: j.y + 0.3, h: 0.5, t: 90, pose: 1.4 }); j.porte = null; }

export function gagner(m, n) {
  const { partie: p, joueur: j } = m, T = p.terre;
  p.adn += Math.round(n < 10 ? n : n / 2);
  if ((j.faim += n) >= 9) { j.faim = 0; if (j.pv < j.pvMax) { j.pv = Math.min(j.pvMax, j.pv + 1); evt(m, 'soin'); } }
  T.croissance += Math.round(n);
  while (T.niveau < 5 && T.croissance >= SEUILS2[T.niveau - 1]) { T.croissance -= SEUILS2[T.niveau - 1]; T.niveau++; majCorps(m); rassembler(m); evt(m, 'niveau', { n: T.niveau }); }
  if (T.niveau === 5) T.croissance = Math.min(T.croissance, SEUILS2[4]);
}

// ───────────── Les autres ─────────────

function vivreTroupeau(m, tr, dt) {
  const siens = m.betes.filter(b => b.tr === tr), V = m.terrain.village; if (!siens.length) return;
  tr.fuite = Math.max(0, tr.fuite - dt);
  if ((tr.tBut -= dt) <= 0) {
    tr.tBut = 14 + m.alea() * 9;
    for (let i = 0; i < 9; i++) { tr.bx = borne(tr.x + (m.alea() - 0.5) * 40, 26, L - 10); tr.by = borne(tr.y + (m.alea() - 0.5) * 32, 8, H - 8); if (dist({ x: tr.bx, y: tr.by }, V) > 15 && m.terrain.sol(tr.bx, tr.by) !== 'eau') break; }
  }
  const B = { x: tr.bx, y: tr.by }, d = dist(tr, B) || 1, v = tr.fuite ? 5.4 : d > 1 ? 1.4 : 0, a = tr.fuite ? tr.cap : Math.atan2(B.y - tr.y, B.x - tr.x);
  tr.x = borne(tr.x + Math.cos(a) * v * dt, 18, L - 8); tr.y = borne(tr.y + Math.sin(a) * v * dt, 6, H - 6);
}
/** Panique : le troupeau entier détale, les traînards se retrouvent seuls. */
function affoler(m, b, o) {
  b.menace = o; b.fuite = 2.6; emouvoir(b, 'peur', 'exclam', 1.4); if (!b.tr || b.tr.fuite) return;
  b.tr.fuite = 2.6; b.tr.cap = Math.atan2(b.y - o.y, b.x - o.x);
  for (const q of m.betes) if (q.tr === b.tr && dist(q, b) < 8) { q.menace = o; q.fuite = 2.2 + m.alea(); }
}

function vivre(m, b, dt) {
  for (const k of ['repos', 'fuite', 'tMal', 'tFrappe', 'tSalut', 'boude']) b[k] = Math.max(0, (b[k] ?? 0) - dt);
  b.bouche = Math.max(0, b.bouche - dt * 3); b.geste = b.raconte > 0 ? 'psst' : null;
  if (b === m.prise?.b) return;
  if (b.ko > 0) { stop(m, b, dt); if ((b.ko -= dt) <= 0) { b.ko = 0; b.pv = b.pvMax; emouvoir(b, 'triste', 'larme', 2); b.menace = m.joueur; b.fuite = 2.5; } return; }
  if (b.allie) { vivreAllie(m, b, dt); return; }
  if (b.galop) { galoper(m, b, dt); return; }
  if (b.part && (!b.fuite || ecart(b, m.joueur) > 26)) { b.fini = true; return; }
  if (b.fuite && b.menace) { fuir(m, b, b.menace, b.n.vit * (b.tr ? (b.mou ? 0.74 : 1) : 1.05), dt); return; }
  ({ proie: vivreProie, voleur: vivreVoleur, clan: vivreClan, chef: vivreClan, commere: vivreClan, chasseur: vivreFauve, garde: vivreFauve })[b.role](m, b, dt);
}

function vivreProie(m, b, dt) {
  const j = m.joueur, P = m.partie.terre.peuples[b.espece], dj = m.mort ? 99 : ecart(b, j), v = b.n.vit;
  if (b.suit) { if (dj > 2.5) vers(m, b, j, v * borne(dj / 5, 0.2, 1), 4, dt); else stop(m, b, dt); return; }
  const peur = P.c >= 30 || m.prise ? 0 : bruit(m) * (0.8 + P.k * 0.008); // ceux qu'on chasse trop s'enfuient de plus loin
  if (dj < peur && !j.protege) { affoler(m, b, j); return; }
  const f = m.betes.find(o => o.role === 'chasseur' && o.cible === b && dist(o, b) < 6); if (f) { affoler(m, b, f); return; }
  const o = { x: b.tr.x + b.ox, y: b.tr.y + b.oy }, d = dist(o, b);
  if (d > 1) vers(m, b, o, Math.min(v * 0.8, d * 0.7), 3, dt); else { stop(m, b, dt); if (m.alea() < dt * 0.25) b.broute = 2 + m.alea() * 2; if (b.broute > 0) { b.broute -= dt; b.geste = 'mange'; } else if (dj < 6 && P.c > 10) regarder(b, j); }
}
function vivreVoleur(m, b, dt) {
  const j = m.joueur, v = b.n.vit, dj = ecart(b, j);
  if (b.butin) {
    if (b.butin.reste <= 0 || b.butin.t <= 0) { b.butin = null; return; }
    if (vers(m, b, b.butin, v, 5, dt) < 1.3) { stop(m, b, dt); b.geste = 'mange'; if ((b.tVole = (b.tVole ?? 0.8) - dt) <= 0) { b.tVole = 0.9; b.butin.reste--; b.vols = (b.vols ?? 0) + 1; if (b.vols >= 3) b.butin = null; } }
    return;
  }
  fuir(m, b, j, v * (b.tresor ? 0.93 : 1), dt); if (dj > 34) { b.fini = true; if (b.tresor) finSituation(m, false); }
}

/** Combien d'amis, ou de soumis, il faut : moins si le village est presque vide. */
const besoin = P => Math.max(1, Math.min(COMBIEN, P.pop));
/** Ceux qui t'en veulent trop pour que le chef passe l'éponge. */
const plaies = P => P.rancunes.filter(r => r.g > 1);
const chefPretPour = m => {
  const P = peuple(m); if (!m.chef || P.pop <= 0 || P.issue === 'allie') return null;
  if (P.c >= SEUIL_AMI && P.amis.length >= besoin(P) && !P.faute && !plaies(P).length && (P.cle || !m.R.cle)) return 'ami';
  return !P.issue && P.k >= SEUIL_CRAINTE && P.plies.length >= besoin(P) && (m.region !== 'crocs' || P.cle) ? 'duel' : null;
};
export const chefPret = chefPretPour;
/** Ce qui reste à faire pour être reçu par le chef, en ami ou en rival. */
export function etapes(m) {
  const P = peuple(m), R = m.R, N = besoin(P), qui = N > 1 ? `${N} ${NATURE[R.clan].pl}` : `1 ${NATURE[R.clan].nom}`, cle = R.cle && { txt: R.cle, n: m.region === 'crocs' ? P.rang : +P.cle, max: m.region === 'crocs' ? 3 : 1 };
  const pas_ = l => l.filter(Boolean).map(e => ({ ...e, ok: e.n >= e.max }));
  return {
    ami: pas_([P.faute > 1 && { txt: 'Te racheter : cadeaux, secours, services', n: 4 - P.faute, max: 3 }, P.faute === 1 && { txt: 'T’incliner devant le chef', n: 0, max: 1 }, { txt: `Devenir l’ami de ${qui}`, n: Math.min(N, P.amis.length), max: N }, { txt: 'Gagner leur confiance', n: Math.max(0, Math.round(P.c)), max: SEUIL_AMI, jauge: true }, cle, plaies(P).length && { txt: `Te faire pardonner de ${plaies(P)[0].n}${plaies(P).length > 1 ? ` (et ${plaies(P).length - 1} de plus)` : ''}`, n: 0, max: 1 }]),
    duel: pas_([{ txt: `Faire plier ${qui}`, n: Math.min(N, P.plies.length), max: N }, { txt: 'Te faire craindre', n: Math.round(P.k), max: SEUIL_CRAINTE, jauge: true }, m.region === 'crocs' && cle]),
  };
}
/** La clé d'une région : l'épreuve propre à chaque peuple. */
function trouverCle(m, type) { const P = peuple(m); if (P.cle || P.issue) return; P.cle = true; P.c = borne(P.c + 10, -100, 100); gagner(m, 20); evt(m, 'cle', { type }); verifier(m); }
function cercle(m, dt) { // au Bois Murmure : ne plus bouger, et laisser la lumière venir
  const P = peuple(m), j = m.joueur; if (m.region !== 'bois' || P.cle || P.issue) return;
  const l = m.betes.filter(b => habitant(m, b) && !b.fuite && dist(b, j) < 6.5); m.cercle = l.length >= 2 && vitesse(j) < 0.5 ? (m.cercle ?? 0) + dt : 0; m.lumieres = l.length;
  if (l.length >= 3 && m.cercle > 2.6) { for (const b of l) { b.geste = 'chant'; emouvoir(b, 'content', 'note', 4); } trouverCle(m, 'cercle'); }
}
function arene(m, b, gagne) { // aux Crocs Rouges : trois victoires dans l'arène
  const A = m.terrain.arene, P = peuple(m); if (!A || !gagne || dist(b, A) > A.r + 3 || P.rang >= 3) return;
  P.rang++; evt(m, 'rang', { n: P.rang }); b.champion = false; b.poste = { x: m.terrain.village.x + (m.alea() - 0.5) * 9, y: m.terrain.village.y + 3 }; if (P.rang >= 3) trouverCle(m, 'arene'); else champion(m, b);
}
/** Il y a toujours quelqu'un dans l'arène, tant que l'épreuve n'est pas gagnée. */
function champion(m, sauf = null) {
  const A = m.terrain.arene, P = peuple(m); if (!A || P.cle || P.issue || m.betes.some(o => o.champion && !o.fini)) return;
  const l = m.betes.filter(o => habitant(m, o) && o !== sauf && !o.ko), c = l.find(o => !o.ami && !o.plie) ?? l[0] ?? sauf; if (c && !c.fini) { c.champion = true; c.poste = { x: A.x, y: A.y }; c.but = null; c.pv = c.pvMax = c.pvMax + P.rang * 2; }
}

function vivreClan(m, b, dt) {
  const { joueur: j, terrain: ter } = m, V = ter.village, dj = m.mort ? 99 : ecart(b, j), v = b.n.vit;
  if (b.enfant) { vivreEnfant(m, b, dt); return; }
  if (b.invite) { suivre(m, b, dt, v * 1.1); return; }
  const P = peuple(m, b.espece), at = P ? attitude(P) : 'neutre', chez = b.role === 'commere' ? ter.carrefour : V, R = rancune(P, b.nom), hardi = b.car === 'brave' || b.car === 'fier';
  if (b.agresseur && !b.agresseur.fini) { const d = dist(b, V); if (d > 4) vers(m, b, V, v * 0.72, 4, dt); else stop(m, b, dt); if (!b.emo) emouvoir(b, 'peur', 'exclam', 1.2); return; }
  if (b.dispute) { if (b.dispute.fini || !m.situation?.autre) b.dispute = null; else { const o = b.dispute, d = dist(o, b); if (d > 2.6) vers(m, b, o, 2.4, 4, dt); else { stop(m, b, dt); regarder(b, o); b.geste = Math.sin(m.t * 3 + (b.visite ? 3 : 0)) > 0.2 ? 'menace' : null; } if (!b.emo && m.alea() < dt * 0.8) emouvoir(b, 'colere', ['rogne', 'exclam'][Math.floor(m.alea() * 2)], 1.3); return; } }
  // Il a vu quelque chose : il court le raconter
  if (b.nouvelle && b.visite) b.depart = true; // un visiteur rentre prévenir les siens
  else if (b.nouvelle && b.role === 'clan') {
    if (dist(b, V) > 5.5) { vers(m, b, V, v * (b.nouvelle.mauvais ? 0.86 : 0.7), 4, dt); return; }
    stop(m, b, dt); b.raconte = (b.raconte ?? 1.8) - dt; b.geste = 'psst'; if (b.raconte <= 0) { b.raconte = 0; raconter(m, b); b.raconte = undefined; }
    return;
  }
  if (b.nouvelle && !b.visite) { b.nouvelle.t -= dt; if (b.nouvelle.t <= 0) raconter(m, b); }
  if (b.poursuit > 0) b.poursuit -= dt;
  const garde = b.sentinelle && !P.issue, lache = (at === 'terrifie' || b.n.timide) && !garde && !hardi, defend = b.role === 'clan' && !b.ami && affinite(b.espece, m.R.clan) > 0 && !P.issue;
  const furieux = b.vengeur || b.ligue || (defend && (b.poursuit > 0 || (dist(j, V) < V.r + (m.alarme ? 13 : 7) && (m.alarme ? !lache : !b.visite && P.k < 50 && (at === 'hostile' || (R?.g >= 3 && hardi))))));
  if (furieux && m.meute < 4 && dj < (b.vengeur || b.ligue ? 45 : m.alarme || b.poursuit > 0 ? 18 : 9) && visible(m) > 0 && !j.protege && !b.repos) { m.meute++; b.mode = 'chasse'; if (!b.emo) emouvoir(b, 'colere', 'rogne', 1.5); vers(m, b, j, v * 0.98, 3, dt); return; }
  b.mode = 'balade';
  if (b.ligue && (b.tLigue = (b.tLigue ?? 80) - dt) <= 0 && dj > 24) { b.fini = true; return; }
  // Une sentinelle prévient d'abord : « Halte ! » ; insister, c'est sonner l'alarme
  if (garde && !m.alarme && P.c < 18 && dj < 8.5 && visible(m) > 0 && !j.protege) { regarder(b, j); stop(m, b, dt); if (!b.halte) evt(m, 'halte', { b }); b.halte = (b.halte ?? 0) + dt; if (!b.emo) emouvoir(b, 'mefiant', 'exclam', 1.6); if (b.halte > 2.6 && dj < 6.5) sonner(m, b); return; }
  if (garde && dj > 13) b.halte = 0;
  if (b.visite && b.depart) { if (vers(m, b, b.porte, v * (b.nouvelle ? 0.84 : 0.55), 4, dt) < 2.4) { if (b.nouvelle) raconter(m, b); b.fini = true; m.tVisite = 26; } return; }
  if (b.visite && (b.tVisite -= dt) <= 0 && dj > 7) { b.depart = true; return; }
  // Il t'en veut : il garde ses distances et te tourne le dos
  if (R && !b.champion && dj < 5.5 && !m.mort) { if (!b.emo) emouvoir(b, R.g > 2 ? 'colere' : 'mefiant', R.g > 2 ? 'rogne' : 'brise', 2); if (dj < 3 && !b.n.fier) { const d = dist(b, j) || 1; avancer(m, b, (b.x - j.x) / d, (b.y - j.y) / d, 2.2, 3, dt); } else { stop(m, b, dt); if (R.g > 2) regarder(b, j); else regarder(b, { x: 2 * b.x - j.x }); } return; }
  if (at === 'terrifie' && !b.ami && !b.champion && b.role === 'clan' && dj < 5.5) { // qui court fait fuir ; qui marche les cloue sur place
    if (!b.emo) emouvoir(b, 'peur', 'larme', 1.4); if (vitesse(j) > 3 && !j.cachee) { b.menace = j; b.fuite = 1; } else { b.geste = 'tremble'; regarder(b, j); stop(m, b, dt); } return;
  }
  if (b.n.timide && !b.ami && b.role === 'clan' && !P.issue && dj < 7.5) {
    // « Un, deux, trois, soleil » : courir les effraie, rester tranquille les attire
    if (vitesse(j) > 3 && !j.cachee) { b.menace = j; b.fuite = 1.4; b.calme = 0; if (!b.emo) emouvoir(b, 'surpris', 'exclam', 1.2); if (!b.sursauts) { b.sursauts = 1; evt(m, 'sursaut', { b }); } return; }
    if (vitesse(j) < 0.6 && dj > 2.2) { b.calme = (b.calme ?? 0) + dt; if (b.calme > 1) { vers(m, b, j, 2, 3, dt); if (!b.emo) emouvoir(b, 'surpris', 'question', 1.6); return; } }
  }
  const loin = dist(b, b.poste ?? chez); // un champion rejoint l'arène, les autres rentrent chez eux : ta présence ne les cloue pas en route
  if (loin > (b.champion ? 3 : 9)) { vers(m, b, b.poste ?? chez, Math.min(v * 0.7, 3.2), 3, dt); return; }
  if (dj < 5.5 && !m.mort) {
    regarder(b, j);
    if (!b.tSalut) { b.tSalut = 16 + m.alea() * 8; const g = b.ami || at === 'allie' ? ['content', 'coeur'] : b.plie || at === 'soumis' ? ['peur', 'points'] : at === 'mefiant' || at === 'hostile' ? ['mefiant', 'rogne'] : at === 'cordial' || at === 'ami' ? ['content', 'note'] : ['normal', 'question']; emouvoir(b, ...g, 1.8); }
    if (dj < 3.2) { stop(m, b, dt); return; }
  }
  if ((b.tPense -= dt) <= 0) { b.tPense = 2.5 + m.alea() * 5; const R = b.role === 'chef' || garde ? 1.5 : 3; b.but = { x: (b.poste ?? chez).x + (m.alea() - 0.5) * R * 2, y: (b.poste ?? chez).y + (m.alea() - 0.5) * R }; if (b.visite) bavarder(m, b); }
  if (b.but && dist(b, b.but) > 0.5) vers(m, b, b.but, 1.5, 3, dt); else stop(m, b, dt);
}
/** Entre voisins, on papote… ou on se chamaille : on voit qui aime qui. */
function bavarder(m, b) {
  const o = m.betes.filter(o => habitant(m, o) && !o.emo && !o.ko && dist(o, b) < 8).sort((x, y) => dist(x, b) - dist(y, b))[0]; if (!o || b.emo) return;
  const ami = affinite(o.espece, b.espece) > 0; o.but = { x: b.x + (o.x > b.x ? 1.9 : -1.9), y: b.y + 0.2 }; o.tPense = 5; b.but = null; b.tPense = 5; regarder(b, o); regarder(o, b);
  emouvoir(b, ami ? 'content' : 'mefiant', ami ? 'note' : 'rogne', 2.4); emouvoir(o, ami ? 'content' : 'colere', ami ? 'coeur' : 'exclam', 2.6);
}
function vivreEnfant(m, b, dt) {
  const j = m.joueur, dj = ecart(b, j), V = m.terrain.village;
  if (b.mode === 'suit') {
    b.attente = dj > 17 ? (b.attente ?? 0) + dt : 0;
    if (dj > 1.6) vers(m, b, j, Math.min(5, 2 + dj), 5, dt); else stop(m, b, dt);
    if (b.attente > 14) { acte(m, 'abandon', b); finSituation(m, false); b.mode = 'pleure'; }
    if (dist(b, V) < V.r) { emouvoir(b, 'amour', 'coeur', 3); acte(m, 'petit', b); gagner(m, 22); evt(m, 'ramene', { b }); b.enfant = false; b.rentre = true; b.poste = { x: V.x + 2, y: V.y + 2.5 }; b.but = null; b.c = 60; dette(m, b); finSituation(m, true); }
    return;
  }
  stop(m, b, dt); if (!b.emo) emouvoir(b, 'triste', 'larme', 1.6);
  if (dj < 2.4 && !m.mort) { b.mode = 'suit'; emouvoir(b, 'content', 'main', 2); evt(m, 'suit', { b }); }
}
function suivre(m, b, dt, v) {
  const j = m.joueur, a = Math.PI + ((b.rang ?? 0) - 1) * 0.7 + (b.role === 'petit' ? 0.4 : 0) + (b.invite ? 0.9 : 0), R = b.role === 'petit' ? 1.8 : 3, o = { x: j.x + Math.cos(a) * R * j.sens, y: j.y + Math.sin(a) * R }, d = dist(o, b);
  if (d > 0.6) vers(m, b, o, Math.min(v * 1.25, d * 2.2), 6, dt); else { stop(m, b, dt); if (vitesse(j) < 0.3) regarder(b, { x: j.x + j.sens * 4, y: j.y }); }
}

/** Un coin sauvage, loin des villages et des tanières. */
function coin(m) {
  const ter = m.terrain; if (ter.nage && m.alea() < 0.65) { const e = ter.eaux[Math.floor(m.alea() * ter.eaux.length)]; return { x: e.x + (m.alea() - 0.5) * e.a, y: e.y + (m.alea() - 0.5) * e.b }; } for (let i = 0; i < 24; i++) { const o = { x: 18 + m.alea() * (L - 25), y: 7 + m.alea() * (H - 14) }; if (dist(o, ter.village) > 19 && dist(o, m.partie.terre.taniere) > 13 && dist(o, ter.carrefour) > 11 && ter.sol(o.x, o.y) !== 'eau') return o; }
  return { x: 62, y: 9 };
}
/** Rôdeurs et gardiens : ils repèrent, poursuivent, puis se lassent. */
function vivreFauve(m, b, dt) {
  const { joueur: j, terrain: ter, partie: p } = m, T = p.terre, garde = b.role === 'garde', nuit = m.region === 'bois' && !garde, eau = m.region === 'marais' && !garde && dansEau(m, b), v = b.n.vit * (eau ? 1.2 : 1), dj = m.mort ? 99 : ecart(b, j), P = T.peuples[b.espece]; b.eau = eau;
  if (garde && b.ami) { b.mode = 'balade'; stop(m, b, dt); if (dj < 5) regarder(b, j); return; }
  if (b.festin > 0) { b.festin -= dt; b.geste = 'mange'; stop(m, b, dt); return; }
  if ((b.tPense -= dt) <= 0) {
    b.tPense = 0.25;
    const clair = nuit && !b.assaut && eclaire(m, j), vis = clair ? 0 : visible(m), vue = (garde ? 5.5 : nuit || (eau && j.eau) ? 12 : b.n.furtif ? 8.5 : 10.5) * vis, craintif = !garde && !b.assaut && (P.k >= 45 || (p.bande >= 3 && arme(m)));
    let cible = null, best = b.cible ? 13 : 1e9;
    if (b.assaut) { cible = b.assaut.fini ? null : b.assaut; if (!cible) b.assaut = null; } // celui-ci s'en prend à un villageois
    else if (!b.repos) for (const o of m.mort ? m.betes : [j, ...m.betes]) {
      if (!(o.joueur || o.allie || o.enfant) || o.role === 'partenaire' || (o.joueur && (j.protege || clair)) || (craintif && o.role !== 'petit' && !o.enfant)) continue;
      const d = ecart(b, o) * (o.role === 'petit' ? 0.75 : 1); if (d < (b.cible ? Math.max(vue, vis ? 12 : 0) : vue) && d < best && (!garde || dist(o, b.arbre) < 9)) { best = d; cible = o; }
    }
    // L'équilibre de la région : les rôdeurs chassent aussi les troupeaux
    if (!cible && !garde && !b.repos && !b.repu && m.alea() < 0.03) { cible = m.betes.find(o => o.role === 'proie' && dist(o, b) < 14 && dist(o, j) < 40) ?? null; }
    else if (!cible && b.cible?.role === 'proie' && !b.cible.fini && dist(b, b.cible) < 16) cible = b.cible;
    if (cible && !b.cible) { b.chasse = 0; if (cible.joueur || cible.allie) { if (m.t - (b.vuA ?? -99) > 14) evt(m, 'repere', { b, cible }); b.vuA = m.t; emouvoir(b, 'colere', 'exclam', 1.4); } }
    if (!cible && b.cible === j) { evt(m, clair ? 'lumiere' : 'seme', { x: b.x, y: b.y, b }); emouvoir(b, clair ? 'peur' : 'surpris', clair ? 'exclam' : 'question', 1.6); b.repos = 5; b.cap = Math.atan2(b.y - j.y, b.x - j.x); }
    // Un rôdeur flaire ta trace de loin et remonte vers toi, sauf si tu te caches ou restes près d'un village
    if (!cible && !garde && !b.repos && !craintif && vis && dj < 42 && !j.protege && dist(j, ter.village) > ter.village.r + 5 && dist(j, T.taniere) > 9 && m.alea() < 0.013) b.flair = 6 + m.alea() * 5;
    if (craintif && !cible && dj < 7 && !m.mort) { b.menace = j; b.fuite = 1.6; emouvoir(b, 'peur', 'larme', 1.4); }
    b.cible = cible;
  }
  if (b.cible) {
    b.mode = 'chasse'; b.chasse += dt; vers(m, b, b.cible, v * (b.chasse > 5 && b.cible !== b.assaut ? 0.85 : 1), 3, dt);
    if (b.chasse > (b.assaut ? 40 : 9)) { b.cible = b.assaut = null; b.repos = 7; evt(m, 'seme', { x: b.x, y: b.y }); }
    return;
  }
  b.mode = 'balade';
  if (garde) { const o = { x: b.arbre.x + 2.8, y: b.arbre.y + 1.9 }; if (dist(o, b) > 0.8) vers(m, b, o, 2, 3, dt); else { b.mode = 'dort'; stop(m, b, dt); } return; }
  if ((b.flair = Math.max(0, (b.flair ?? 0) - dt)) && !j.cachee && !m.mort) { b.cap = Math.atan2(j.y - b.y, j.x - b.x) + Math.sin(m.t + b.r * 40) * 0.5; avancer(m, b, Math.cos(b.cap), Math.sin(b.cap), 2.9, 2, dt); return; }
  // En vadrouille : un coin après l'autre, en contournant les endroits habités
  if (!b.but || dist(b, b.but) < 2 || (b.tBut -= dt) <= 0) { b.but = coin(m); b.tBut = 14 + m.alea() * 10; }
  let dx = b.but.x - b.x, dy = b.but.y - b.y; const n = Math.hypot(dx, dy) || 1; dx /= n; dy /= n;
  for (const [o, r] of [[ter.village, 17], [T.taniere, 11], [ter.carrefour, 9]]) { const d = dist(b, o) || 1; if (d < r) { const k = 2.2 * (1 - d / r) + 0.6; dx += (b.x - o.x) / d * k; dy += (b.y - o.y) / d * k; } }
  b.cap = Math.atan2(dy, dx) + Math.sin(m.t * 0.7 + b.r * 50) * 0.35; avancer(m, b, Math.cos(b.cap), Math.sin(b.cap), 2, 2, dt);
}

function vivreAllie(m, b, dt) {
  const { joueur: j, partie: p } = m, v = b.n.vit * m.st.vitesse;
  if (b.role === 'partenaire') { const d = dist(b, j); if (d < 9) vers(m, b, j, v * 0.7, 4, dt); else stop(m, b, dt); if (!b.emo) emouvoir(b, 'amour', 'note', 2); return; }
  b.pv = Math.min(b.pvMax, b.pv + dt / 6);
  if (dist(b, j) > 26) { b.x = j.x - 6; b.y = j.y; return; }
  if (b.role === 'petit' && (b.age += dt) > 60 && p.terre.equipe.length < tailleBande(p)) { b.fini = true; p.terre.petits--; const nom = recruter(p); evt(m, 'grandit', { x: b.x, y: b.y, nom }); m.renfort = true; return; }
  if (b.role === 'membre' && m.ordre && !m.mort) {
    const o = m.ordre; if (dist(o, j) > 20) { m.ordre = null; return; }
    vers(m, b, o, v * 1.2, 5, dt); if (ecart(b, o) < 0.5 && !b.tFrappe) { b.tFrappe = 0.7; b.bouche = 1; toucher(m, o, 0.45 * m.st.force, b); } return;
  }
  const c = b.role === 'membre' && m.st.viande && m.carcasses.find(c => dist(c, j) < 9);
  if (c) { if (dist(c, b) > b.r + 0.9) vers(m, b, c, v * 0.8, 5, dt); else { stop(m, b, dt); b.geste = 'mange'; } return; }
  suivre(m, b, dt, v);
}
/** Un nouveau membre rejoint la bande : on lui trouve un nom. */
export function recruter(p) { const nom = NOMS_BANDE.find(n => !p.terre.equipe.some(q => q.nom === n)); p.terre.equipe.push({ nom, loy: 65 }); p.bande = p.terre.equipe.length; return nom; }
/** La loyauté de la bande suit ce qu'elle vit avec toi. */
function loyaute(m, d) { for (const q of m.partie.terre.equipe) q.loy = borne(q.loy + d * (caractere(q.nom) === 'fier' ? 1.3 : 1), 0, 100); }
function perdreMembre(m, b) {
  const T = m.partie.terre; b.fini = true;
  if (b.role === 'petit') T.petits--; else if (!b.invite) { T.equipe = T.equipe.filter(q => q.nom !== b.nom); m.partie.bande = T.equipe.length; loyaute(m, -8); } else { mourirClan(m, b); }
  evt(m, 'compagnon', { x: b.x, y: b.y, b, petit: b.role === 'petit', reste: m.partie.bande });
}

/** Coup porté par la bande, hors face-à-face. */
function toucher(m, o, n, par) {
  o.pv -= n; o.tMal = 0.25; evt(m, 'touche', { x: o.x, y: o.y, b: o });
  if (o.pv <= 0) { m.ordre = null; abattre(m, o, true); return; }
  if (o.role === 'proie') { if (!o.n.cornu) { o.menace = par; o.fuite = 2; } } else { o.cible = par; o.repos = 0; }
}
function mordreAllie(m, b, o) {
  b.tFrappe = 1.3; b.bouche = 1; o.pv--; o.tMal = 0.3; evt(m, 'touche', { x: o.x, y: o.y, b: o });
  if (o.pv > 0) return;
  b.cible = null; b.repos = 9;
  if (o.allie) perdreMembre(m, o);
  else if (o.role === 'proie') { o.fini = true; perte(m.partie.terre, o.espece); m.carcasses.push({ x: o.x, y: o.y, r: 0.5 + o.r * 0.4, reste: 4, max: 4, t: 50 }); b.repu = true; evt(m, 'proieTuee', { x: o.x, y: o.y, b: o }); }
  else if (o.enfant) { o.fini = true; evt(m, 'croque', { b: o, par: b }); if (o.mode === 'suit') { acte(m, 'abandon', o, { force: true }); } finSituation(m, false); }
  else { const vu = dist(o, m.joueur) < 13; o.fini = true; mourirClan(m, o); evt(m, 'croque', { b: o, par: b }); if (vu) acte(m, 'passif', o, { force: true }); finSituation(m, false); }
}
function mourirClan(m, b) {
  const T = m.partie.terre, P = T.peuples[clanDe(b.espece)]; if (!P) return false;
  if (b.enfant || b.role === 'chef') return false;
  P.noms = (P.noms ?? []).filter(n => n !== b.nom); P.amis = P.amis.filter(n => n !== b.nom); P.plies = P.plies.filter(n => n !== b.nom); P.rancunes = P.rancunes.filter(r => r.n !== b.nom); T.invites = T.invites.filter(q => q.n !== b.nom);
  return perte(T, b.espece);
}

function contacts(m, dt) {
  const { joueur: j } = m, C = m.terrain.arbres;
  if (m.renfort) { m.renfort = false; rassembler(m); }
  if (j.tCharge && !m.mort) for (const a of C) if (a.n > 0 && dist(a, j) < j.r * 0.6 + a.r + 0.75 && !a.secoue) { a.secoue = 1.2; secouer(m, a); }
  for (const a of C) if (a.secoue) a.secoue = Math.max(0, a.secoue - dt);
  for (const b of m.betes) {
    if (b.fini) continue;
    if (b.allie) continue;
    if (b.cible && b.cible !== j && !b.cible.fini && ecart(b, b.cible) < 0.4 && !b.tFrappe) mordreAllie(m, b, b.cible);
    if (m.mort || m.duel || b.enfant || ecart(b, j) > 0.4) continue;
    if (j.tCharge) {
      if (b.role === 'voleur') { attraper(m, b); continue; }
      if (b.role === 'proie' && !b.suit && m.st.viande && !b.fini) { monter(m, b); return; }
      if (b.ami || b.role === 'commere' || (b.role === 'proie' && !arme(m))) continue;
      if (arme(m) || b.role === 'chasseur' || b.role === 'garde') { affronter(m, b, true); return; }
    }
    if (b.mode === 'chasse' && !j.protege && (b.cible === j || b.role === 'clan')) { affronter(m, b, false); return; }
  }
}
function secouer(m, a) {
  const { joueur: j, st } = m;
  for (let n = Math.min(a.n, st.bras ? 4 : 3); n > 0; n--) { a.n--; const q = m.alea() * Math.PI, R = a.geant ? 3 : 2; m.objets.push({ g: m.R.fruits[Math.floor(m.alea() * m.R.fruits.length)], x: borne(a.x + Math.cos(q) * R, 2, L - 2), y: borne(a.y + 0.5 + Math.sin(q) * R * 0.7, 2, H - 2), h: 2.2 + m.alea(), t: 60, ph: m.alea() * 9 }); }
  evt(m, 'secoue', { x: a.x, y: a.y, a });
  // Le bruit réveille le gardien
  const g = a.geant && m.betes.find(b => b.arbre === a && !b.ami); if (g && !g.cible && !j.protege) { g.cible = j; g.chasse = 0; g.repos = 0; emouvoir(g, 'colere', 'rogne', 2); evt(m, 'repere', { b: g, cible: j }); }
}
function attraper(m, b) {
  b.butin = null; b.menace = m.joueur; b.fuite = 4; emouvoir(b, 'peur', 'larme', 2); evt(m, 'chasse', { x: b.x, y: b.y });
  if (b.tresor) { m.objets.push({ g: b.tresor, x: b.x, y: b.y, h: 0.8, t: 120, vole: true, de: m.R.clan, pose: 0.3 }); b.tresor = null; evt(m, 'butin', { x: b.x, y: b.y }); if (m.situation) m.situation.etape = 'rendre'; }
}

// ───────────── Chasse : tenir sur le dos de la proie ─────────────

const COTES = ['haut', 'bas', 'gauche', 'droite'];
function monter(m, b) {
  const j = m.joueur, n = borne((b.n.cornu ? 3 : 2) + +(m.region !== 'prairie') - +!!j.surprise - +(presDe(m, b, 9).length >= 2), 1, 4);
  j.tCharge = 0; affoler(m, b, j); b.fuite = 0; b.emo = null;
  m.prise = { b, reste: n, total: n, dir: null, avant: null, t: 0, delai: 1, pause: 0.6, zone: 'neutre', cap: Math.atan2(b.y - m.terrain.village.y, b.x - m.terrain.village.x) + (m.alea() - 0.5), secousse: 0 };
  evt(m, 'prise', { b, n });
}
function pasPrise(m, dt, e) {
  const q = m.prise, { b } = q, j = m.joueur, v = b.n.vit * 0.95; j.tMal = Math.max(0, j.tMal - dt);
  if (b.x < 10 || b.x > L - 10 || b.y < 8 || b.y > H - 8) q.cap = Math.atan2(H / 2 - b.y, L / 2 - b.x); else q.cap += Math.sin(m.t * 1.3 + b.r * 9) * dt * 0.9;
  avancer(m, b, Math.cos(q.cap), Math.sin(q.cap), v, 5, dt); bouger(m, b, dt); Object.assign(j, { x: b.x, y: b.y, vx: b.vx, vy: b.vy, sens: b.sens });
  q.secousse = Math.max(0, q.secousse - dt); const avant = q.zone; q.zone = zoneDe(e.geste, avant); const pris = q.zone !== avant && q.zone !== 'neutre' ? { avant: 'droite', arriere: 'gauche' }[q.zone] ?? q.zone : null;
  if (q.pause > 0) { if ((q.pause -= dt) <= 0) { const l = COTES.filter(c => c !== q.avant); q.dir = l[Math.floor(m.alea() * l.length)]; q.delai = (1.25 - 0.04 * m.partie.terre.niveau) * b.n.tempo; q.t = 0; q.secousse = 0.3; evt(m, 'ruade', { dir: q.dir, b }); } return; }
  q.t += dt;
  if (pris === q.dir) { q.reste--; q.avant = q.dir; q.dir = null; q.pause = 0.42; evt(m, 'tient', { reste: q.reste, x: j.x, y: j.y }); if (q.reste <= 0) { m.prise = null; j.protege = 0.6; j.y += 0.4; capturer(m, b); } }
  else if (pris || q.t > q.delai) {
    m.prise = null; j.x -= b.sens * 1.2; j.y += 0.8; j.vx = j.vy = 0; j.tMal = 0.4; j.protege = 0.8; b.menace = j; b.fuite = 4; if (b.n.cornu) j.pv = Math.max(1, j.pv - 1);
    evt(m, 'ejecte', { x: j.x, y: j.y, b, mal: !!b.n.cornu });
  }
}
function capturer(m, b) { b.galop = null;
  if (m.partie.terre.peuples[b.espece].pop <= 1) { m.choix = { type: 'dernier', b, options: ['relacher', 'croquer'] }; stop(m, b, 1); evt(m, 'choix', m.choix); } else abattre(m, b);
}

/** Fin d'un animal : croqué, ou chassé si l'on ne mange pas de viande. */
function abattre(m, b, parBande = false) {
  const { st, partie: p } = m, T = p.terre, gain = { proie: 4, chasseur: 14, garde: 22, voleur: 3 }[b.role] ?? 12;
  b.fini = true; evt(m, 'gagne', { x: b.x, y: b.y, b, n: gain, allie: parBande }); gagner(m, gain);
  if (st.viande && b.role !== 'commere') { const n = b.n.gibier ?? Math.round(4 + b.r * 5); m.carcasses.push({ x: b.x, y: b.y, r: 0.5 + b.r * 0.45, reste: n, max: n, t: 60 }); m.tVoleur = p.social === 'solo' ? 4 : 3; }
  if (b.role === 'garde') { T.gardes.push(b.rangGarde); }
  acte(m, b.role === 'chasseur' || b.role === 'voleur' ? 'vaincre' : 'croquer', b);
  const dernier = b.role === 'clan' ? mourirClan(m, b) : b.role === 'proie' || b.role === 'chasseur' ? perte(T, b.espece) : false;
  if (b.role === 'clan') { const P = T.peuples[b.espece]; P.garde = Math.min(3, P.garde + 1); }
  if (b.role === 'clan' && !dernier && !b.ligue) { const l = m.betes.filter(o => o.role === 'clan' && o.espece === b.espece && !o.fini && !o.ami && o.nom); if (l.length && T.vengeurs.length < 2 && !b.vengeur) T.vengeurs.push({ e: b.espece, n: l[Math.floor(m.alea() * l.length)].nom, pour: b.nom, r: m.region }); }
  if (b.vengeur) T.vengeurs = T.vengeurs.filter(q => q.n !== b.nom);
  if (dernier) disparaitre(m, b);
  butin(m, b);
}
function disparaitre(m, b) {
  const T = m.partie.terre, q = { a: 'disparition', e: b.espece, n: b.n.pl };
  if (b.role !== 'clan') apprendre(T, m.R.clan, q); retentir(T, q); evt(m, 'disparu', { e: b.espece, clan: b.role === 'clan' });
  if (b.role === 'clan' && b.espece === m.R.clan) { if (m.chef) m.chef.fini = true; evt(m, 'region', { issue: 'disparu' }); }
}
function butin(m, b) { const id = pieceInconnue(m); if (id && !m.capsule && m.alea() < 0.25) m.capsule = { x: b.x, y: b.y, id }; }

// ───────────── Rencontres ─────────────

/** Un bond contre quelqu'un, ou quelqu'un qui te rattrape. Bien caché, le premier coup compte double, triple en solitaire. */
function affronter(m, b, charge) {
  const j = m.joueur, clan = b.role === 'clan' || b.role === 'chef', furieux = clan && b.mode === 'chasse', surpris = charge && clan && !furieux && !sport(m, b);
  const agresseur = surpris || (furieux && !b.vengeur && !b.ligue && (m.alarme > 0 || b.poursuit > 0)); // ceux que l'alarme lance à tes trousses paient encore ta première faute
  let surprise = charge ? (j.surprise ? (m.partie.social === 'solo' ? 1.4 : 0.8) : 0.1) : 0; if (furieux) b.cible = j;
  const file = surpris ? alerter(m, b) : furieux ? m.betes.filter(o => o !== b && o.role === 'clan' && o.mode === 'chasse' && !o.ko && !o.fini && dist(o, j) < 11).sort((x, y) => dist(x, j) - dist(y, j)).slice(0, 3) : [];
  // Personne ne touche au chef sans passer par ses gardes
  if (agresseur && b.role === 'chef' && file.length) { const g = file.shift(); file.push(b); Object.assign(g, { x: b.x + (j.x < b.x ? -1.4 : 1.4), y: b.y }); evt(m, 'gardes', { b: g, chef: b }); surprise = 0.1; b = g; }
  const vise = file.includes(m.chef) ? m.chef : b; lancer(m, b, { surprise, agresseur, file }); m.bagarre = { premier: agresseur ? vise : b, l: [], sournois: surprise > 0.5 };
}
const sport = (m, b) => { const A = m.terrain.arene; return !!A && dist(b, A) < A.r + 3; };
/** Tu t'en prends à quelqu'un sans raison : l'alarme sonne et ses voisins accourent. Renvoie ceux qui prendront sa place, dans l'ordre. */
function alerter(m, b) {
  const V = m.terrain.village, P = peuple(m, b.espece), chez = dist(b, V) < V.r + 6, chef = b.role === 'chef', bon = o => o !== b && o.role === 'clan' && !o.enfant && !o.fini && !o.ko && !o.champion && (!o.ami || P.issue === 'allie') && affinite(o.espece, b.espece) > 0;
  const l = m.betes.filter(o => bon(o) && dist(o, b) < (chez ? 24 : 9)).sort((x, y) => (y.sentinelle ? 1 : 0) - (x.sentinelle ? 1 : 0) || dist(x, b) - dist(y, b)), n = (chez ? 4 : 1) + P.garde + (b.n.fier ? 1 : 0) - (b.n.timide ? 1 : 0) - (attitude(P) === 'terrifie' ? 2 : 0);
  const file = l.slice(0, borne(chef ? Math.max(4, n + 1) : n, 0, 6));
  if (chez && !chef && m.chef && !m.chef.fini && !m.chef.ami && P.garde >= 1) file.push(m.chef); // à la deuxième attaque, le chef s'en mêle
  if (chez) { P.garde = Math.min(3, P.garde + 1); sonner(m, b); } if (file.length) evt(m, 'renforts', { b, file });
  return file;
}
/** L'alarme : tant que tu restes dans les parages, le village te court après. */
function sonner(m, b) { if (!m.alarme) evt(m, 'alarme', { b }); m.alarme = 45; }
/** Il est hors de combat, mais le suivant prend déjà sa place : ni repos, ni soins, tant que la bagarre dure. */
function relayer(m, d, issue, file) {
  const { b } = d, j = m.joueur, B = m.bagarre; B.l.push({ b, coups: d.coups, ko: issue === 'aterre' }); b.pv = Math.max(1, b.pv); Object.assign(b, { cible: null, mode: 'balade', repos: 9 });
  if (issue === 'aterre') b.ko = 16; else { b.menace = j; b.fuite = 3; emouvoir(b, 'peur', 'larme', 2); }
  const suivant = file.shift(); evt(m, 'relais', { b: suivant, de: b, reste: file.length });
  lancer(m, suivant, { file, agresseur: d.agresseur, relais: { vaincus: B.l.length, garde: d.garde, secours: d.secours } });
}
/** Après une bagarre que tu as cherchée, chacun de ceux que tu as touchés t'en veut. Les Grognacs, eux, respectent un combat franc. */
function comptes(m, B, agresseur, epreuve) {
  if (!agresseur || epreuve) return null; const premier = B.premier, V = m.terrain.village, franc = premier.n.fier && !B.sournois; let coups = 0, ko = false;
  for (const q of B.l) { if (q.b.role !== 'clan') { if (q.b.role === 'chef') { coups += q.coups; ko ||= q.ko; } continue; } coups += q.coups; ko ||= q.ko; if (!q.coups || franc || sport(m, q.b)) continue; const g = q.ko ? 3 : q.coups > 1 ? 2 : 1; envouloir(peuple(m, q.b.espece), q.b.nom, g); q.b.ami = false; q.b.c = Math.min(q.b.c, -10 - 12 * g); }
  if (!coups || sport(m, premier)) return null;
  return B.l.length > 1 && dist(premier, V) < V.r + 8 ? 'assaut' : franc ? 'frapper' : ko || coups > 1 ? 'tabasser' : 'frapper';
}
function lancer(m, b, o = {}) {
  const j = m.joueur; Object.assign(j, { tapi: false, cachee: false, surprise: false });
  if (!o.relais) { m.bagarre = { premier: b, l: [], sournois: false }; o.rancune = b.role === 'clan' && !o.epreuve ? rancune(peuple(m, b.espece), b.nom)?.g ?? 0 : 0; }
  const fauve = b.role === 'chasseur', aide = fauve ? m.betes.filter(q => q !== b && ((q.role === 'proie' && q.n.cornu && m.partie.terre.peuples[q.espece].c >= 25) || (q.role === 'clan' && q.ami && q.car === 'brave')) && dist(q, j) < 9).length : 0;
  ouvrir(m, b, { ...o, soutien: (o.soutien ?? 0) + presDe(m, j, 10).length + Math.min(2, aide) });
  // On se fait face là où il y a la place : ni dans l'eau, ni dans un arbre
  const c = m.duel.centre, libre = (x, y) => [-2, 0, 2].every(d => m.terrain.sol(x + d, y) !== 'eau') && m.terrain.solides.every(s => Math.hypot(Math.max(0, Math.abs(s.x - x) - 2), s.y - y) > s.r + 0.8);
  for (let i = 0; i < 40; i++) { const a = i * 2.4, d = i * 0.16, x = borne(c.x + Math.cos(a) * d, 8, L - 8), y = borne(c.y + Math.sin(a) * d, 5, H - 5); if (libre(x, y)) { m.duel.centre = { x, y }; break; } }
}

const dette = (m, b) => { const T = m.partie.terre; if (b.nom && b.role !== 'chef' && !T.dettes.some(q => q.n === b.nom)) { T.dettes.push({ n: b.nom, e: b.espece }); if (T.dettes.length > 5) T.dettes.shift(); } };
/** Quelqu'un que tu as aidé surgit au pire moment et te sauve la mise. */
function secourir(m, d) {
  const T = m.partie.terre; if (d.secours || !T.dettes.length || d.epreuve || m.final) return false;
  const i = Math.max(0, T.dettes.findIndex(q => NATURE[q.e].region === m.region)), q = T.dettes.splice(i, 1)[0]; if (q.n === d.b.nom) return false;
  d.secours = true; m.joueur.pv = Math.min(m.joueur.pvMax, m.joueur.pv + 2); d.b.pv = Math.max(0.5, d.b.pv - 2.5); d.b.tMal = 0.5; evt(m, 'secours', { n: q.n, e: q.e, b: d.b }); return true;
}

function apresDuel(m, issue) {
  const d = m.duel, { b } = d, { joueur: j, partie: p } = m, T = p.terre, P = T.peuples[clanDe(b.espece)], clan = b.role === 'clan', chef = b.role === 'chef', fauve = b.role === 'chasseur', s = m.situation;
  m.duel = null; j.protege = Math.max(j.protege, 1.8); j.tRechargeBond = 0.4;
  const file = d.file.filter(o => !o.fini && !o.ko); if (file.length && ['aterre', 'soumis', 'lasse'].includes(issue)) { relayer(m, d, issue, file); return; }
  Object.assign(b, { cible: null, mode: 'balade', repos: 9, fuite: 0 });
  const B = m.bagarre, premier = B.premier; m.bagarre = null; B.l.push({ b, coups: d.coups, ko: issue === 'aterre' }); if (B.l.length > 1 && issue !== 'perdu') gagner(m, 8 * (B.l.length - 1));
  const Pv = peuple(m, premier.espece), traitre = d.agresseur && B.l.some(q => q.coups) && !sport(m, premier) && !d.epreuve && (premier.ami || Pv?.issue === 'allie'), faute = comptes(m, B, d.agresseur, d.epreuve);
  if (traitre) trahir(m, premier); else if (faute && issue !== 'aterre') acte(m, faute, premier);
  if (b.ligue) { m.partie.terre.poursuite = T.jour; for (const o of m.betes) if (o.ligue && !['perdu', 'fuir'].includes(issue)) { o.ligue = false; o.menace = j; o.fuite = 8; o.repos = 99; o.part = true; } }
  if (m.final && chef) { trancherFinal(m, b, issue); return; }
  if (clan) arene(m, b, issue === 'ami' || issue === 'soumis' || issue === 'aterre');
  const partir = () => { b.menace = j; b.fuite = 4; };
  if (d.rancune && (issue === 'ami' || (issue === 'soumis' && b.n.fier))) { // des excuses, ce n'est pas encore l'amitié : un cran par jour
    const reste = adoucir(P, b.nom, 1, 'p', T.jour); b.c = reste ? -15 * reste : 5; b.boude = 20; emouvoir(b, reste ? 'surpris' : 'content', reste ? 'points' : 'coeur', 3); gagner(m, 10); evt(m, 'excuse', { b, reste }); verifier(m); return;
  }
  if (issue === 'ami') {
    if (b.nouvelle?.mauvais) { b.nouvelle = null; evt(m, 'promis', { b }); }
    emouvoir(b, 'amour', 'coeur', 3); gagner(m, { clan: 24, chef: 20, proie: 12, garde: 28, commere: 10, chasseur: 22 }[b.role] ?? 8); b.c = Math.max(b.c, 65); evt(m, 'ami', { b, chef: d.epreuve === 'ami' });
    if (d.epreuve === 'ami') { allier(m); return; }
    if (clan) { if (!b.ami) { b.ami = true; b.plie = false; P.plies = P.plies.filter(n => n !== b.nom); if (b.nom && !P.amis.includes(b.nom)) P.amis.push(b.nom); dette(m, b); acte(m, 'amitie', b); } else acte(m, 'danse', b); if (b.vengeur) { T.vengeurs = T.vengeurs.filter(q => q.n !== b.nom); b.vengeur = null; } }
    else if (chef) acte(m, 'danse', b);
    else if (b.role === 'garde') { b.ami = true; if (!T.gardes.includes(b.rangGarde)) T.gardes.push(b.rangGarde); }
    else if (b.role === 'commere') T.amadouee = true;
    else if (P) { P.c = borne(P.c + 24, -100, 100); if (fauve) b.repos = 90; }
  } else if (issue === 'soumis') {
    if (b.nouvelle?.mauvais) { b.nouvelle = null; evt(m, 'promis', { b, peur: true }); }
    emouvoir(b, 'peur', 'points', 3); evt(m, 'soumis', { b, chef: d.epreuve === 'duel' });
    if (d.epreuve === 'duel') { dominer(m, 0); return; }
    if (chef && d.agresseur) { evt(m, 'coupDeForce', { b }); dominer(m, -30); return; }
    gagner(m, { clan: 20, chef: 24, proie: 6, garde: 24, chasseur: 14 }[b.role] ?? 6);
    if (clan) { b.plie = true; b.vengeur = null; T.vengeurs = T.vengeurs.filter(q => q.n !== b.nom); if (b.nom && !P.plies.includes(b.nom)) P.plies.push(b.nom); acte(m, 'impressionner', b); } else { if (P) P.k = borne(P.k + 15, 0, 100); if (b.role === 'garde') b.repos = 45; partir(); acte(m, 'vaincre', b); }
  } else if (issue === 'aterre') {
    if (clan || chef || b.role === 'garde' || b.role === 'commere') { m.choix = { type: 'aterre', b, options: b.role === 'commere' ? ['epargner'] : ['epargner', chef || !m.st.viande ? 'humilier' : 'croquer'], epreuve: d.epreuve ?? (chef && d.agresseur ? 'force' : null), faute: traitre ? 'trahir' : faute, premier }; evt(m, 'choix', m.choix); return; }
    if (m.st.viande) abattre(m, b); else { gagner(m, 14); b.pv = 1; if (P) P.k = borne(P.k + 18, 0, 100); evt(m, 'gagne', { x: b.x, y: b.y, b, n: 14 }); partir(); b.repos = 40; acte(m, 'vaincre', b); }
  } else if (issue === 'perdu') {
    if (fauve || b.vengeur || b.ligue || (clan && P.c <= -55 && !b.n.fier)) { relever(m) || mourir(m); m.alarme = 0; } else raclee(m, b, P, d.agresseur);
  } else if (issue === 'fuir') {
    if (fauve) { b.cible = j; b.chasse = 0; b.repos = 0; j.protege = 1.2; } else if ((clan || chef) && d.combat) { acte(m, 'fuir', b); if (d.agresseur) { if (m.alarme) m.alarme = 45; for (const o of [b, ...file]) if (o.role === 'clan') Object.assign(o, { poursuit: 9, repos: 0 }); j.protege = 1; } } else b.tSalut = 6;
    evt(m, 'abandon', { b, combat: d.combat });
  } else if (issue === 'ennui') { b.c = borne(b.c - 5, -100, 100); b.boude = 40; emouvoir(b, 'degout', 'points', 3); evt(m, 'boude', { b });
  } else if (issue === 'partir') { b.tSalut = 8; b.boude = 6; }
  else { // paix, lasse : on en reste là, mais on n'oublie pas
    if (fauve) { b.repos = 35; gagner(m, 9); partir(); } else if (!d.agresseur) b.c = borne(b.c + 8, -100, 100);
    if (clan || chef) { m.alarme = 0; j.protege = 6; for (const o of [b, ...file]) o.repos = 14; }
    evt(m, 'lasse', { b });
  }
  if (s?.type === 'attaque' && b === s.fauve && ['ami', 'soumis', 'aterre', 'paix', 'lasse'].includes(issue)) sauvetage(m);
  verifier(m);
}
/** Perdre contre un clan ne tue pas : on repart avec une bosse et la réputation en moins. */
function raclee(m, b, P, agresseur) {
  const { joueur: j, partie: p } = m, perte_ = Math.round(p.adn * (agresseur ? 0.5 : 0.35)), V = m.terrain.village;
  if (agresseur && dist(j, V) < V.r + 9) { const o = point(m, V.r + 9, V.r + 16, V); if (o) Object.assign(j, o, { vx: 0, vy: 0 }); } m.alarme = 0; // on te jette hors du village
  p.adn -= perte_; j.pv = Math.max(2, Math.ceil(j.pvMax / 3)); j.protege = 5; b.repos = 40; emouvoir(b, 'fier', 'rogne', 2.5);
  if (P && b.role !== 'garde') acte(m, 'perdre', b); evt(m, 'raclee', { b, adn: perte_, dehors: !!agresseur });
}

/** Que faire d'un adversaire à terre, ou du dernier de son espèce ? */
function trancher(m, id) {
  const c = m.choix; if (!c?.options.includes(id)) return;
  const { b } = c, P = peuple(m, b.espece), chef = b.role === 'chef'; m.choix = null; m.joueur.protege = 2.2; b.pv = b.pvMax; b.repos = 25;
  if (c.type === 'dernier') { if (id === 'croquer') { b.pv = 0; abattre(m, b); } else { b.menace = m.joueur; b.fuite = 3; P.c = borne(P.c + 45, -100, 100); gagner(m, 14); acte(m, 'epargner', b); evt(m, 'relache', { b }); } verifier(m); return; }
  if (m.final && chef) { trancherFinal(m, b, id === 'humilier' ? 'humilie' : 'soumis'); return; }
  if (chef && c.epreuve) { if (c.epreuve === 'force') evt(m, 'coupDeForce', { b }); dominer(m, (id === 'humilier' ? -30 : 12) - (c.epreuve === 'force' ? 32 : 0)); return; }
  if (id === 'croquer') { if (c.faute && c.faute !== 'trahir' && c.premier !== b) acte(m, c.faute, c.premier); b.pv = 0; abattre(m, b); }
  else if (c.faute) { // c'est toi qui as commencé : l'épargner ne répare rien
    if (id === 'humilier') { envouloir(P, b.nom, 4); acte(m, 'humilier', b); } else if (c.faute !== 'trahir') acte(m, c.faute, c.premier);
    gagner(m, id === 'epargner' ? 12 : 20); emouvoir(b, id === 'epargner' ? 'mefiant' : 'triste', id === 'epargner' ? 'brise' : 'larme', 3); evt(m, id === 'epargner' ? 'rancunier' : 'humilier', { b });
    if (b.role === 'clan') { b.plie = true; if (b.nom && !P.plies.includes(b.nom)) P.plies.push(b.nom); b.menace = m.joueur; b.fuite = 3; }
  } else {
    acte(m, id, b); gagner(m, id === 'epargner' ? 18 : 24); emouvoir(b, id === 'epargner' ? 'surpris' : 'triste', id === 'epargner' ? 'exclam' : 'larme', 2.5); evt(m, id, { b });
    if (id === 'epargner' && !rancune(P, b.nom)) dette(m, b); if (id === 'humilier' && !b.n.fier) envouloir(P, b.nom, 2);
    if (b.role === 'clan') { b.plie = true; if (b.nom && !P.plies.includes(b.nom)) P.plies.push(b.nom); if (b.vengeur) { m.partie.terre.vengeurs = m.partie.terre.vengeurs.filter(q => q.n !== b.nom); b.vengeur = null; } }
    if (b.role === 'garde') { b.menace = m.joueur; b.fuite = 4; b.repos = 60; }
  }
  if (m.situation?.fauve === b) sauvetage(m);
  verifier(m);
}

function clore(m, issue, a) {
  const T = m.partie.terre, P = peuple(m), q = { a, e: m.R.clan, n: NATURE[m.R.clan].pl };
  P.issue = issue; P.faute = 0; apprendre(T, m.R.clan, q); retentir(T, q); gagner(m, 70); m.joueur.protege = 5; m.joueur.pv = m.joueur.pvMax;
  for (const b of m.betes) { if (b.role === 'chasseur') { b.cible = null; b.repos = 14; } if ((b.role === 'clan' || b.role === 'chef') && !b.enfant) { b.ami = issue === 'allie'; b.plie = !b.ami; b.nouvelle = null; b.vengeur = null; emouvoir(b, b.ami ? 'content' : 'peur', b.ami ? 'coeur' : 'points', 4); } }
  evt(m, 'region', { issue });
}
function allier(m) { const P = peuple(m); P.c = Math.max(P.c, 70); clore(m, 'allie', 'alliance'); }
function dominer(m, c) { const P = peuple(m); P.k = Math.max(P.k, 76); P.c = borne(P.c + c, -100, 100); clore(m, 'domine', 'domination'); }

/** Frapper un ami : tout le clan le saura, et les autres clans s'en souviendront aussi. */
function trahir(m, b) {
  const T = m.partie.terre, P = peuple(m, b.espece), clan = clanDe(b.espece); P.issue = null; P.faute = 4; P.amis = P.amis.filter(n => n !== b.nom && m.alea() < 0.5); b.ami = false; b.invite = false;
  for (const o of m.betes) if ((o.role === 'clan' || o.role === 'chef') && !o.enfant) { o.ami = P.amis.includes(o.nom); o.c -= 45; }
  for (const r of ORDRE) { const c = REGIONS[r].clan; if (c !== clan) T.peuples[c].c = borne(T.peuples[c].c - 12, -100, 100); }
  acte(m, 'trahir', b, { force: true }); loyaute(m, -12); evt(m, 'trahison', { b });
}

// ───────────── Témoins et rumeurs ─────────────

const STYLE = { croquer: ['chasseur', 1.5], vaincre: ['chasseur', 1.2], humilier: ['chasseur', 2], impressionner: ['chasseur', 1], danse: ['paisible', 6], amitie: ['paisible', 8], cadeau: ['paisible', 4], sauver: ['paisible', 6], petit: ['paisible', 8], epargner: ['paisible', 5], service: ['malin', 0.8], rendre: ['malin', 1], partager: ['paisible', 5] };
/** Un acte a eu lieu : qui l'a vu, qu'en pense-t-il, et à qui va-t-il le répéter ? */
export function acte(m, a, b, { force = false } = {}) {
  const { joueur: j, partie: p } = m, T = p.terre, q = { a, e: b.espece, n: b.nom ?? null }, portee = abri(m, j) || j.tapi ? 5.5 : 11.5;
  if (STYLE[a]) p.style[STYLE[a][0]] += STYLE[a][1];
  if (['sauver', 'petit', 'amitie'].includes(a)) loyaute(m, 5); if (a === 'croquer' && b.role === 'clan') loyaute(m, -5);
  const vus = m.betes.filter(o => o !== b && !o.allie && !o.fini && !o.enfant && ['clan', 'chef', 'commere', 'proie', 'garde'].includes(o.role) && dist(o, b) < portee * (o.role === 'proie' ? 0.75 : 1)).sort((x, y) => dist(x, b) - dist(y, b));
  if (!b.fini && !b.enfant && ['clan', 'chef', 'proie'].includes(b.role)) vus.unshift(b); // la victime est la première au courant
  const especes = new Set(), porteurs = new Map();
  for (const o of vus) {
    const e = effet(o.espece, q); o.c = borne(o.c + e.c * 0.8, -100, 100); o.k = borne(o.k + e.k * 0.8, 0, 100);
    if (o !== b && !o.emo) { if (e.c > 3) emouvoir(o, 'content', 'coeur', 2); else if (e.k > 9) emouvoir(o, 'peur', 'larme', 2); else if (e.c < -3) emouvoir(o, 'colere', 'rogne', 2); }
    if (o.role === 'proie') { if (!especes.has(o.espece)) { especes.add(o.espece); apprendre(T, o.espece, q, 0.6); } continue; }
    if ((o.role !== 'clan' && o.role !== 'chef') || o.ligue) continue;
    if (o.ami && o !== b && !o.visite && e.c <= -10 && o.c < 48) { const P = peuple(m, o.espece); if (P.issue !== 'allie') { o.ami = false; P.amis = P.amis.filter(n => n !== o.nom); evt(m, 'perduAmi', { b: o, q }); } } // un ami qui te voit cogner les siens n'en est plus un
    const cl = clanDe(o.espece); if (!porteurs.has(cl) && Math.abs(e.c) + Math.abs(e.k) >= 4 && (!o.nouvelle || Math.abs(effet(o.espece, o.nouvelle.q).c) < Math.abs(e.c))) { porteurs.set(cl, o); o.nouvelle = { q, t: 1.2 + m.alea(), mauvais: -e.c > e.k }; o.raconte = undefined; if (o.visite) evt(m, 'emissaire', { b: o, q, bien: e.c > 0 }); }
  }
  const porteur = porteurs.get(m.R.clan);
  if (m.commere && !m.commere.fini && dist(m.commere, b) < 14) retentir(T, q);
  // Au milieu du village, inutile de courir le raconter : tout le monde a vu
  const V = m.terrain.village; if (porteur && dist(b, V) < V.r && vus.filter(o => o !== b && (o.role === 'clan' || o.role === 'chef')).length > 1) raconter(m, porteur, true);
  else if (force && !porteur) { const d = apprendre(T, m.R.clan, q, 0.8); evt(m, 'rumeur', { b: null, q, ...d }); }
  else if (!porteur && b.role === 'clan' && effet(b.espece, q).c < -3) evt(m, 'niVuNiConnu', { q });
  else if (porteur && porteur.nouvelle.mauvais && dist(porteur, m.terrain.village) > m.terrain.village.r) evt(m, 'temoin', { b: porteur, q });
  return porteur ?? [...porteurs.values()][0];
}
function raconter(m, b, vu = false) {
  const { q } = b.nouvelle, T = m.partie.terre, clan = clanDe(b.espece), mauvais = effet(clan, q).c < 0, bavard = !vu && b.car === 'bavard'; b.nouvelle = null;
  const avocat = effet(clan, q).c < 0 && effet(clan, q).c > -15 && m.betes.find(o => o !== b && o.ami && o.role === 'clan' && o.espece === b.espece && !o.fini && !o.enfant), d = apprendre(T, clan, q, (vu ? 1 : bavard ? 1.25 : 0.92) * (avocat ? 0.6 : 1));
  for (const o of m.betes) if (o !== b && o.role === 'clan' && o.espece === b.espece && !o.enfant) { o.c = borne(o.c + d.c * 0.6, -100, 100); o.k = borne(o.k + d.k * 0.6, 0, 100); if (!o.emo && dist(o, b) < 6) emouvoir(o, d.c > 2 ? 'content' : d.c < -2 ? 'colere' : 'surpris', d.c > 2 ? 'note' : 'exclam', 1.5); }
  retentir(T, q); evt(m, 'rumeur', { b, q, ...d, vu, ragot: bavard, avocat: avocat || null }); verifier(m);
}
/** Des peuples amis entre eux, et tous fâchés contre toi, s'allient ; la ligue tombe dès que l'un d'eux se calme. */
function liguer(m) { const T = m.partie.terre, l = ligue(T); if (l.length && !T.ligue.length) evt(m, 'ligue', { l }); if (!l.length && T.ligue.length) evt(m, 'finLigue', { l: T.ligue }); T.ligue = l; }
/** Prévient quand l'opinion du clan bascule ou que le chef est prêt à te recevoir. */
function verifier(m) {
  if (m.final) return; const P = peuple(m), at = attitude(P), pret = chefPretPour(m);
  if (m.at && at !== m.at && P.pop > 0) evt(m, 'attitude', { at, avant: m.at }); m.at = at;
  liguer(m);
  if (pret && pret !== m.pret) { evt(m, 'chefPret', { type: pret }); if (m.chef) emouvoir(m.chef, pret === 'ami' ? 'content' : 'colere', 'couronne2', 5); } m.pret = pret;
}
/** Pendant un face-à-face, le clan fait cercle et réagit. */
function public_(m, dt) {
  const o = m.duel?.b ?? m.choix?.b, j = m.joueur, file = m.duel?.file ?? []; if (!o) return; const c = { x: (o.x + j.x) / 2, y: (o.y + j.y) / 2 }; let i = 0;
  for (const b of m.betes) {
    b.tMal = Math.max(0, (b.tMal ?? 0) - dt); if (b === o) continue; if (b.ko > 0) { b.ko = Math.max(2, b.ko - dt); continue; } b.geste = null;
    const f = file.indexOf(b); if (f >= 0) { const but = { x: o.x + 2.1 + f * 1.5, y: o.y - 1.5 + (f % 2) * 2.5 }; if (dist(b, but) > 0.4) vers(m, b, but, 5.5, 6, dt); else { stop(m, b, dt); regarder(b, j); } if (!b.emo) emouvoir(b, 'colere', f ? 'exclam' : 'rogne', 2); bouger(m, b, dt); continue; } // il attend son tour
    if ((b.role !== 'clan' && b.role !== 'chef' && b.role !== 'membre' && b.role !== 'commere') || dist(b, c) > 13) { stop(m, b, dt); bouger(m, b, dt); continue; }
    const ami = b.allie || b.invite, k = i++, a = ami ? Math.PI * (0.86 + 0.12 * k) : -Math.PI * (0.16 + 0.68 * ((k * 0.37) % 1)), but = { x: c.x + Math.cos(a) * (ami ? 3.9 : 6.2), y: c.y + Math.sin(a) * (ami ? 2.6 : 4.4) };
    if (dist(b, but) > 0.6) vers(m, b, but, 3.6, 5, dt); else { stop(m, b, dt); regarder(b, c); } bouger(m, b, dt);
  }
}

/** Les peuples ligués contre toi envoient une expédition par jour : trois costauds qui te cherchent jusque dans la nature. */
function traque(m, dt) {
  const T = m.partie.terre, j = m.joueur; if (!T.ligue.length || T.poursuite === T.jour || m.situation || m.alarme || (m.tLigue -= dt) > 0) return;
  const l = [m.R.clan, m.visiteur].filter(e => T.ligue.includes(e)), o = l.length && dist(j, T.taniere) > 8 && point(m, 20, 27); if (!o) { m.tLigue = 5; return; }
  T.poursuite = T.jour; for (let i = 0; i < 3; i++) creerBete(m, l[i % l.length], o.x + (i - 1) * 1.8, o.y + (i % 2) * 1.4, { car: 'brave', ligue: true }); evt(m, 'traque', { l, x: o.x, y: o.y });
}

// ───────────── À chaque région son danger ─────────────

/** Un choc qui n'est pas un coup : sabots, rochers. */
function heurter(m, n, par, dx, dy) {
  const j = m.joueur; if (j.protege || m.mort) return;
  j.pv = Math.max(0, j.pv - n); Object.assign(j, { tMal: 0.5, protege: 1.4, vx: dx * 9, vy: dy * 9 }); m.coupable = par; evt(m, 'heurte', { x: j.x, y: j.y, par });
  if (m.prise) { m.prise.b.fuite = 3; m.prise = null; } if (j.pv <= 0) relever(m) || mourir(m);
}
/** Prairie : la cavalcade. La terre gronde, puis un troupeau affolé traverse tout. On s'écarte… et on laisse les rôdeurs se faire piétiner. */
function cavalcade(m, dt) {
  const j = m.joueur, C = m.cavalcade, V = m.terrain.village;
  if (!C) {
    if ((m.tZone -= dt) > 0) return; m.tZone = 6; if (m.partie.terre.peuples.cornibou.pop < 4 || dist(j, V) < V.r + 7 || dist(j, m.partie.terre.taniere) < 8 || m.situation || j.protege || m.alarme) return;
    const sens = j.x < 62 ? -1 : j.x > 88 ? 1 : m.alea() < 0.5 ? 1 : -1, y = borne(j.y + (m.alea() - 0.5) * 3, 8, H - 8);
    m.cavalcade = { sens, y, x: j.x - sens * 34, t: 2.8, large: 3.4, n: 0 }; evt(m, 'gronde', { sens, y }); return;
  }
  if (C.t > 0) { if ((C.t -= dt) <= 0) for (let i = 0; i < 10; i++) { const b = creerBete(m, 'cornibou', C.x - C.sens * (i * 1.5 + m.alea() * 2), C.y + (m.alea() - 0.5) * 2 * C.large); b.galop = C; b.v = 10.5 + m.alea(); b.n = { ...b.n, tempo: b.n.tempo * 0.8 }; b.sens = C.sens; } return; }
  if (!m.betes.some(b => b.galop === C)) { m.cavalcade = null; m.tZone = 80 + m.alea() * 60; }
}
function galoper(m, b, dt) {
  const j = m.joueur, C = b.galop; avancer(m, b, C.sens, Math.sin(m.t * 2 + b.r * 40) * 0.08, b.v, 8, dt);
  if (Math.abs(b.x - C.x) > 72 || (b.x < 13 && C.sens < 0) || b.x > L + 6) { b.fini = true; return; }
  if (!j.tCharge && ecart(b, j) < 0.1) heurter(m, 1, 'cornibou', C.sens * 0.6, j.y > b.y ? 1 : -1);
  for (const o of m.betes) if (o.role === 'chasseur' && !o.fini && !o.tMal && ecart(b, o) < 0.1) { o.tMal = 0.6; o.pv -= 4; o.cible = null; o.menace = b; o.fuite = 4; evt(m, 'pietine', { x: o.x, y: o.y, b: o }); if (o.pv <= 0) abattre(m, o, true); }
}
/** Crocs : au pied des grands rochers, un cri ou une secousse fait tomber des pierres. L'ombre au sol prévient. */
const falaise = (m, d) => m.terrain.falaises?.find(f => dist(f, m.joueur) < f.r + d);
function ebouler(m, o, n, k = 1) { for (let i = 0; i < n; i++) { const a = m.alea() * TAU, d = i ? (1.2 + m.alea() * 2.2) * k : 0; m.chutes.push({ x: borne(o.x + (o.vx ?? 0) * 0.35 + Math.cos(a) * d, 2, L - 2), y: borne(o.y + (o.vy ?? 0) * 0.35 + Math.sin(a) * d * 0.8, 2, H - 2), t: 1.15 + i * 0.16, r: 1.15 }); } evt(m, 'eboulis', { x: o.x, y: o.y }); }
function eboulis(m, dt) {
  const j = m.joueur; if (falaise(m, 8) && (m.tZone -= dt) <= 0) { m.tZone = 20 + m.alea() * 22; if (!j.protege) ebouler(m, j, 4); }
  for (const c of m.chutes) {
    if ((c.t -= dt) > 0) continue; c.fini = true; evt(m, 'rocher', { x: c.x, y: c.y });
    for (const o of m.betes) if (!o.fini && !o.allie && !['clan', 'chef', 'commere'].includes(o.role) && dist(o, c) < c.r + o.r * 0.5) { o.pv -= 5; o.tMal = 0.5; o.cible = null; o.repos = 4; evt(m, 'pietine', { x: o.x, y: o.y, b: o }); if (o.pv <= 0) abattre(m, o, true); }
    if (!j.tCharge && dist(j, c) < c.r + j.r * 0.35) heurter(m, 1, null, j.x > c.x ? 0.5 : -0.5, 0.4);
  }
  m.chutes = m.chutes.filter(c => !c.fini);
}
/** Bois : dans le noir, les Ombrechats te voient de loin ; dans la lumière, ils n'osent pas. */
function penombre(m) { const c = eclaire(m, m.joueur); if (c !== m.clair) { m.clair = c; evt(m, 'clarte', { c }); } }
/** Marais : dans l'eau, on avance lentement et les Bûchodiles sont chez eux. De nénuphar en nénuphar, on reste au sec. */
function baignade(m) { const e = !!m.joueur.eau; if (e !== m.trempe) { m.trempe = e; if (e) evt(m, 'plouf', { x: m.joueur.x, y: m.joueur.y }); } }
const ZONES = { prairie: cavalcade, bois: penombre, crocs: eboulis, marais: baignade };

// ───────────── Petites histoires ─────────────

function point(m, min, max, autour = m.joueur) {
  for (let i = 0; i < 60; i++) { const a = m.alea() * TAU, d = min + m.alea() * (max - min), x = autour.x + Math.cos(a) * d, y = autour.y + Math.sin(a) * d * 0.8; if (x > 6 && x < L - 6 && y > 5 && y < H - 5 && !['eau', 'rive'].includes(m.terrain.sol(x, y)) && dist({ x, y }, m.terrain.village) > m.terrain.village.r + 4 && m.terrain.solides.every(s => dist(s, { x, y }) > s.r + 1)) return { x, y }; }
  return null;
}
function situations(m, dt) {
  const s = m.situation, V = m.terrain.village, j = m.joueur, P = peuple(m);
  if (s) {
    s.t += dt;
    if (s.type === 'attaque' && (s.fauve.fini || !s.fauve.assaut || s.fauve.fuite > 0) && !s.b.fini) { if (dist(j, s.fauve) < 16 || s.fauve.fini) sauvetage(m); else finSituation(m, false); return; }
    if (s.type === 'perdu' && s.b.mode === 'suit') s.t = Math.min(s.t, s.max - 40);
    if (s.t > s.max || s.b.fini) finSituation(m, false); return;
  }
  if ((m.tSituation -= dt) > 0 || m.partenaire || P.pop < 3 || j.chasseurs || m.alarme) return;
  const pres = dist(j, V) < 28, fache = pres && m.betes.find(b => b.visite && !b.depart && !b.fini && !b.fuite && affinite(b.espece, m.R.clan) < 0 && dist(b, V) < V.r + 3), l = ['perdu', 'attaque', 'demande', ...(pres ? ['voleur', 'demande'] : []), ...(fache ? ['dispute', 'dispute', 'dispute'] : [])].filter(t => t !== m.derniere), type = l[Math.floor(m.alea() * l.length)], clan = m.betes.filter(b => habitant(m, b) && !b.nouvelle && !b.fuite && !b.champion && !b.sentinelle && !b.ko);
  const commencer = (b, max, plus = {}) => { m.situation = { type, b, t: 0, max, ...plus }; m.derniere = type; evt(m, 'situation', { type, b, ...plus }); };
  m.tSituation = 12;
  if (type === 'perdu') { const o = point(m, 18, 38); if (!o || dist(o, V) < 20) return; const b = creerBete(m, m.R.clan, o.x, o.y, { nom: PETITS[Math.floor(m.alea() * PETITS.length)], enfant: true }); b.mode = 'pleure'; b.r *= 0.6; b.pv = b.pvMax = 2; commencer(b, 130); }
  if (type === 'attaque' && clan.length) {
    const b = clan[Math.floor(m.alea() * clan.length)]; if (dist(j, b) > 24) { const o = point(m, 13, 19); if (!o) return; Object.assign(b, o); }
    const o = point(m, 7, 10, b); if (!o) return; const f = creerBete(m, m.R.rodeur, o.x, o.y); f.assaut = b; f.cible = b; b.agresseur = f; b.pv = 4; emouvoir(b, 'peur', 'exclam', 2); commencer(b, 45, { fauve: f });
  }
  if (type === 'voleur') { const a = Math.atan2(V.y - j.y, V.x - j.x), b = creerBete(m, m.R.voleur, V.x + Math.cos(a) * 3, V.y + Math.sin(a) * 3, { tresor: ['perle', m.R.fruits[0], 'coquille'][Math.floor(m.alea() * 3)] }); commencer(b, 50); for (const o of clan) if (!o.emo) emouvoir(o, 'colere', 'exclam', 2); }
  if (type === 'dispute' && clan.length) { const b = clan.sort((x, y) => dist(x, fache) - dist(y, fache))[0]; b.dispute = fache; fache.dispute = b; fache.tVisite = 99; commencer(b, 70, { autre: fache }); }
  if (type === 'demande') { const l2 = clan.filter(b => !b.veut); if (!l2.length) return; const b = l2[Math.floor(m.alea() * l2.length)], g = [...m.R.fruits, ...m.R.sol].filter(g => b.n.aime.includes(g)); b.veut = g[Math.floor(m.alea() * g.length)]; commencer(b, 170, { g: b.veut }); }
}
function sauvetage(m) {
  const s = m.situation; if (!s || s.type !== 'attaque' || s.b.fini) return; s.b.agresseur = null; if (s.fauve) s.fauve.assaut = null;
  emouvoir(s.b, 'amour', 'coeur', 3); dette(m, s.b); s.b.c = Math.max(s.b.c, 50); attendrir(m, s.b, 2); gagner(m, 20); evt(m, 'sauve', { b: s.b }); acte(m, 'sauver', s.b); finSituation(m, true);
}
function finSituation(m, ok) {
  const s = m.situation; if (!s) return; m.situation = null; m.tSituation = 32 + m.alea() * 26; s.b.agresseur = null; if (s.type === 'demande') s.b.veut = null;
  if (s.autre) { s.autre.dispute = s.b.dispute = null; if (!ok) s.autre.depart = true; }
  if (s.fauve && !ok) s.fauve.assaut = null; if (s.b.enfant && s.b.mode !== 'suit') s.b.fini = true;
  evt(m, 'finSituation', { type: s.type, ok });
}
/** Prendre parti dans une dispute : l'un s'en souviendra, l'autre aussi. */
function prendreParti(m, pro, contre) {
  finSituation(m, true); for (const [b, h, g] of [[pro, 'content', 'coeur'], [contre, 'colere', 'rogne']]) { emouvoir(b, h, g, 3); b.c = borne(b.c + (b === pro ? 22 : -22), -100, 100); }
  gagner(m, 12); evt(m, 'parti', { b: pro, contre }); if (contre.visite) contre.depart = true; else { contre.menace = m.joueur; contre.fuite = 1.5; } acte(m, 'defendre', pro); acte(m, 'rabrouer', contre);
}
/** Un geste fort envers quelqu'un qui t'en voulait. */
function attendrir(m, b, n, cle = null) { const P = peuple(m, b.espece); if (!rancune(P, b.nom)) return; const reste = adoucir(P, b.nom, n, cle, m.partie.terre.jour); if (reste !== null) evt(m, 'excuse', { b, reste, geste: true }); }
/** Au marais, un poisson peut devenir une perle : chacun veut ce que l'autre a. */
function chaineDeTrocs(m) { const l = m.betes.filter(b => b.role === 'clan'); [['poisson', 'orange'], ['orange', 'gibier'], ['gibier', 'perle']].forEach(([veut, donne], i) => { const b = l[i * 2]; if (b) Object.assign(b, { veut, donne }); }); }

// ───────────── Offrir, chanter, crier, dormir ─────────────

function offrir(m, b) {
  const j = m.joueur, { g, vole, de } = j.porte, n = b.n, T = m.partie.terre, P = T.peuples[clanDe(b.espece)], dire = res => evt(m, 'offre', { g, b, res }); j.porte = null;
  if (vole && de === clanDe(b.espece)) { emouvoir(b, 'amour', 'coeur', 3); gagner(m, 20); dire('rendu'); for (const r of [...P.rancunes]) adoucir(P, r.n); acte(m, 'rendre', b); if (m.situation?.type === 'voleur') finSituation(m, true); verifier(m); return; }
  if (b.veut === g) {
    const suite = b.donne; b.veut = b.donne = null; emouvoir(b, 'amour', 'coeur', 3); b.c = Math.max(b.c, 45); gagner(m, 18); dire('service'); attendrir(m, b, 2); acte(m, 'service', b);
    if (suite) m.objets.push({ g: suite, x: b.x + (j.x > b.x ? 1.2 : -1.2), y: b.y + 0.6, h: 0.8, t: 120, pose: 0.5 }); else if (m.situation?.b === b) finSituation(m, true); verifier(m); return;
  }
  if (b.role === 'chasseur') { if (n.aime.includes(g)) { b.cible = null; b.repos = 26; b.festin = 5; P.c = borne(P.c + 6, -100, 100); dire('festin'); if (b.assaut) { b.assaut = null; if (m.situation?.fauve === b) sauvetage(m); } } else { dire('bof'); m.objets.push({ g, x: b.x, y: b.y + 0.6, h: 0.5, t: 60, pose: 1 }); } return; }
  if (n.aime?.includes(g)) {
    const k = 1 / (1 + b.cadeaux) * (b.car === 'glouton' ? 1.4 : 1); b.cadeaux++; b.boude = 0; b.c = borne(b.c + 26 * k, -100, 100); emouvoir(b, 'content', 'coeur', 2.5); gagner(m, 7 * k); dire('aime'); if (b.role === 'clan') attendrir(m, b, 1, 'c');
    if (b.role === 'proie') { P.c = borne(P.c + 9, -100, 100); return; }
    if (b.role === 'commere') { T.amadouee = true; evt(m, 'amadouee'); return; }
    if (b.role === 'garde') { if (b.c >= 24) { b.ami = true; T.gardes.push(b.rangGarde); evt(m, 'ami', { b }); gagner(m, 16); } return; }
    if (b.role === 'chef' && g === 'perle' && m.region === 'marais') trouverCle(m, 'perle');
    acte(m, g === 'gibier' || (g === 'viande' && n.fier) ? 'partager' : 'cadeau', b);
    if (n.marchand && b.role === 'clan') { const l = ['orange', 'poire', 'noix', 'coquille', 'perle', 'fleurCadeau'].filter(o => o !== g), r = l[Math.floor(m.alea() * l.length)]; m.objets.push({ g: r, x: b.x + (j.x > b.x ? 1.3 : -1.3), y: b.y + 0.7, h: 1, t: 90, pose: 0.6 }); evt(m, 'rend', { b, g: r }); }
  } else if (n.deteste?.includes(g)) { b.c = borne(b.c - 14, -100, 100); emouvoir(b, 'degout', 'exclam', 2.5); dire('deteste'); acte(m, 'affront', b); }
  else { b.c = borne(b.c + 4, -100, 100); dire('bof'); }
  verifier(m);
}

/** Se dresser et crier : les petits s'enfuient, les fauves hésitent, les clans jugent. */
function crier(m) {
  const j = m.joueur, fort = m.partie.terre.heritage === 'chasseur', R = fort ? 11.5 : 8, pr = prestance(m, presDe(m, j, 9).length); m.tCri = fort ? 5 : 7; j.dresse = 0.8; j.tapi = false; evt(m, 'cri', { x: j.x, y: j.y, r: R });
  const F = falaise(m, 12); if (F) { const o = m.betes.filter(b => (b.cible === j || b.role === 'chasseur' || b.role === 'garde') && !b.ami && dist(b, j) < 11).sort((a, b) => dist(a, j) - dist(b, j))[0]; ebouler(m, o ?? { x: (F.x + j.x) / 2 + (F.x > j.x ? 1.5 : -1.5), y: (F.y + j.y) / 2 }, 4, o ? 1 : 0.6); }
  for (const b of m.betes) {
    if (b.allie || b.fini || ecart(b, j) > R) continue;
    if (b.role === 'proie') affoler(m, b, j);
    else if (b.role === 'voleur') attraper(m, b);
    else if (b.role === 'chasseur' || (b.role === 'garde' && b.cible)) { // un cri fait fuir les moins hardis, fait hésiter les autres et vexe les plus gros
      const r = pr / b.n.prest + (b.role === 'chasseur' ? m.partie.terre.peuples[b.espece].k * 0.006 : 0);
      if (r >= 1.42) { b.menace = j; b.fuite = 3; b.cible = null; b.repos = 8; emouvoir(b, 'peur', 'larme', 2); }
      else if (r >= 0.9) { b.repos = 2.2; b.cible = null; emouvoir(b, 'surpris', 'exclam', 1.6); }
      else { b.cible = j; b.repos = 0; b.chasse = 0; emouvoir(b, 'colere', 'rogne', 2); }
    }
    else if ((b.role === 'clan' || b.role === 'chef') && !b.enfant) { const P = peuple(m, b.espece); b.k = borne(b.k + 8, 0, 100); b.c = borne(b.c + (b.n.fier ? 6 : b.n.timide ? -10 : -4), -100, 100); if (!b.emo) emouvoir(b, b.n.fier ? 'content' : 'peur', b.n.fier ? 'griffe' : 'exclam', 1.6); P.k = borne(P.k + 1, 0, 100); if (b.n.timide && !b.ami) { b.menace = j; b.fuite = 2; } }
  }
}
function ordonner(m, b) { if (!b || b.fini || b.allie || !m.partie.bande || !arme(m)) return; if (m.ordre === b) { m.ordre = null; evt(m, 'suivre'); } else if (['proie', 'chasseur', 'garde', 'voleur'].includes(b.role) && !b.ami && dist(b, m.joueur) < 16) { m.ordre = b; evt(m, 'ordre', { b }); } }

function dormir(m, dt) {
  m.dodo = Math.max(0, m.dodo - dt); if (m.dodo) return;
  evt(m, 'matin', { nouvelles: nuit(m.partie, m.alea) }); m.fini = true;
}
/** Une nuit passe pour tout le monde. */
function nuit(p, alea) {
  const T = p.terre, l = nouveauJour(T, alea); T.invites = []; T.pv = null;
  for (const q of [...T.equipe]) { q.loy = borne(q.loy + (60 - q.loy) * 0.12, 0, 100); if (q.loy < 28) { T.equipe = T.equipe.filter(o => o !== q); l.unshift({ poids: 70, txt: `${q.nom} n’a plus confiance en toi et a quitté la bande pendant la nuit.`, ton: 'mauvais' }); } }
  p.bande = T.equipe.length; if (T.don) { p.adn += T.don; l.push({ poids: 10, txt: `Tu as reçu ${T.don} gouttes d’ADN.`, ton: 'bon' }); T.don = 0; }
  return l;
}
/** On passe d'une région à l'autre à pied, par le chemin : ni nuit, ni téléportation. Il faut ensuite recréer le monde. */
export function traverser(p, vers) {
  const T = p.terre, de = T.region, A = creerTerrain(vers, T.graine), q = A.passages.find(o => o.vers === de) ?? { ax: A.arrivee.x, ay: A.arrivee.y };
  if (T.taniere) T.tanieres[de] = T.taniere; Object.assign(T, { region: vers, x: q.ax, y: q.ay, taniere: T.tanieres[vers] ?? { ...A.taniere } }); if (!T.vues.includes(vers)) T.vues.push(vers);
}
/** La Commère rassemble tout le monde pour le lendemain. Renvoie les nouvelles du matin ; il faut ensuite recréer le monde. */
export function rassemblement(p, alea = Math.random) { p.terre.rassemblement = true; traverser(p, 'prairie'); return nuit(p, alea); }
/** Le premier pas vers la région la plus proche qu'il reste à régler. */
function enRoute(m) {
  const T = m.partie.terre, vus = new Set([m.region]); let l = m.terrain.passages.map(q => [q, q.vers]);
  while (l.length) { const f = l.find(([, r]) => !reglee(T, r)); if (f) return { porte: f[0], r: f[1] }; l = l.flatMap(([q, r]) => { if (vus.has(r)) return []; vus.add(r); return PASSAGES[r].map(v => [q, v]); }); }
  return null;
}
export const toutRegle = T => ORDRE.every(r => reglee(T, r));

// ───────────── Boutons selon l'endroit ─────────────

/** Vers quoi avancer maintenant : une phrase, et l'endroit où regarder. */
export function objectif(m) {
  const { partie: p, terrain: ter, R } = m, T = p.terre, V = ter.village, s = m.situation, P = peuple(m), nom = NATURE[R.clan];
  if (m.final) { const c = m.betes.find(b => b.role === 'chef' && !b.regle); return { txt: c ? (c.rebelle ? `${c.n.nom} te défie : réponds !` : `Va saluer ${c.n.nom}`) : 'Le Grand Rassemblement', cible: c, g: 'couronne2' }; }
  if (m.partenaire) return { txt: 'Rejoins ton partenaire', cible: m.partenaire, g: 'coeur', urgent: true };
  if (m.joueur.porte?.vole) return { txt: 'Rends le trésor au village', cible: V, g: m.joueur.porte.g, urgent: true };
  if (s) {
    const n = s.b.nom ?? s.b.n.nom, reste = 1 - s.t / s.max;
    if (s.type === 'perdu') return s.b.mode === 'suit' ? { txt: `Ramène ${n} au village`, cible: V, g: 'main', urgent: true, reste } : { txt: `${n} s’est perdu`, cible: s.b, g: 'larme', urgent: true, reste };
    if (s.type === 'attaque') return { txt: `${n} se fait attaquer !`, cible: s.fauve, g: 'exclam', urgent: true, reste };
    if (s.type === 'voleur') return { txt: `Rattrape ${s.b.n.f ? 'la' : 'le'} ${n} !`, cible: m.objets.find(o => o.vole) ?? s.b, g: s.b.tresor ?? 'sac', urgent: true, reste };
    if (s.type === 'dispute') return { txt: `${n} et ${s.autre.nom} se disputent`, cible: s.b, g: 'exclam', urgent: true, reste };
    if (s.type === 'demande' && !P.issue) return { txt: `${n} voudrait ${CHOSES[s.g].nom}`, cible: m.joueur.porte?.g === s.g ? s.b : null, g: s.g, urgent: true, reste };
  }
  if (T.rassemblement) return { txt: 'Retourne dans la Grande Prairie', cible: m.commere, g: 'couronne2' };
  if (P.issue) { const v = enRoute(m); return v ? { txt: `En route vers ${REGIONS[v.r].article}`, cible: v.porte, g: 'fleche' } : { txt: 'Les quatre peuples t’attendent : va voir la Commère', cible: m.commere, g: 'couronne2' }; }
  const pret = chefPretPour(m); if (pret) return { txt: pret === 'ami' ? `${m.chef.n.nom} veut te voir` : `Défie ${m.chef.n.nom} !`, cible: m.chef, g: 'couronne2' };
  const E = etapes(m), part = l => l.reduce((a, e) => a + Math.min(1, e.n / e.max), 0) / l.length, dur = part(E.duel) > part(E.ami) + 0.05, e = (dur ? E.duel : E.ami).find(e => !e.ok) ?? E.ami[0];
  const cible = e.txt === R.cle ? (m.region === 'crocs' ? m.betes.find(b => b.champion) ?? ter.arene : m.region === 'marais' && m.joueur.porte?.g === 'perle' ? m.chef : m.region === 'marais' ? m.objets.find(o => o.g === 'perle' && !o.h) ?? m.betes.find(b => b.donne === 'perle') ?? null : V) : V;
  return { txt: e.jauge ? `${e.txt} : ${e.n}/${e.max}` : e.max > 1 ? `${e.txt} (${e.n}/${e.max})` : e.txt, cible, g: dur ? 'griffe' : 'coeur', dur };
}

/** Ce que le joueur peut faire là où il est. */
export function actions(m) {
  const { joueur: j, partie: p, terrain: ter } = m, T = p.terre, l = [];
  if (m.mort || m.duel || m.choix || m.prise || m.danse || m.dodo) return l;
  const s = m.situation; if (s?.autre && Math.min(dist(j, s.b), dist(j, s.autre)) < 4.5) return [{ id: 'camp', txt: `Avec ${s.b.nom}`, b: s.b, g: 'coeur' }, { id: 'camp2', txt: `Avec ${s.autre.nom}`, b: s.autre, g: 'coeur' }];
  const chef = m.chef && ecart(m.chef, j) < 3 ? chefPretPour(m) : null, P = peuple(m);
  const pres = m.betes.filter(b => !b.allie && !b.fini && !b.fuite && !b.enfant && b.role !== 'voleur' && !b.suit && !b.boude && !b.ko && !b.ligue && ecart(b, j) < 2.7).sort((a, c) => (c === m.vise) - (a === m.vise) || (c === m.chef && !!chef) - (a === m.chef && !!chef) || ecart(a, j) - ecart(c, j)), b = m.final ? pres.find(b => b.role === 'chef' && !b.regle) : pres[0];
  const donner = j.porte && m.betes.filter(b => !b.allie && !b.fini && !b.enfant && b.role !== 'voleur' && (!b.fuite || b.role === 'chasseur') && ecart(b, j) < (b.role === 'chasseur' ? 6 : 3)).sort((a, c) => (c === m.vise) - (a === m.vise) || (c.veut === j.porte.g) - (a.veut === j.porte.g) || (j.porte.g === 'perle' ? (c === m.chef) - (a === m.chef) : 0) || (j.porte.vole ? (c.role === 'clan') - (a.role === 'clan') : 0) || ecart(a, j) - ecart(c, j))[0];
  if (donner) l.push({ id: 'offrir', txt: j.porte.vole && j.porte.de === clanDe(donner.espece) ? 'Rendre' : donner.role === 'chasseur' ? 'Lancer' : 'Offrir', b: donner, g: j.porte.g });
  if (b) {
    if (m.final) l.push({ id: 'aborder', txt: b.rebelle ? 'Répondre' : 'Saluer', b, g: b.rebelle ? 'griffe' : 'coeur' });
    else if (b === m.chef) { if (chef) l.push({ id: chef === 'ami' ? 'alliance' : 'defier', txt: chef === 'ami' ? 'Alliance' : 'Défier', b, g: 'couronne2' }); else if (P.faute === 1) l.push({ id: 'incliner', txt: 'Pardon', b, g: 'larme' }); else l.push({ id: 'aborder', txt: 'Aborder', b, g: 'bulle' }); }
    else if (b.role === 'commere') l.push({ id: 'commere', txt: 'Papoter', b, g: 'bulle' });
    else if (!(b.role === 'garde' && b.ami)) { const r = b.role === 'clan' && rancune(peuple(m, b.espece), b.nom); l.push({ id: 'aborder', txt: b.role === 'chasseur' ? 'Défier' : r ? 'S’excuser' : 'Aborder', b, g: b.role === 'chasseur' ? 'griffe' : r ? 'brise' : 'bulle' }); }
    if (p.social === 'bande' && b.ami && b.role === 'clan' && !b.invite && m.betes.filter(o => o.invite).length < 2) l.push({ id: 'inviter', txt: 'Viens !', b, g: 'main' });
  }
  const o = j.porte && m.objets.find(o => !o.h && dist(o, j) < j.r + 1); if (o && !comestible(m, o.g)) l.push({ id: 'prendre', txt: 'Échanger', o, g: o.g });
  const seul = !m.betes.some(o => o.cible === j);
  if (dist(T.taniere, j) < 2.8 && seul) l.push({ id: 'dormir', txt: 'Dormir', g: 'zzz' });
  else if (p.social === 'solo' && abri(m, j) && dist(T.taniere, j) > 14 && seul && !m.betes.some(o => o.role === 'chasseur' && dist(o, j) < 12)) l.push({ id: 'nicher', txt: 'S’installer', g: 'taniere' });
  if (!l.length && j.porte && !j.porte.vole && comestible(m, j.porte.g)) l.push({ id: 'manger', txt: 'Manger', g: j.porte.g });
  return l.slice(0, 3);
}
function agir(m, id) {
  const { joueur: j, partie: p } = m, a = actions(m).find(a => a.id === id); if (!a) return;
  if (id === 'camp') prendreParti(m, m.situation.b, m.situation.autre); if (id === 'camp2') prendreParti(m, m.situation.autre, m.situation.b);
  if (id === 'aborder' && a.b.role === 'clan' && rancune(peuple(m, a.b.espece), a.b.nom)?.p === p.terre.jour) { a.b.boude = 15; emouvoir(a.b, 'colere', 'brise', 2.5); evt(m, 'refuse', { b: a.b }); return; } // une seule chance de s'excuser par jour
  if (id === 'aborder') { const f = m.final; lancer(m, a.b, f ? { epreuve: a.b.rebelle ? 'duel' : 'ami', soutien: a.b.rebelle ? f.allies : 0 } : {}); if (f && !a.b.rebelle) m.duel.coeur = 58; }
  if (id === 'alliance') lancer(m, a.b, { epreuve: 'ami' });
  if (id === 'defier') lancer(m, a.b, { epreuve: 'duel' });
  if (id === 'incliner') { const P = peuple(m); P.faute = 0; j.incline = 1.6; acte(m, 'pardon', a.b, { force: true }); emouvoir(a.b, 'content', 'main', 3); evt(m, 'pardonne', { b: a.b }); verifier(m); }
  if (id === 'offrir') offrir(m, a.b);
  if (id === 'prendre') { a.o.pose = 0; prendre(m, a.o); }
  if (id === 'manger') { const g = j.porte.g; j.porte = null; croquer(m, j, g, comestible(m, g)); }
  if (id === 'inviter') { accompagner(a.b); p.terre.invites.push({ e: a.b.espece, n: a.b.nom }); emouvoir(a.b, 'content', 'coeur', 2); evt(m, 'invite', { b: a.b }); }
  if (id === 'commere') evt(m, 'commere', { b: a.b });
  if (id === 'dormir') { m.dodo = 2.4; j.vx = j.vy = 0; evt(m, 'dodo'); }
  if (id === 'nicher') { p.terre.taniere = { x: j.x, y: j.y }; evt(m, 'nid', { x: j.x, y: j.y }); }
}

// ───────────── Coquilles, partenaire, vie et mort ─────────────

function pieceInconnue(m) {
  const reste = Object.keys(PIECES2).filter(id => !m.partie.debloque.includes(id) && !estBouche(id));
  if (!arme(m) && reste.includes('cornes')) return 'cornes';
  const facile = ['cornes', 'longuespattes', 'oreilles', 'bras', 'plumes', 'queue', 'grandsyeux'].filter(id => reste.includes(id)), l = facile.length > 1 ? facile : reste;
  return l[Math.floor(m.alea() * l.length)];
}
function marchandise(m) { const id = pieceInconnue(m), p = m.partie; return id && m.alea() < 0.75 ? { id, g: 'coquille', prix: Math.round(PIECES2[id].cout * 1.1 * MODES[p.social].prix) } : { g: 'perle', prix: 14 }; }
function conclure(m, s) {
  const { partie: p, joueur: j } = m, o = s.objet; p.adn -= s.prix;
  if (o.id) { if (!p.debloque.includes(o.id)) p.debloque.push(o.id); evt(m, 'trouve', { x: j.x, y: j.y, id: o.id }); } else { if (j.porte) lacher(m); j.porte = { g: o.g }; }
}
function trouvailles(m, dt) {
  const { partie: p, joueur: j } = m;
  j.chasseurs = m.betes.filter(b => b.cible === j || (b.mode === 'chasse' && b.role === 'clan')).length;
  if (!m.capsule) {
    if ((m.tCapsule -= dt) <= 0) {
      m.tCapsule = 55; const id = pieceInconnue(m), h = m.terrain.hautes.filter(h => dist(h, j) > 12 && dist(h, j) < 45), o = h[Math.floor(m.alea() * h.length)];
      if (id && o) { m.capsule = { x: o.x, y: o.y, id }; evt(m, 'coquille'); }
    }
  } else if (dist(m.capsule, j) < j.r + 0.9) { p.debloque.push(m.capsule.id); evt(m, 'trouve', { ...m.capsule }); m.capsule = null; m.tCapsule = 55; }
  if (p.perdue?.r === m.region && dist(p.perdue, j) < j.r + 0.9) {
    const { piece } = p.perdue, remise = p.corps.pieces.length < capacite(p);
    if (remise) { p.corps.pieces.push(piece); majCorps(m); } else p.adn += PIECES2[piece.id].cout * MODES[p.social].prix;
    evt(m, 'recupere', { x: j.x, y: j.y, id: piece.id, remise }); p.perdue = null;
  }
  const q = m.partenaire;
  if (q && dist(q, j) < q.r + j.r + 0.7) {
    m.danse = 2.6; m.centre = { x: (q.x + j.x) / 2, y: (q.y + j.y) / 2 }; j.pv = j.pvMax; j.protege = 3; j.vx = j.vy = 0;
    for (const b of m.betes) if (!b.allie && b.cible) { b.cible = null; b.mode = 'balade'; b.repos = 6; }
    evt(m, 'danse', { x: q.x, y: q.y });
  }
}
export const peutChanter = m => !m.mort && !m.partenaire && !m.danse && !m.tChant && !m.duel && !m.choix && !m.prise && !m.dodo && !m.final && m.partie.adn >= PRIX_CHANT(m.partie);
function chanter(m) {
  const { joueur: j, partie: p, terrain: ter } = m, solo = p.social === 'solo', [min, max] = solo ? [34, 50] : [16, 23], o = point(m, min, max) ?? { ...ter.carrefour };
  m.tChant = 6;
  m.partenaire = { role: 'partenaire', allie: true, espece: 'joueur', n: { nom: p.nom, vit: 5.6, role: 'partenaire' }, ...o, vx: 0, vy: 0, r: j.r * 0.95, sens: 1, pv: 9, pvMax: 9, tMal: 0, bouche: 0, emo: null, partenaire: true };
  m.betes.push(m.partenaire);
  // Les rôdeurs entendent aussi ; seule, la route est surveillée
  if (solo && p.terre.peuples[m.R.rodeur].pop > 1) for (const f of [0.45, 0.8].slice(0, p.terre.niveau > 1 ? 2 : 1)) creerBete(m, m.R.rodeur, borne(j.x + (o.x - j.x) * f + (m.alea() - 0.5) * 8, 4, L - 4), borne(j.y + (o.y - j.y) * f + (m.alea() - 0.5) * 8, 4, H - 4));
  evt(m, 'chant', { x: j.x, y: j.y });
}
function danser(m, dt) {
  const { joueur: j, partenaire: q, centre: c } = m; m.danse = Math.max(0, m.danse - dt);
  for (const [b, s] of [[j, -1], [q, 1]]) { b.x += (c.x + s * 1.5 - b.x) * Math.min(1, 8 * dt); b.y += (c.y - b.y) * Math.min(1, 8 * dt); b.sens = -s; b.geste = 'danse'; b.vx = b.vy = 0; }
  if (m.danse) return;
  j.geste = null; m.betes = m.betes.filter(b => b !== q); m.partenaire = null; evt(m, 'ponte');
}
/** À la fermeture de l'éditeur : nouvelle génération. En bande, un petit naît. À l'arrivée sur terre, c'est encore la même bête : elle a juste mué. */
export function naitre(m) {
  const p = m.partie, mue = !p.terre.atelier; p.terre.atelier = true; if (!mue) p.generation++;
  if (!mue && p.social === 'bande' && p.bande + p.terre.petits < tailleBande(p)) { p.terre.petits++; evt(m, 'petit'); }
  majCorps(m); rassembler(m); m.joueur.protege = 3; m.joueur.pv = m.joueur.pvMax;
}
function relever(m) {
  const { joueur: j, partie: p } = m, b = membres(m).filter(b => !b.invite).sort((a, b) => dist(a, j) - dist(b, j))[0]; if (!b) return false;
  p.terre.equipe = p.terre.equipe.filter(q => q.nom !== b.nom); p.bande = p.terre.equipe.length; loyaute(m, -6); evt(m, 'releve', { x: j.x, y: j.y, nom: b.nom, reste: p.bande });
  Object.assign(j, { x: b.x, y: b.y, vx: 0, vy: 0, pv: j.pvMax, protege: 3.5, tMal: 0 }); m.betes = m.betes.filter(o => o !== b); return true;
}
function mourir(m) {
  const { partie: p, joueur: j } = m, adn = p.adn; m.mort = true; p.morts++; p.adn = 0; lacher(m);
  const oubliee = p.perdue?.piece.id ?? null, i = p.corps.pieces.findLastIndex(q => !estBouche(q.id) && !estPatte(q.id)); p.perdue = null; // jamais la bouche ni les pattes
  if (i >= 0) p.perdue = { piece: p.corps.pieces.splice(i, 1)[0], x: j.x, y: j.y, r: m.region };
  m.betes = m.betes.filter(b => b.role !== 'partenaire'); m.partenaire = null; m.ordre = null;
  for (const b of m.betes) if (b.cible === j) { b.cible = null; b.mode = 'balade'; }
  evt(m, 'mort', { x: j.x, y: j.y, par: m.coupable, adn, laissee: p.perdue?.piece.id ?? null, oubliee });
}
/** On repart de la tanière. */
export function renaitre(m) {
  const { joueur: j, partie: p } = m, T = p.terre; m.mort = false;
  T.equipe = p.social === 'bande' ? T.equipe.slice(0, 1) : []; if (p.social === 'bande' && !T.equipe.length) recruter(p); T.petits = 0; p.bande = T.equipe.length;
  Object.assign(j, { ...T.taniere, vx: 0, vy: 0, tMal: 0, tCharge: 0, faim: 0, protege: 4, geste: null, porte: null });
  m.betes = m.betes.filter(b => (!b.allie || b.invite) && (b.role !== 'chasseur' || dist(b, j) > 14)); majCorps(m); j.pv = j.pvMax; rassembler(m);
}

// ───────────── Le Grand Rassemblement ─────────────

/** Les chefs des quatre régions se retrouvent. Chacun vient avec ses souvenirs. */
function assembler(m) {
  const T = m.partie.terre, V = m.terrain.village, j = m.joueur, l = ORDRE.filter(r => reglee(T, r) !== 'disparu'); m.troupeaux = [];
  l.forEach((r, i) => { const a = Math.PI * (1.12 + 0.76 * (l.length > 1 ? i / (l.length - 1) : 0.5)), b = creerBete(m, REGIONS[r].chef, V.x + Math.cos(a) * 6, V.y + Math.sin(a) * 4 + 1.5), P = T.peuples[REGIONS[r].clan]; b.poste = { x: b.x, y: b.y }; b.regionChef = r; b.rebelle = P.issue !== 'allie'; b.sens = b.x < V.x ? 1 : -1; b.ami = !b.rebelle; });
  m.commere = creerBete(m, 'commere', V.x - 7.5, V.y + 2.5); m.commere.poste = { x: m.commere.x, y: m.commere.y };
  for (const [i, nom] of (T.peuples.toupi.noms ?? []).slice(0, 5).entries()) { const b = creerBete(m, 'toupi', V.x + 5 + i * 1.4, V.y + 3 + (i % 2), { nom }); b.poste = { x: b.x, y: b.y }; b.ami = T.peuples.toupi.issue === 'allie'; }
  m.final = { allies: l.filter(r => T.peuples[REGIONS[r].clan].issue === 'allie').length, reste: l.length }; Object.assign(j, { x: V.x, y: V.y + 5, protege: 999 }); m.chef = null;
}
function trancherFinal(m, b, issue) {
  const T = m.partie.terre, P = peuple(m, b.espece);
  if (issue === 'ennui' || issue === 'lasse') { b.boude = 5; m.joueur.pv = m.joueur.pvMax; emouvoir(b, 'degout', 'points', 4); evt(m, 'boude', { b }); return; } // rien n'est tranché : on reviendra le voir
  b.regle = true; b.cible = null; b.pv = b.pvMax; b.mode = 'balade';
  if (issue === 'ami' || issue === 'paix') { if (b.rebelle) evt(m, 'reconcilie', { b }); P.issue = 'allie'; P.c = Math.max(P.c, 60); emouvoir(b, 'amour', 'coeur', 6); b.ami = true; }
  else if (issue === 'perdu' || issue === 'fuir') { P.issue = b.rebelle ? 'libre' : P.issue; m.joueur.pv = m.joueur.pvMax; emouvoir(b, 'fier', 'rogne', 5); evt(m, 'libre', { b }); }
  else { P.issue = 'domine'; if (issue === 'humilie') P.c = Math.max(-100, P.c - 30); emouvoir(b, 'peur', 'points', 6); evt(m, 'soumis', { b }); }
  m.joueur.pv = m.joueur.pvMax; gagner(m, 30); m.final.allies = m.betes.filter(o => o.role === 'chef' && o.ami).length;
  if (--m.final.reste <= 0) { T.final = epilogue(T); T.rassemblement = false; evt(m, 'epilogue', { type: T.final }); }
}
export function epilogue(T) {
  const n = i => ORDRE.filter(r => T.peuples[REGIONS[r].clan].issue === i).length;
  return n('disparu') >= 2 ? 'silence' : n('allie') >= 3 ? 'paix' : n('domine') >= 3 ? 'empire' : 'mosaique';
}
