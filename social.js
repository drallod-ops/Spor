// Rapports sociaux : ce que chacun pense de toi, ce qu'il a vu, ce qu'il raconte. Sans affichage.
import { NATURE, REGIONS, ORDRE, affinite, clanDe, un } from './regions.js';

const borne = (v, a, b) => Math.max(a, Math.min(b, v));

/**
 * c = confiance, k = crainte, ressenties par les siens. Les autres peuples réagissent selon leur lien avec la victime :
 * les amis de tes victimes t'en veulent, leurs ennemis applaudissent. txt = souvenir, ragot = version exagérée d'un bavard.
 */
export const ACTES = {
  danse: { c: 7, k: 0, txt: n => `tu as dansé avec ${n}`, ragot: n => `${n} et toi, vous avez dansé jusqu’à l’aube` },
  amitie: { c: 11, k: 0, txt: n => `tu es devenu l’ami de ${n}`, ragot: n => `${n} et toi, c’est à la vie, à la mort` },
  cadeau: { c: 7, k: 0, txt: n => `tu as fait un cadeau à ${n}`, ragot: n => `tu as couvert ${n} de cadeaux` },
  affront: { c: -6, k: 0, txt: n => `tu as dégoûté ${n} avec ton cadeau`, ragot: n => `tu as voulu empoisonner ${n}` },
  sauver: { c: 21, k: 5, txt: n => `tu as sauvé ${n}`, ragot: n => `tu as sauvé ${n} de dix rôdeurs, d’une seule patte` },
  petit: { c: 25, k: 0, txt: n => `tu as ramené ${n} à la maison`, ragot: n => `tu as porté ${n} sur ton dos à travers tout le pays` },
  rendre: { c: 16, k: 2, txt: n => `tu as rendu le trésor volé à ${n}`, ragot: n => `tu as repris le trésor de ${n} à toute une bande` },
  service: { c: 15, k: 0, txt: n => `tu as rendu service à ${n}`, ragot: n => `sans toi, ${n} serait mort de faim` },
  epargner: { c: 9, k: 9, txt: n => `tu as épargné ${n}`, ragot: n => `tu tenais ${n} entre tes dents et tu l’as laissé partir` },
  partager: { c: 16, k: 3, txt: n => `tu as partagé ta chasse avec ${n}`, ragot: n => `tu as offert un festin à ${n}` },
  impressionner: { c: -2, k: 15, txt: n => `tu as fait plier ${n}`, ragot: n => `${n} en a perdu ses poils` },
  frapper: { c: -10, k: 5, txt: n => `tu as frappé ${n}`, ragot: n => `tu as tapé sur ${n} sans raison` },
  tabasser: { c: -22, k: 14, txt: n => `tu as tabassé ${n}`, ragot: n => `tu as réduit ${n} en purée` },
  assaut: { c: -27, k: 20, txt: n => `tu as attaqué ${n} en plein village`, ragot: n => `tu as piétiné le village pour attraper ${n}` },
  vaincre: { c: -12, k: 17, txt: n => `tu as battu ${n}`, ragot: n => `tu as plié ${n} en quatre` },
  humilier: { c: -26, k: 18, txt: n => `tu as humilié ${n}`, ragot: n => `tu as fait la danse du ventre sur ${n}` },
  croquer: { c: -34, k: 24, txt: n => `tu as croqué ${n}`, ragot: n => `tu as avalé ${n} tout rond, sans mâcher` },
  voler: { c: -15, k: 2, txt: n => `tu as volé ${n}`, ragot: n => `tu as tout pris à ${n}, même les cailloux` },
  trahir: { c: -45, k: 8, txt: n => `tu as trahi ${n}`, ragot: n => `tu as planté ${n} dans le dos` },
  fuir: { c: 0, k: -9, txt: n => `tu as détalé devant ${n}`, ragot: n => `tu courais si vite devant ${n} que tu as perdu ton ombre` },
  perdre: { c: 2, k: -12, txt: n => `${n} t’a mis une raclée`, ragot: n => `${n} t’a battu les yeux fermés` },
  defendre: { c: 15, k: 3, txt: n => `tu as pris le parti de ${n}`, ragot: n => `tu as fait un rempart de ton corps à ${n}` },
  rabrouer: { c: -11, k: 5, txt: n => `tu as rabroué ${n}`, ragot: n => `tu as chassé ${n} à coups de pied` },
  passif: { c: -7, k: -2, txt: n => `tu as regardé ${n} souffrir sans bouger`, ragot: n => `tu mangeais pendant que ${n} appelait à l’aide` },
  abandon: { c: -12, k: 0, txt: n => `tu as abandonné ${n}`, ragot: n => `tu as semé ${n} exprès` },
  pardon: { c: 20, k: 0, txt: n => `tu as demandé pardon à ${n}`, ragot: n => `tu as pleuré une rivière devant ${n}` },
  alliance: { c: 20, k: 0, txt: n => `tu es l’allié des ${n}`, ragot: n => `les ${n} te suivraient au bout du monde` },
  domination: { c: -12, k: 26, txt: n => `tu commandes les ${n}`, ragot: n => `les ${n} n’osent plus éternuer` },
  disparition: { c: -30, k: 24, txt: n => `il n’y a plus de ${n}, à cause de toi`, ragot: n => `tu as mangé le dernier des ${n} au petit déjeuner` },
};
// Coutumes : le même geste entre soi n'a pas le même sens partout
const JUGE = {
  toupi: { danse: { c: 9, k: 0 }, petit: { c: 27, k: 0 } },
  lumignon: { impressionner: { c: -8, k: 18 }, frapper: { c: -16, k: 9 }, tabasser: { c: -30, k: 18 }, amitie: { c: 13, k: 0 } },
  grognac: { frapper: { c: 1, k: 6 }, tabasser: { c: -6, k: 15 }, assaut: { c: -10, k: 20 }, vaincre: { c: 6, k: 17 }, impressionner: { c: 6, k: 14 }, fuir: { c: -8, k: -12 }, perdre: { c: 7, k: -4 }, partager: { c: 25, k: 4 }, epargner: { c: 13, k: 9 } },
  troquin: { voler: { c: -26, k: 2 }, cadeau: { c: 9, k: 0 }, service: { c: 19, k: 0 }, rendre: { c: 24, k: 2 } },
};
export const CARACTERES = {
  bavard: { nom: 'bavard' }, timide: { nom: 'timide' }, fier: { nom: 'fier' }, farceur: { nom: 'farceur' }, brave: { nom: 'brave' }, glouton: { nom: 'glouton' },
};

/** Ce qu'un peuple ressent en apprenant un acte q = { a: acte, e: espèce concernée, n: nom }. */
export function effet(peuple, q) {
  const A = ACTES[q.a], r = affinite(peuple, q.e), propre = r === 1 && JUGE[clanDe(peuple)]?.[q.a];
  if (propre) return { ...propre };
  return { c: A.c * (r < 0 ? r * 0.7 : r), k: A.k * (A.k < 0 ? Math.abs(r) : 0.4 + 0.6 * Math.abs(r)) };
}
export const phrase = (q, ragot = false) => ACTES[q.a][ragot ? 'ragot' : 'txt'](q.n ?? un(q.e));

export const POP = { clan: 9, proie: 14, chasseur: 5 };
export function nouveauxPeuples() {
  const P = {};
  for (const [e, n] of Object.entries(NATURE)) if (POP[n.role]) P[e] = { c: n.role === 'clan' ? 4 : 0, k: 0, pop: POP[n.role], s: [], issue: null, faute: 0, amis: [], plies: [], cle: false, rang: 0, rancunes: [], garde: 0 };
  return P;
}

/** Le peuple apprend la nouvelle ; répéter le même geste dans la journée impressionne de moins en moins. */
export function apprendre(T, peuple, q, mult = 1) {
  const P = T.peuples[peuple], e = effet(peuple, q); if (!P || P.pop <= 0) return { c: 0, k: 0 };
  const meme = P.s.find(o => o.a === q.a && o.j === T.jour), lasse = 1 / (1 + (meme?.n === q.n ? 0.4 : 0.15) * (meme?.x ?? 0));
  let c = e.c * mult * (e.c > 0 ? lasse : 1), k = e.k * mult * (e.k > 0 ? lasse : 1);
  // Après une trahison : trois beaux gestes, puis s'incliner devant le chef
  if (P.faute > 1 && c > 0) { c *= 0.35; if (['cadeau', 'sauver', 'petit', 'rendre', 'service', 'partager'].includes(q.a) && affinite(peuple, q.e) === 1) P.faute--; }
  c = borne(P.c + c, -100, P.faute ? -5 : 100) - P.c; k = borne(P.k + k, 0, 100) - P.k;
  P.c += c; P.k += k;
  if (Math.abs(e.c) + Math.abs(e.k) >= 4) {
    if (meme) { meme.x++; meme.n = q.n ?? meme.n; } else P.s.push({ a: q.a, e: q.e, n: q.n ?? null, j: T.jour, x: 1 });
    // On oublie d'abord les petites choses anciennes, jamais les grandes
    while (P.s.length > 8) { let i = 0; const poids = o => Math.abs(ACTES[o.a].c) + Math.abs(ACTES[o.a].k) - (T.jour - o.j) * 3; P.s.forEach((o, j) => { if (poids(o) < poids(P.s[i])) i = j; }); P.s.splice(i, 1); }
  }
  return { c, k };
}

// ───────────── Rancune : le pardon se mérite ─────────────

export const RANCUNES = ['', 'vexé', 'fâché', 'plein de rancune', 'humilié']; // 1 passe en une nuit ; au-delà, il faut des gestes
export const rancune = (P, nom) => P?.rancunes?.find(r => r.n === nom) ?? null;
/** Quelqu'un que tu as frappé sans raison t'en veut, plus ou moins fort. */
export function envouloir(P, nom, g) {
  if (!nom || !P?.rancunes) return; const r = rancune(P, nom);
  if (r) r.g = Math.max(r.g, g); else if (P.rancunes.length < 12) P.rancunes.push({ n: nom, g, p: 0, c: 0 });
  P.amis = P.amis.filter(n => n !== nom);
}
/** Un beau geste envers lui efface un cran. p = excuses, c = cadeau : une fois par jour chacun. Renvoie ce qu'il reste, ou null si le geste ne compte pas. */
export function adoucir(P, nom, n = 1, cle = null, jour = 0) {
  const r = rancune(P, nom); if (!r) return 0;
  if (cle) { if (r[cle] === jour) return null; r[cle] = jour; }
  if ((r.g -= n) <= 0) { P.rancunes = P.rancunes.filter(o => o !== r); return 0; }
  return r.g;
}
/** Les peuples amis entre eux que tu as tous poussés à bout se liguent contre toi. */
export function ligue(T) {
  const l = ORDRE.map(r => REGIONS[r].clan).filter(e => { const P = T.peuples[e]; return P.pop > 2 && !P.issue && P.c <= -30; });
  return l.filter(a => l.some(b => b !== a && affinite(a, b) > 0));
}

/** Comment un peuple se comporte avec toi. */
export function attitude(P) {
  if (P.issue === 'allie') return 'allie';
  if (P.issue === 'domine') return 'soumis';
  if (P.k >= 55 && P.c < 25) return 'terrifie';
  return P.c <= -40 ? 'hostile' : P.c < -12 ? 'mefiant' : P.c >= 50 ? 'ami' : P.c >= 18 ? 'cordial' : 'neutre';
}
export const HUMEUR_CLAN = { allie: 'Alliés fidèles', soumis: 'Soumis', terrifie: 'Terrifiés', hostile: 'Furieux', mefiant: 'Méfiants', neutre: 'Curieux', cordial: 'Bienveillants', ami: 'Conquis', disparu: 'Disparus' };
export const SEUIL_AMI = 62, SEUIL_CRAINTE = 62, COMBIEN = 3; // au-delà, le chef te reçoit, en ami ou en rival

/** Une affaire qui fait du bruit : la Commère la portera aux autres régions. */
export function retentir(T, q) {
  if (Math.abs(ACTES[q.a].c) + Math.abs(ACTES[q.a].k) < 18) return;
  T.echos.push({ a: q.a, e: q.e, n: q.n ?? null, su: [] }); if (T.echos.length > 6) T.echos.shift();
}
/** Les nouvelles passent d'une région à l'autre ; la Commère amadouée arrange l'histoire à ton avantage. */
export function colporter(T, vers = ORDRE) {
  const l = [];
  for (const q of T.echos) for (const r of vers) {
    const clan = REGIONS[r].clan; if (q.su.includes(clan)) continue; q.su.push(clan);
    if (clanDe(q.e) === clan || NATURE[q.e].region === r) continue; // ceux-là étaient aux premières loges
    const e = effet(clan, q), bon = e.c >= 0, d = apprendre(T, clan, q, 0.4 * (T.amadouee ? (bon ? 1.5 : 0.4) : 1));
    if (Math.abs(d.c) >= 2 || Math.abs(d.k) >= 4) l.push({ clan, q, ...d });
  }
  return l;
}

/** Une nuit passe : on oublie un peu, on naît, on se révolte. Renvoie les nouvelles du matin, les plus importantes d'abord. */
export function nouveauJour(T, alea = Math.random) {
  T.jour++;
  const l = [], dire = (poids, txt, ton = 'neutre') => l.push({ poids, txt, ton });
  for (const d of colporter(T)) dire(Math.abs(d.c) + Math.abs(d.k), `La Commère a raconté aux ${NATURE[d.clan].pl} que ${phrase(d.q)}.`, d.c > 1 ? 'bon' : d.c < -1 ? 'mauvais' : 'neutre');
  for (const [e, P] of Object.entries(T.peuples)) {
    const N = NATURE[e]; if (P.pop <= 0) continue;
    if (P.pop > 1 && P.pop < POP[N.role]) P.pop = Math.min(POP[N.role], P.pop + (N.role === 'proie' ? 2 : 1));
    P.c += ((P.issue === 'allie' ? 65 : 0) - P.c) * 0.05; P.k = Math.max(0, P.k - (P.k > 60 ? 7 : 5));
    if (N.role !== 'clan') continue;
    P.rancunes = P.rancunes.filter(r => r.g > 1); P.garde = Math.max(0, P.garde - 1);
    if (P.issue === 'domine' && P.k < 34) { P.issue = null; P.plies = []; P.c = Math.min(P.c, -30); dire(90, `Les ${N.pl} n’ont plus peur de toi. Ils se révoltent !`, 'mauvais'); }
    else if (P.issue === 'allie' && P.c < 12) { P.issue = null; dire(85, `Les ${N.pl} rompent l’alliance. Trop, c’est trop.`, 'mauvais'); }
    else if (P.issue) { T.don = (T.don ?? 0) + (P.issue === 'allie' ? 10 : 16); dire(20, P.issue === 'allie' ? `Les ${N.pl} t’ont laissé un petit déjeuner.` : `Les ${N.pl} ont déposé leur tribut, tête basse.`, 'bon'); }
  }
  T.amadouee = false;
  return l.sort((a, b) => b.poids - a.poids);
}

/** Mort d'un individu. Renvoie vrai si c'était le dernier de son peuple. */
export function perte(T, e) {
  const P = T.peuples[clanDe(e)]; if (!P || P.pop <= 0) return false;
  P.pop--; if (P.pop > 0) return false;
  if (NATURE[clanDe(e)].role === 'clan') { P.issue = 'disparu'; P.amis = []; }
  return true;
}
/** Une proie disparue affame les rôdeurs et personne ne sème plus les baies. */
export const famine = (T, region) => REGIONS[region].proies.filter(e => T.peuples[e].pop <= 0).length;
export const reglee = (T, region) => T.peuples[REGIONS[region].clan].issue;

/** Relit les peuples d'une sauvegarde : rien d'inconnu, rien hors bornes. */
export function validerPeuples(d) {
  const nb = (v, a, b, defaut) => (Number.isFinite(v) ? borne(v, a, b) : defaut), P = nouveauxPeuples(), noms = l => (Array.isArray(l) ? l.filter(n => typeof n === 'string').map(n => n.slice(0, 20)).slice(0, 12) : []);
  for (const e of Object.keys(P)) {
    const o = d?.[e]; if (!o || typeof o !== 'object') continue; const p = P[e];
    p.c = nb(o.c, -100, 100, p.c); p.k = nb(o.k, 0, 100, 0); p.pop = Math.round(nb(o.pop, 0, POP[NATURE[e].role], p.pop)); p.faute = Math.round(nb(o.faute, 0, 4, 0)); p.cle = o.cle === true; p.rang = Math.round(nb(o.rang, 0, 3, 0)); p.amis = noms(o.amis); p.plies = noms(o.plies); if (Array.isArray(o.noms)) p.noms = noms(o.noms).slice(0, p.pop);
    p.issue = NATURE[e].role === 'clan' ? (p.pop <= 0 ? 'disparu' : ['allie', 'domine'].includes(o.issue) ? o.issue : null) : null;
    p.s = (Array.isArray(o.s) ? o.s : []).map(validerActe).filter(Boolean).slice(0, 8); p.garde = Math.round(nb(o.garde, 0, 3, 0));
    p.rancunes = (Array.isArray(o.rancunes) ? o.rancunes : []).filter(r => typeof r?.n === 'string').slice(0, 12).map(r => ({ n: r.n.slice(0, 20), g: Math.round(nb(r.g, 1, 4, 1)), p: Math.round(nb(r.p, 0, 1e6, 0)), c: Math.round(nb(r.c, 0, 1e6, 0)) }));
  }
  return P;
}
export function validerActe(o) {
  if (!o || !Object.hasOwn(ACTES, String(o.a)) || !Object.hasOwn(NATURE, String(o.e))) return null;
  return { a: o.a, e: o.e, n: typeof o.n === 'string' ? o.n.slice(0, 20) : null, j: Math.round(Number.isFinite(o.j) ? borne(o.j, 1, 1e6) : 1), x: Math.round(Number.isFinite(o.x) ? borne(o.x, 1, 99) : 1) };
}
