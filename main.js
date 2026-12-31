// Affichage, commandes, écrans et sauvegarde.
import * as S from './sim.js';
import * as T from './terre.js';
import * as D from './dessin.js';
import { creerMer } from './mer.js';
import { ecranTerre } from './main-terre.js';
import { PORTEE, manette } from './manette.js';
import * as Son from './son.js';

const $ = id => document.getElementById(id);
const insec = txt => txt.replace(/ ([!?:;»])/g, '\u00a0$1').replace(/« /g, '«\u00a0').replace(/-(?=(le|la|les|toi)\b)/g, '\u2011'); // pas de « ! » seul en début de ligne
const paragraphes = l => l.map(x => Object.assign(document.createElement('p'), { textContent: insec(x) }));
const toile = $('toile'), c = toile.getContext('2d');
const CLE = 'petitbond.partie', CLE_SON = 'petitbond.sons', CLE_ANCIENNES = 'petitbond.anciennes';
const calme = matchMedia('(prefers-reduced-motion: reduce)');
const debout = matchMedia('(orientation: portrait) and (pointer: coarse)');
const marges = { x: 0 };
let L = 0, H = 0, t = 0, etat = 'titre';
let partie = null, monde = null, cam = { x: 0, y: 0, z: 1, n: 1 }, secousse = 0, expression = null;
let particules = [], choix = { regime: 'algues', social: 'solo' }, tCinema = 0, tMort = 0, tSauve = 0;

const surTerre = () => partie?.phase === 2, regles = () => (surTerre() ? T : S); // les deux phases ont les mêmes portes d'entrée

// ───────────── Sauvegarde ─────────────
const lire = cle => { try { return JSON.parse(localStorage.getItem(cle)); } catch { return null; } };
const ecrire = (cle, v) => { try { localStorage.setItem(cle, JSON.stringify(v)); } catch { annoncer('Impossible de sauvegarder sur cet appareil.'); } };
const sauver = () => { if (partie) ecrire(CLE, partie); };

async function exporter() {
  sauver();
  const f = new File([JSON.stringify(partie)], `petit-bond-${partie.nom.replace(/[^\p{L}\p{N}]+/gu, '-')}.json`, { type: 'application/json' });
  if (navigator.canShare?.({ files: [f] }) && matchMedia('(pointer: coarse)').matches) {
    try { await navigator.share({ files: [f] }); return; } catch (e) { if (e.name === 'AbortError') return; }
  }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(f); a.download = f.name; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}
$('fichier').onchange = async e => {
  const f = e.target.files[0];
  e.target.value = '';
  if (!f) return;
  let p = null;
  try { p = S.valider(JSON.parse(await f.text())); } catch { /* fichier illisible : message ci-dessous */ }
  if (!p) return alert('Ce fichier n’est pas une sauvegarde de Petit Bond.');
  if (S.valider(lire(CLE)) && !confirm('Remplacer la partie enregistrée sur cet appareil ?')) return;
  partie = p; sauver(); entrer();
};

// ───────────── Écrans ─────────────
function aller(e) {
  etat = e; document.body.dataset.etat = e; document.body.dataset.phase = partie?.phase ?? 1;
  lacherTout();
  if (e === 'titre') { $('b-continuer').hidden = !S.valider(lire(CLE)); delete document.body.dataset.duel; }
}
const clic = (id, f) => { $(id).onclick = () => { Son.reveiller(); Son.jouer('clic'); f(); }; };
// L'iPhone n'envoie aucun « click » tant qu'un autre contact touche l'écran (pouce resté posé, main sur le bord) : tous les boutons répondent donc au doigt lui-même.
let pose = 0, defile = { t: -100 };
addEventListener('touchstart', () => { pose = performance.now(); }, { capture: true, passive: true });
for (const ev of ['scroll', 'pointercancel']) addEventListener(ev, e => { defile = { t: performance.now(), e: e.target }; }, true);
addEventListener('touchend', e => {
  if (e.target.closest?.('input, label')) return;
  if (e.cancelable) e.preventDefault(); // ni second déclenchement par « click », ni zoom de la page au double toucher
  $('nom').blur(); // referme le clavier, comme le ferait un « click »
  const b = e.target.closest?.('button');
  if (!b || b.disabled || (pose - defile.t < 100 && defile.e.contains(e.target))) return; // ce doigt faisait défiler la liste, ou l'arrêtait
  if (!Array.from(e.changedTouches).some(d => b.contains(document.elementFromPoint(d.clientX, d.clientY)))) return; // parti ailleurs avant de se lever
  b.dispatchEvent(new MouseEvent('click', { bubbles: true, detail: 1 })); // detail 1 : un doigt, pas le clavier
}, { passive: false });

const NOMS = ['Blobi', 'Moumou', 'Pipou', 'Gluglu', 'Zouzou', 'Patapouf', 'Bouboule', 'Chamalo', 'Tiboudou', 'Glagla', 'Pistache', 'Nougat', 'Ploufi', 'Mirabelle', 'Zéphyrin', 'Bidule'];
const nomAuHasard = () => { $('nom').value = NOMS[Math.random() * NOMS.length | 0]; };
function choisir(cle, valeur) {
  choix[cle] = valeur;
  choix.corps = S.nouvellePartie('', choix.regime).corps;
  document.querySelectorAll('.option').forEach(b => b.setAttribute('aria-pressed', choix[b.dataset.cle] === b.dataset.valeur));
}
function creation() {
  const avant = S.valider(lire(CLE));
  if (avant && !avant.fini && !confirm('Commencer une nouvelle espèce effacera la partie en cours. Continuer ?')) return;
  choisir('regime', 'algues'); choisir('social', 'solo'); nomAuHasard(); aller('choix');
}
clic('b-nouvelle', creation);
clic('b-recommencer', creation);
clic('b-retour', () => aller('titre'));
clic('b-hasard', nomAuHasard);
document.querySelectorAll('.option').forEach(b => { b.onclick = () => { Son.reveiller(); Son.jouer('clic'); choisir(b.dataset.cle, b.dataset.valeur); }; });
clic('b-plonger', () => {
  const avant = S.valider(lire(CLE));
  archiver(avant);
  partie = S.nouvellePartie($('nom').value.trim() || 'Blobi', choix.regime, choix.social); sauver(); entrer();
});
function archiver(avant) {
  if (avant?.fini || avant?.phase === 2) ecrire(CLE_ANCIENNES, [...(lire(CLE_ANCIENNES) ?? []), avant].slice(-20)); // elles reviendront dans les phases suivantes
}
// Raccourci pour essayer la terre ferme sans refaire la phase 1 : une bête moyenne, déjà évoluée
clic('b-essai', () => {
  archiver(S.valider(lire(CLE)));
  partie = S.nouvellePartie($('nom').value.trim() || 'Blobi', choix.regime, choix.social);
  for (const id of ['epine', 'cils']) { partie.debloque.push(id); partie.corps.pieces.push({ id, a: S.PIECES[id].a, r: 0.55 }); }
  partie.niveau = 5; partie.adn = 40; partie.style[choix.regime === 'viande' ? 'chasseur' : 'paisible'] = 50;
  debarquer();
});
/** De la mer à la terre ferme : la petite bête garde sa forme le temps du saut. */
function debarquer() { const corps = structuredClone(partie.corps), tombe = T.debarquer(partie); sauver(); entrer({ corps, tombe }); }
clic('b-continuer', () => { partie = S.valider(lire(CLE)); partie ? entrer() : aller('titre'); });
clic('b-importer', () => $('fichier').click());
clic('b-pause', () => { sauver(); aller('pause'); });
clic('b-reprendre', () => aller('jeu'));
for (const id of ['b-clan', 'b-objectif']) clic(id, () => terre.P.carnet());
clic('b-carte', () => terre.P.carte());
clic('b-exporter', exporter);
clic('b-exporter2', exporter);
clic('b-quitter', () => { sauver(); partie = monde = null; aller('titre'); });
clic('b-renaitre', () => { regles().renaitre(monde); hudVu = ''; particules = []; sauver(); if (surTerre()) terre.reprendre(); else recadrer(); aller('jeu'); });
clic('b-suite', () => ouvrirEditeur());
$('b-chant').addEventListener('pointerdown', () => { Son.reveiller(); chantVoulu = 0.2; });
$('b-chant').onclick = () => { chantVoulu = 0.2; }; // clavier et lecteurs d’écran

const libelles = () => {
  $('r-musique').textContent = `Musique : ${Son.reglages.musique ? 'oui' : 'non'}`;
  $('r-bruits').textContent = `Bruitages : ${Son.reglages.bruits ? 'oui' : 'non'}`;
};
for (const k of ['musique', 'bruits']) {
  Son.reglages[k] = lire(CLE_SON)?.[k] !== false;
  clic(`r-${k}`, () => { Son.reglages[k] = !Son.reglages[k]; Son.regler(); ecrire(CLE_SON, Son.reglages); libelles(); });
}
libelles();

function entrer(cellule) {
  particules = []; taire(true); hudVu = ''; expression = null; secousse = 0;
  if (surTerre()) { if (!monde?.terrain) monde = null; terre.entrer(null, cellule); return; }
  if (partie.fini) return debarquer(); // déjà terminée : direction la terre ferme
  monde = S.creerMonde(partie); Son.ambiance(partie.niveau); recadrer();
  aller('jeu');
  if (partie.pret) annoncer('La surface est tout en haut : nage !');
}
const zoomVoulu = () => Math.min(H / 11, L / 19) / monde.U / monde.st.vue;
function recadrer() { cam = { x: monde.joueur.x, y: monde.joueur.y, z: zoomVoulu(), n: partie.niveau }; }

// ───────────── Annonces et conseils ─────────────
const annonces = [];
let finAnnonce = 0, cadreAnnonce = null, fixee = false;
/** Message en haut de l'écran. fete = bonne nouvelle ; urgent = passe devant ; tenir = reste jusqu'à taire() ; visage = image ; c, k = effet sur la confiance et la crainte. */
function annoncer(txt, q = {}) {
  if (q.urgent) finAnnonce = 0;
  if ((q.urgent || annonces.length < 4) && !annonces.some(a => a.txt === txt)) annonces[q.urgent ? 'unshift' : 'push']({ txt, t, ...q });
}
const taire = tout => { fixee = false; finAnnonce = 0; if (tout) annonces.length = 0; };
/** Conseil donné une seule fois. S'il y a déjà du monde, il attend son tour. */
function conseil(cle, txt, urgent, visage) { if (partie.vus.includes(cle) || (!urgent && annonces.length > 1)) return false; partie.vus.push(cle); annoncer(txt, { urgent, visage, garde: true }); return true; }
function defiler() {
  if (fixee || t < finAnnonce) return;
  // En plein face-à-face, seuls les messages urgents s'affichent ; les autres attendent, et les vieux s'effacent
  for (let i = annonces.length - 1; i >= 0; i--) if (!annonces[i].garde && !annonces[i].fete && t - annonces[i].t > 14) annonces.splice(i, 1);
  const el = $('annonce'), i = surTerre() && terre.occupe() ? annonces.findIndex(a => a.urgent) : 0, a = i < 0 ? null : annonces.splice(i, 1)[0];
  if (!a) { el.classList.remove('la'); cadreAnnonce = null; return; }
  $('annonce-txt').textContent = insec(a.txt); $('annonce-g').hidden = !a.visage;
  if (a.visage) { const g = $('annonce-g').getContext('2d'); g.clearRect(0, 0, 112, 112); g.drawImage(a.visage, 0, 0, 112, 112); }
  $('annonce-plus').replaceChildren(...[['c', a.c], ['k', a.k]].filter(([, v]) => v).map(([cle, v]) => Object.assign(document.createElement('b'), { className: cle, textContent: `${v > 0 ? '+' : '−'}${Math.abs(v)}`, ariaLabel: `${cle === 'c' ? 'Confiance' : 'Crainte'} ${v > 0 ? 'plus' : 'moins'} ${Math.abs(v)}` })));
  el.className = `la${a.fete ? ' fete' : ''}${a.visage ? ' visage' : ''}`;
  epouser($('annonce-txt'));
  const q = el.getBoundingClientRect(); cadreAnnonce = { x: q.width / 2 + 28, y: q.bottom + 20 };
  fixee = !!a.tenir; finAnnonce = t + 2 + a.txt.length * 0.045;
}

// ───────────── Commandes ─────────────
let bondVoulu = 0, zapVoulu = 0, chantVoulu = 0;
const joy = manette(), touches = new Set();
const DIR = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0], KeyW: [0, -1], KeyS: [0, 1], KeyA: [-1, 0], KeyD: [1, 0] };
/** Plus aucun doigt ni aucune touche. */
function lacherTout() { if (ed.prise || ed.carte) edLache(true); joy.vider(); touches.clear(); terre.lacherTout(); }
const auBord = x => x < marges.x + 12; // la main qui tient le téléphone frôle la marge de l'écran, où il n'y a rien à toucher
toile.addEventListener('pointerdown', e => {
  Son.reveiller(); const bord = auBord(e.clientX);
  if (etat === 'editeur') { if (!bord && !auBord(L - e.clientX)) edAppui(e); return; }
  if (etat !== 'jeu') return;
  if (surTerre()) { if (!bord && terre.appui(e)) return; } else if (e.clientX > L * 0.55) { bondVoulu = 0.2; return; }
  joy.poser(e.pointerId, e.clientX, e.clientY, bord);
});
addEventListener('pointermove', e => {
  if (edTient(e)) return edBouge(e);
  if (etat !== 'jeu' || (surTerre() && terre.bouge(e))) return;
  // Pouce resté posé pendant un écran (mort, pause) : il reprend la main en glissant, sans devoir se relever
  if (!joy.tient && !joy.connait(e.pointerId) && e.pointerType === 'touch' && e.target === toile && e.clientX <= L * 0.5) joy.poser(e.pointerId, e.clientX, e.clientY, true);
  joy.glisser(e.pointerId, e.clientX, e.clientY);
});
for (const ev of ['pointerup', 'pointercancel']) addEventListener(ev, e => { if (edTient(e)) edLache(ev === 'pointercancel'); if (surTerre() && monde) terre.lache(e, ev === 'pointercancel'); joy.lever(e.pointerId); });
// Fin de toucher dont le jeu n'a pas été prévenu : dès qu'aucun doigt n'est posé, plus rien n'est tenu
for (const ev of ['touchend', 'touchcancel']) addEventListener(ev, e => { const n = pose; if (!e.touches.length) setTimeout(() => { if (pose === n) lacherTout(); }); }, true);
$('b-bond').addEventListener('pointerdown', e => { Son.reveiller(); if (surTerre()) terre.appui(e, true); else bondVoulu = 0.2; });
$('b-bond').onclick = e => { if (!e.detail) bondVoulu = 0.2; }; // clavier et lecteurs d’écran
$('b-zap').addEventListener('pointerdown', () => { Son.reveiller(); zapVoulu = 0.2; });
addEventListener('keydown', e => {
  if (e.target.tagName === 'INPUT') return;
  if (etat === 'panneau') { if (e.code === 'Escape') document.querySelector('#panneau-corps .fermer, #panneau-corps .gros')?.click(); return; }
  if (etat === 'jeu' && surTerre() && terre.touche(e, true, DIR[e.code])) { e.preventDefault(); return; }
  if (e.code === 'Escape' && (etat === 'jeu' || etat === 'pause')) { sauver(); aller(etat === 'jeu' ? 'pause' : 'jeu'); return; }
  if (etat !== 'jeu') return;
  if (DIR[e.code]) { touches.add(e.code); e.preventDefault(); }
  if (e.code === 'Space') { if (!e.repeat) bondVoulu = 0.2; e.preventDefault(); }
  if (e.code === 'KeyE') chantVoulu = 0.2;
  if (e.code === 'KeyF') zapVoulu = 0.2;
});
addEventListener('keyup', e => { touches.delete(e.code); if (surTerre() && monde) terre.touche(e, false, DIR[e.code]); });
addEventListener('blur', lacherTout);
document.addEventListener('visibilitychange', () => { if (document.hidden) { sauver(); Son.endormir(); if (etat === 'jeu') aller('pause'); } });
addEventListener('pagehide', sauver);
for (const ev of ['gesturestart', 'contextmenu', 'dblclick']) addEventListener(ev, e => { if (e.target.tagName !== 'INPUT') e.preventDefault(); });

function entree() {
  let x = joy.tient?.x ?? 0, y = joy.tient?.y ?? 0;
  for (const k of touches) { x += DIR[k][0]; y += DIR[k][1]; }
  return { x, y, bond: bondVoulu > 0, zap: zapVoulu > 0, chant: chantVoulu > 0 };
}

// ───────────── Événements du monde ─────────────
function eclat(x, y, coul, n, v, r) {
  for (let i = 0; i < n; i++) { const a = Math.random() * 7, k = (0.3 + Math.random()) * v * monde.U; particules.push({ x, y, vx: Math.cos(a) * k, vy: Math.sin(a) * k, r: r * monde.U * (0.5 + Math.random()), coul, t: 0.5 + Math.random() * 0.4 }); }
  if (particules.length > 250) particules.splice(0, particules.length - 250);
}
const texte = (x, y, txt, coul = '#fff') => particules.push({ x, y, vx: 0, vy: -2 * monde.U, txt, coul, t: 0.9 });
const vu = e => Math.hypot(e.x - cam.x, e.y - cam.y) * cam.z < L * 0.6;

const dernier = reste => { if (!reste) annoncer('Tu es le dernier du banc ! Cache-toi et mange pour le repeupler.', { urgent: true }); };
const portrait = corps => { const k = Object.assign(document.createElement('canvas'), { width: 112, height: 112 }); D.dessinerBete(k.getContext('2d'), corps, 56, 56, 31, 1, { dir: -0.3, regard: { x: 1, y: 0.2 }, humeur: 'normal' }); return k; };

const REACTIONS = {
  miam(e) { if (!e.allie) Son.jouer(e.n > 1 ? 'gobe' : 'miam'); eclat(e.x, e.y, e.type === 'algue' ? '#a8f08a' : '#ffb3a0', 3, 2, 0.09); if (e.n > 1 || e.allie) texte(e.x, e.y, `+${e.n}`, '#ffd257'); if (e.n > 1 && !e.allie) expression = ['content', 0.6]; },
  gobe(e) { if (vu(e)) eclat(e.x, e.y, e.c, 7, 3, 0.13); },
  bond(e) { Son.jouer('bond'); eclat(e.x, e.y, '#dffaff', 9, 2.5, 0.12); },
  mal(e) {
    if (e.joueur) { Son.jouer('mal'); secousse = 1; expression = ['mal', 0.5]; navigator.vibrate?.(40); eclat(e.x, e.y, '#ff6f7d', 8, 4, 0.12); }
    else if (vu(e)) { Son.jouer('touche'); eclat(e.x, e.y, e.c, 5, 3, 0.1); }
  },
  bloque(e) { if (vu(e)) { Son.jouer('bloque'); texte(e.x, e.y, 'Toc !'); } },
  pop(e) { if (vu(e)) { Son.jouer('pop'); eclat(e.x, e.y, e.c, 16, 5, 0.18); } },
  zap(e) { if (vu(e)) { Son.jouer('zap'); particules.push({ ...e, anneau: e.r, coul: '#ffe45c', vx: 0, vy: 0, t: 0.45 }); } },
  pouet(e) { if (vu(e)) Son.jouer('pouet'); },
  soin() { Son.jouer('soin'); texte(monde.joueur.x, monde.joueur.y - monde.U, '♥', '#ff8f9b'); },
  chant(e) {
    Son.jouer('chant'); expression = ['content', 1.2]; taire(true);
    for (const k of [0.45, 0.75, 1.1]) particules.push({ x: e.x, y: e.y, vx: 0, vy: 0, onde: 11 * monde.U * k, coul: '#ffb3d1', t: 1.1 });
    conseil('chant', 'Quelqu’un a répondu ! Suis le cœur. Attention, les chasseurs aussi ont entendu.');
  },
  danse(e) { Son.jouer('danse'); expression = ['content', 3]; joy.vider(); },
  ponte() { ouvrirEditeur(); },
  parti() { annoncer('Ton partenaire s’est lassé d’attendre. Chante encore !'); },
  releve(e) {
    Son.jouer('releve'); secousse = 1; eclat(e.x, e.y, e.c, 18, 5, 0.17); expression = ['peur', 0.8]; texte(e.x, e.y, '−1', '#ff8f9b');
    if (!conseil('releve', 'Croqué ! Tu continues dans la peau d’un autre poisson du banc.', true)) dernier(e.reste);
  },
  compagnon(e) { if (vu(e)) { Son.jouer('pop'); eclat(e.x, e.y, partie.corps.c1, 10, 4, 0.13); texte(e.x, e.y, '−1', '#ff8f9b'); } dernier(e.reste); },
  renfort(e) { Son.jouer('coeur'); texte(e.x, e.y - monde.U, '+1', '#ffd257'); conseil('renfort', 'Un petit de plus ! Mieux le banc mange, plus il grandit.'); },
  choc(e) { Son.jouer('coup'); secousse = Math.max(secousse, 0.7); eclat(e.x, e.y, '#fff6e3', 12, 6, 0.13); particules.push({ x: e.x, y: e.y, anneau: 1.5 * monde.U, coul: '#fff6e3', vx: 0, vy: 0, t: 0.35 }); },
  eclat(e) { Son.jouer('esquive'); texte(e.x, e.y - monde.U * 1.3, 'Dispersés !', '#ffd257'); },
  geant(e) { if (partie.niveau < 4) conseil('geant', `Un ${e.b.esp.nom}, quel géant ! Un jour, tu feras sa taille.`, false, portrait(e.b.corps)); },
  jardin() { conseil('jardin', 'Un jardin gardé ! À piller ou à conquérir : suis la feuille.'); },
  gardien(e) { if (vu(e.b)) Son.jouer('alerte'); conseil('gardien', S.arme(monde) ? 'Les gardiens défendent le jardin : esquive leur charge, puis frappe !' : 'Sans arme, impossible de battre les gardiens. Vole la coquille et file !'); },
  conquis(e) { Son.jouer('trouve'); for (const k of ['#ffd257', '#7fe07a']) eclat(e.x, e.y, k, 16, 7, 0.16); texte(e.x, e.y, `+${e.n}`, '#ffd257'); annoncer('Jardin conquis !', { fete: true }); expression = ['content', 1.5]; },
  charognard() { Son.jouer('alerte'); conseil('rivaux', 'L’odeur attire des rivaux : mange vite, ou défends ta prise !'); },
  repere(e) {
    if (!vu(e.b)) return; const nom = e.b.esp.nom; Son.jouer('alerte');
    if (e.affut) conseil('affut', `Un ${nom} t’attendait dans les algues ! Regarde bien avant d’entrer.`, true);
    else if (partie.social === 'bande') conseil('banc-chasse', `Un ${nom} ! Quand il tremble, touche Bond : le banc éclate et il ne sait plus qui viser.`, true);
    else if (e.n > 1) conseil('meute', 'Une meute ! Quand l’un d’eux tremble, bondis droit dessus : tu le repousses.', true);
    else conseil('costaud', `Un ${nom} t’a repéré ! ${monde.st.plantes ? 'Cache-toi, ou bondis' : 'Bondis'} droit dessus quand il tremble.`, true);
  },
  esquive(e) { if (vu(e)) texte(e.x, e.y - monde.U, 'Pff…', '#dff4ff'); }, // il renonce
  ami(e) { conseil('ami', `Les ${e.b.esp.nom}s te trouvent sympathique : ils te suivent.`); if (vu(e.b)) texte(e.b.x, e.b.y - e.b.r, '♥', '#ff8f9b'); },
  craint(e) { annoncer(`Les ${e.nom}s ont peur de toi, maintenant.`); },
  coquille() { conseil('coquille', 'Une coquille dorée flotte dans le coin : elle cache une nouvelle pièce.'); },
  trouve(e) { Son.jouer('trouve'); eclat(e.x, e.y, '#ffd257', 18, 5, 0.14); annoncer(`Nouvelle pièce : ${S.PIECES[e.id].nom} !`, { fete: true }); expression = ['content', 1.5]; sauver(); },
  recupere(e) { Son.jouer('trouve'); eclat(e.x, e.y, '#fff', 12, 4, 0.12); annoncer(e.remise ? `${S.PIECES[e.id].nom} : récupérée !` : `${S.PIECES[e.id].nom} récupérée, changée en ADN.`); sauver(); },
  niveau(e) {
    Son.jouer('niveau'); Son.ambiance(e.n); expression = ['content', 2];
    for (const k of ['#ffd257', '#ff7a6b', '#7fe07a', '#8fd8ff']) eclat(monde.joueur.x, monde.joueur.y, k, 9, 8, 0.14);
    annoncer(`Tu grandis : ${S.NIVEAUX[e.n - 1]} !`, { fete: true });
    annoncer(`Avant, un ${e.geant.nom} te semblait géant. Maintenant, il fait ta taille !`, { visage: portrait(e.geant.corps), garde: true });
    conseil('niveau', 'Tu as une place de plus pour une pièce.');
    sauver();
  },
  pret() { Son.jouer('niveau'); annoncer('Ton espèce est prête !', { fete: true }); annoncer('La surface est tout en haut : nage !'); sauver(); },
  mort(e) {
    Son.jouer('mort'); secousse = 1.5; eclat(e.x, e.y, e.c, 26, 6, 0.2);
    const lignes = [partie.social === 'bande' ? 'Il ne reste plus un poisson dans le banc.' : e.par ? `Un ${e.par} a eu raison de ${partie.nom}.` : `${partie.nom} a trop pris de coups.`];
    if (e.adn) lignes.push(`ADN perdu : ${e.adn}.`);
    if (e.laissee) lignes.push(`Ta pièce « ${S.PIECES[e.laissee].nom} » est restée là-bas. Suis la flèche rose pour la reprendre, sans mourir avant.`);
    lignes.push(`${partie.social === 'bande' ? 'D’autres poissons reprennent' : 'Un cousin reprend'} l’aventure, là où tu ${partie.generation > 1 ? 'as pondu' : 'es né'}.`);
    if (e.oubliee) lignes.push(`« ${S.PIECES[e.oubliee].nom} », laissée la fois d’avant, est perdue.`);
    ecranMort(lignes);
  },
  fin() { sauver(); Son.jouer('niveau'); tCinema = 0; aller('cinema'); },
};

function ecranMort(lignes) { $('mort-texte').replaceChildren(...paragraphes(lignes)); sauver(); tMort = 0; }
function montrerChant(v) { if ($('b-chant').hidden === v) $('b-chant').hidden = !v; }

function conseils() {
  const p = partie;
  conseil('nager', matchMedia('(pointer: coarse)').matches ? 'Glisse ton pouce gauche pour nager.' : 'Nage avec les flèches du clavier.');
  if (p.temps > 4) conseil('manger', monde.st.plantes ? 'Broute les grosses algues : reste dedans, elles nourrissent bien plus.' : 'Chasse plus petit que toi. Une grosse proie laisse une carcasse : reste dessus pour manger.');
  if (p.temps > 13) conseil('bond', matchMedia('(pointer: coarse)').matches ? 'Touche à droite pour faire un bond.' : 'Barre d’espace pour faire un bond.');
  if (p.temps > 20) monde.st.viande
    ? conseil('furtif', 'Les proies t’entendent dans le cercle. Approche doucement, puis bondis !')
    : conseil('cachette', 'Un chasseur ? Reste immobile dans une grosse algue : il ne te verra plus.');
  if (p.temps > 32) conseil('vie', p.social === 'bande' ? 'Ta vie, c’est le banc : tant qu’il reste un poisson, tu continues.' : 'Tu es une masse : un chasseur de ta taille n’ose pas venir seul. Méfie-toi des meutes et des géants.');
  if (monde.joueur.cachee !== etaitCachee) { etaitCachee = monde.joueur.cachee; if (etaitCachee && monde.betes.some(b => b.esp.humeur === 'chasseur' && Math.hypot(b.x - monde.joueur.x, b.y - monde.joueur.y) < 11 * monde.U)) texte(monde.joueur.x, monde.joueur.y - monde.U * 1.3, 'Chut…'); }
  if (p.temps > 60 && p.bande && monde.st.viande) conseil('chasse-meute', 'À plusieurs, vous pouvez abattre plus gros que vous : mords, la meute suit.');
  const chant = S.peutChanter(monde);
  if (chant) conseil('evoluer', 'Assez d’ADN pour évoluer ! Chante pour trouver un partenaire.');
  montrerChant(chant);
}

// ───────────── Affichage du monde ─────────────
function coeurs(reste, total) {
  const pv = Math.max(0, Math.ceil(reste));
  $('coeurs').style.setProperty('--n', Math.max(1, total - 1)); $('coeurs').innerHTML = Array.from({ length: total }, (_, i) => `<i class="${i < pv ? 'p' : ''}"></i>`).join('');
  $('coeurs').setAttribute('aria-label', `${pv} cœurs sur ${total}`);
}
/** Dans un banc, la vie se compte en poissons. */
function banc(p) {
  const n = p.bande + (monde.mort ? 0 : 1), total = Math.max(n, S.tailleBande(p) + 1);
  $('coeurs').innerHTML = Array.from({ length: total }, (_, i) => `<svg viewBox="0 0 26 18" class="${i < n ? 'p' : ''}" style="color:${p.corps.c1}"><path d="M8.500 9 2 3.500v11z"/><path d="M6 9c3-6.500 14.500-8.500 18.500 0C20.500 17.500 9 15.500 6 9z"/><circle cx="19" cy="7.500" r="1.600"/></svg>`).join('');
  $('coeurs').setAttribute('aria-label', `${n} poisson${n > 1 ? 's' : ''} dans le banc, ${total} au plus`);
}
let hudVu = '', rayonBruit = 0, etaitCachee = false;
function hud() {
  const j = monde.joueur, p = partie, k = p.pret ? 1 : p.croissance / S.SEUILS[p.niveau - 1];
  const cle = [Math.ceil(j.pv), j.pvMax, p.adn, p.niveau, k, p.bande, monde.mort, p.corps.c1, monde.st.electrique].join();
  if (cle !== hudVu) {
    hudVu = cle;
    if (p.social === 'bande') banc(p); else coeurs(j.pv, j.pvMax);
    $('adn-n').textContent = p.adn; $('bande').hidden = true;
    $('jauge').innerHTML = S.SEUILS.map((_, i) => `<i style="--k:${i + 1 < p.niveau ? 1 : i + 1 === p.niveau ? k : 0}"></i>`).join('');
    $('taille').textContent = `${p.nom}, ${S.NIVEAUX[p.niveau - 1].toLowerCase()}`;
    $('b-zap').hidden = !monde.st.electrique;
  }
  $('b-bond').style.setProperty('--k', 1 - j.tRechargeBond / monde.st.recharge);
  if (monde.st.electrique) $('b-zap').style.setProperty('--k', 1 - j.tZap / (9 - 2 * monde.st.electrique));
}

const cligne = i => (t * 0.31 + i * 0.37) % 1 < 0.035;

const mer = creerMer($('scene'));
let merVue = false; // la mer et la terre ferme se partagent le même écran : chacune le règle à sa taille
function fond(x, y, z, n, surface) {
  if (!mer) { const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#2f86c4'); g.addColorStop(1, '#152666'); c.fillStyle = g; c.fillRect(0, 0, L, H); return; }
  if (!merVue) { merVue = true; mer.taille(L, H, Math.min(1.5, devicePixelRatio || 1) * nettete); }
  c.clearRect(0, 0, L, H);
  const loin = mer.rendre({ x, y }, z, n, t, surface);
  if (!(surface > -H)) D.dessinerGeants(c, L, H, S.ESPECES.filter(e => e.palier > n + 0.5).slice(0, 3).map(e => e.corps), loin, t);
}

function dessinerMonde() {
  const m = monde, j = m.joueur, U = m.U, z = cam.z;
  fond(cam.x, cam.y, z, cam.n, m.surface ? H / 2 + (m.surface.y - cam.y) * z : undefined);
  c.save();
  const s = calme.matches ? 0 : secousse * 7;
  c.translate(L / 2 + Math.sin(t * 71) * s, H / 2 + Math.cos(t * 83) * s); c.scale(z, z); c.translate(-cam.x, -cam.y);
  const visible = (o, r) => Math.abs(o.x - cam.x) < L / 2 / z + r && Math.abs(o.y - cam.y) < H / 2 / z + r && !(m.surface && o.y < m.surface.y); // rien ne nage dans le ciel
  if (visible(partie.ponte, 2 * U)) D.dessinerOeufs(c, partie.ponte.x, partie.ponte.y, U, partie.corps.c1, t);
  if (m.jardin && visible(m.jardin, m.jardin.r * 1.3)) D.dessinerJardin(c, m.jardin, t);
  for (const g of m.grosses) if (visible(g, g.r * 1.2)) D.dessinerGrosse(c, g, t);
  for (const k of m.carcasses) if (visible(k, k.r * 2)) D.dessinerCarcasse(c, k, t);
  for (const f of m.miettes) if (visible(f, f.r * 2)) (f.type === 'algue' ? D.dessinerAlgue : D.dessinerViande)(c, f, t);
  if (m.capsule) D.dessinerCoquille(c, m.capsule.x, m.capsule.y, U * 0.75, t);
  if (partie.perdue) { const q = partie.perdue; D.halo(c, q.x, q.y, U * 2.2, 0.6); D.vignette(c, q.piece.id, q.x, q.y + Math.sin(t * 2) * U * 0.1, U * 0.7, partie.corps.c1, partie.corps.c2, t); }
  for (const n of m.nuages) D.dessinerNuage(c, n, t);

  for (const b of [...m.betes].sort((a, b) => b.r - a.r)) {
    if (!visible(b, b.r * 2.6)) continue;
    const cible = b.cible ?? (b.mode === 'fuite' ? b.menace : b.mode === 'suit' ? j : null);
    const humeur = b.tMal > 0 || b.sonne > 0 ? 'mal' : b.partenaire ? 'content' : b.mode === 'fuite' || (b.membre && (b.eclat > 0 || (m.assauts.length && !b.cible))) ? 'peur' : b.mode === 'chasse' || b.affut || (b.membre && b.cible) ? 'colere' : b.mode === 'suit' || b.repu ? 'content' : 'normal';
    const tremble = b.arme > 0 ? Math.sin(t * 60) * b.r * 0.06 : 0;
    D.dessinerBete(c, b.corps, b.x + tremble, b.y, b.r, b.ph, {
      dir: b.dir, humeur, cligne: cligne(b.r), ouvre: Math.max(b.bouche, b.arme > 0 || b.tCharge ? 1 : 0), etire: b.tCharge ? 0.12 : 0,
      regard: cible ? { x: cible.x - b.x, y: cible.y - b.y } : { x: Math.cos(b.dir), y: Math.sin(b.dir) }, flash: b.tMal > 0.1 ? 1 : 0,
    });
    if (b.pv < b.pvMax) { c.fillStyle = 'rgba(20,20,60,.5)'; c.fillRect(b.x - b.r * 0.7, b.y - b.r * 1.75, b.r * 1.4, U * 0.16); c.fillStyle = '#ff7a6b'; c.fillRect(b.x - b.r * 0.7, b.y - b.r * 1.75, b.r * 1.4 * b.pv / b.pvMax, U * 0.16); }
    if (b.partenaire) { c.fillStyle = '#ff6f9d'; coeur(b.x, b.y - b.r * 1.9 + Math.sin(t * 4) * U * 0.12, U * 0.45); }
    if ((b.cible && !b.allie && (b.cible.joueur || b.cible.allie)) || (b.affut && m.st.alerte)) {
      c.font = `900 ${U * (b.arme > 0 ? 1.3 : 0.9)}px ui-rounded, system-ui`; c.textAlign = 'center'; c.lineWidth = U * 0.2; c.lineJoin = 'round';
      c.strokeStyle = D.ENCRE; c.strokeText('!', b.x, b.y - b.r * 1.5); c.fillStyle = b.arme > 0 ? '#ff5a5a' : '#ffd257'; c.fillText('!', b.x, b.y - b.r * 1.5);
    }
    if (b.sonne > 0) for (let i = 0; i < 3; i++) { const a = t * 5 + i * 2.1; c.fillStyle = '#ffe45c'; c.beginPath(); c.arc(b.x + Math.cos(a) * b.r, b.y - b.r * 1.1 + Math.sin(a) * b.r * 0.3, U * 0.1, 0, 7); c.fill(); }
  }
  if (!m.mort) {
    if (j.protege && !partie.fini) { c.globalAlpha = 0.3 + 0.2 * Math.sin(t * 8); c.strokeStyle = '#fff'; c.lineWidth = U * 0.1; c.beginPath(); c.arc(j.x, j.y, j.r * 1.75, 0, 7); c.stroke(); c.globalAlpha = 1; }
    const v = Math.hypot(j.vx, j.vy);
    // Cercle de bruit du carnivore : au-delà, les proies ne l'entendent pas
    const proie = m.st.viande && !m.danse && m.betes.some(b => !b.allie && (b.esp.humeur === 'paisible' || b.esp.humeur === 'peureux') && b.r < j.r * 1.6 && Math.hypot(b.x - j.x, b.y - j.y) < 8 * U);
    rayonBruit += ((proie ? j.r + S.bruit(m) * U : 0) - rayonBruit) * 0.12;
    if (rayonBruit > j.r) { c.globalAlpha = 0.28; c.strokeStyle = '#ffd9c9'; c.lineWidth = U * 0.06; c.setLineDash([U * 0.2, U * 0.25]); c.beginPath(); c.arc(j.x, j.y, rayonBruit, 0, 7); c.stroke(); c.setLineDash([]); c.globalAlpha = 1; }
    c.globalAlpha = j.cachee ? 0.75 : 1;
    D.dessinerBete(c, partie.corps, j.x, j.y, j.r, j.ph, {
      dir: j.dir, humeur: expression?.[0] ?? (j.chasseurs ? 'peur' : j.tCharge && m.st.viande ? 'colere' : m.danse ? 'content' : 'normal'), cligne: cligne(1), ouvre: j.bouche,
      regard: v > U ? { x: j.vx, y: j.vy } : { x: Math.cos(j.dir), y: Math.sin(j.dir) }, etire: j.tCharge ? 0.18 : 0, flash: j.tMal > 0.75 ? 1 : j.tMal > 0 ? (Math.sin(t * 40) > 0 ? 0.6 : 0) : 0,
    });
    c.globalAlpha = 1;
  }
  // Qui se cache dans une grosse algue passe dessous ; à l'affût, on ne devine que sa silhouette
  for (const g of m.grosses) if (visible(g, g.r * 1.2)) {
    const dedans = o => Math.hypot(g.x - o.x, g.y - o.y) < g.r, guet = m.betes.some(b => b.affut === g);
    if (guet || (!m.mort && j.cachee && dedans(j)) || m.betes.some(b => b.cachee && dedans(b))) D.dessinerGrosse(c, g, t, guet ? 0.82 : 0.6);
  }
  dessinerParticules(U);
  c.globalAlpha = 1;
  c.restore();

  // Flèches vers ce qui est hors de l'écran
  if (!m.mort) {
    if (m.partenaire) fleche(m.partenaire, '#fff6e3', (x, y) => { c.fillStyle = '#ff4f86'; coeur(x, y, 8 + Math.sin(t * 6)); });
    if (m.jardin && !m.jardin.conquis) fleche(m.jardin, '#a5ec9c', (x, y) => { c.fillStyle = '#2f8a4e'; c.beginPath(); c.moveTo(x - 8, y + 6); c.quadraticCurveTo(x - 9, y - 9, x + 8, y - 7); c.quadraticCurveTo(x + 8, y + 9, x - 8, y + 6); c.fill(); });
    if (m.capsule && !(m.jardin && Math.hypot(m.capsule.x - m.jardin.x, m.capsule.y - m.jardin.y) < U)) fleche(m.capsule, '#ffd257', (x, y) => D.dessinerCoquille(c, x, y, 9, 0));
    if (partie.perdue) fleche(partie.perdue, '#ff9fc0', (x, y) => D.vignette(c, partie.perdue.piece.id, x, y, 9, partie.corps.c1, partie.corps.c2));
    if (m.surface && !partie.fini) fleche({ x: j.x, y: m.surface.y }, '#8ff0ff', (x, y) => { c.fillStyle = '#ffb02e'; c.beginPath(); c.arc(x, y, 7, 0, 7); c.fill(); });
    if (m.st.alerte) for (const b of m.betes) if (b.cible === j || (b.esp.humeur === 'chasseur' && b.r > j.r && Math.hypot(b.x - j.x, b.y - j.y) < 18 * U)) fleche(b, '#ff5a5a', (x, y) => { c.fillStyle = '#fff'; c.font = '900 18px system-ui'; c.textAlign = 'center'; c.fillText('!', x, y + 6); });
  }
  dessinerManche();
}

function dessinerParticules(U) {
  for (const p of particules) {
    c.globalAlpha = Math.min(1, p.t * 2.5); c.fillStyle = p.coul;
    if (p.txt) { c.font = `900 ${U * 0.7}px ui-rounded, system-ui`; c.textAlign = 'center'; c.strokeStyle = D.ENCRE; c.lineWidth = U * 0.16; c.lineJoin = 'round'; c.strokeText(p.txt, p.x, p.y); c.fillText(p.txt, p.x, p.y); }
    else if (p.onde) { c.strokeStyle = p.coul; c.lineWidth = U * 0.18; c.beginPath(); c.arc(p.x, p.y, p.onde * (1.1 - p.t), 0, 7); c.stroke(); }
    else if (p.coeur) coeur(p.x, p.y, p.r);
    else if (p.anneau) { c.strokeStyle = p.coul; c.lineWidth = U * 0.3 * p.t * 2; c.beginPath(); for (let i = 0; i <= 40; i++) { const a = i / 40 * Math.PI * 2, R = p.anneau * (1 - p.t * 1.2) * (i % 2 ? 1 : 0.88); c.lineTo(p.x + Math.cos(a) * R, p.y + Math.sin(a) * R); } c.stroke(); }
    else D.dessinerGoutte(c, p.x, p.y, p.r, p.coul);
  }
  c.globalAlpha = 1;
}
function dessinerManche() {
  const q = joy.tient; if (!q) return;
  c.globalAlpha = 0.28; c.fillStyle = '#fff'; c.beginPath(); c.arc(q.x0, q.y0, PORTEE, 0, 7); c.fill();
  c.globalAlpha = 0.7; c.beginPath(); c.arc(q.x0 + q.x * PORTEE, q.y0 + q.y * PORTEE, 24, 0, 7); c.fill(); c.globalAlpha = 1;
}

function coeur(x, y, r) {
  c.beginPath(); c.moveTo(x, y + r);
  c.bezierCurveTo(x - r * 1.9, y - r * 0.2, x - r * 0.8, y - r * 1.4, x, y - r * 0.45);
  c.bezierCurveTo(x + r * 0.8, y - r * 1.4, x + r * 1.9, y - r * 0.2, x, y + r); c.fill();
}

function fleche(o, coul, icone) {
  const dx = (o.x - cam.x) * cam.z, dy = (o.y - cam.y) * cam.z, mx = L / 2 - marges.x - 26, my = H / 2 - (dy < 0 ? 78 : 30); // sous les compteurs
  if (Math.abs(dx) < L / 2 && Math.abs(dy) < H / 2) return;
  const k = Math.min(mx / Math.abs(dx || 1), my / Math.abs(dy || 1)), a = Math.atan2(dy, dx);
  const y = H / 2 + dy * k;
  let x = L / 2 + dx * k;
  if (cadreAnnonce && y < cadreAnnonce.y && Math.abs(x - L / 2) < cadreAnnonce.x) x = L / 2 + (dx < 0 ? -1 : 1) * cadreAnnonce.x; // à côté du message affiché
  if (y > H - 135) x = Math.min(x, L - marges.x - (monde.st.electrique ? 235 : 140)); // à côté des boutons
  c.save(); c.translate(x, y); c.rotate(a); c.fillStyle = coul; c.strokeStyle = D.ENCRE; c.lineWidth = 3; c.lineJoin = 'round';
  c.beginPath(); c.arc(0, 0, 16, 0.55, Math.PI * 2 - 0.55); c.lineTo(25, 0); c.closePath(); c.stroke(); c.fill(); c.restore();
  icone(x, y);
}

// ───────────── Éditeur ─────────────
const ed = { onglet: 'pieces', choisie: -1, prise: null, carte: null };
const HAUT = -Math.PI / 2;
const COULEURS = ['#6fd6a8', '#8be28b', '#d8e86a', '#ffe08a', '#ffb35c', '#ff8f6b', '#f0637a', '#ff9fc9', '#c9a7ff', '#7c6cf2', '#5fb8ff', '#5ad1c8', '#f5efe0', '#93a6c9', '#6b5a78'];
const COULEURS2 = ['#2b8f8a', '#3f9d6a', '#7d9a2b', '#e0a93a', '#e0785a', '#c43d5e', '#7a1f4f', '#d9468f', '#6c4bd1', '#3d5bd9', '#14586b', '#a63a3a', '#ffffff', '#40527d', '#2b1a4f'];
const NOMS_MOTIFS = { uni: 'Uni', pois: 'Pois', rayures: 'Rayures', taches: 'Taches', masque: 'Masque' };

function scene() {
  const r = $('ed-zone').getBoundingClientRect(), s = { x: r.left + r.width / 2, y: r.top + r.height * 0.46, r: Math.min(r.width * 0.24, r.height * 0.21) };
  return surTerre() ? { ...s, ...ed.reperes } : s;
}
const info = txt => { $('ed-info').textContent = insec(txt); };
/** La bulle épouse son texte, même sur deux lignes. */
function epouser(e) { const plage = document.createRange(); e.style.width = ''; plage.selectNodeContents(e); e.style.width = `${Math.ceil(plage.getBoundingClientRect().width) + 1}px`; }

function ouvrirEditeur() {
  sauver();
  const mue = surTerre() && !partie.terre.atelier;
  Object.assign(ed, { onglet: mue ? 'forme' : 'pieces', choisie: -1, prise: null, carte: null, vu: JSON.stringify(partie.corps) });
  aller('editeur'); majEditeur();
  info(mue ? 'Son corps de terre, à toi de le faire ! Commence par sa silhouette.' : partie.vus.includes('editeur') ? 'Touche une pièce, ou fais-la glisser sur ta créature.' : 'Fais glisser une pièce sur ta créature. Sa position compte !');
  if (!partie.vus.includes('editeur')) partie.vus.push('editeur');
}
$('ed-fin').onclick = () => {
  const mue = surTerre() && !partie.terre.atelier; Son.jouer('trouve'); regles().naitre(monde); hudVu = ''; sauver(); aller('jeu');
  annoncer(mue ? 'À toi la terre ferme !' : `Génération ${partie.generation} !`, { fete: true });
};
document.querySelectorAll('#onglets button').forEach(b => { b.onclick = () => { ed.onglet = b.dataset.onglet; ed.choisie = -1; Son.jouer('clic'); majEditeur(); if (ed.onglet === 'forme') info('Tire sur les points pour modeler le corps.'); if (ed.onglet === 'couleurs') info('Purement décoratif, donc très important.'); $('ed-liste').scrollTop = 0; }; });

function majEditeur() {
  const p = partie, liste = $('ed-liste'), st = surTerre() ? T.stats(p) : S.stats(p.corps, p.social), libres = S.capacite(p) - p.corps.pieces.length;
  document.querySelectorAll('#onglets button').forEach(b => b.setAttribute('aria-selected', b.dataset.onglet === ed.onglet));
  $('ed-compte').innerHTML = `<i class="helice"></i> <b>${p.adn}</b> ADN<br><b>${libres}</b> place${libres > 1 ? 's' : ''} libre${libres > 1 ? 's' : ''}`;
  const h = p.terre?.heritage, barres = surTerre() ? { Vitesse: (st.vitesse - 0.7) / 0.6, Force: st.force / 4, Cœurs: (st.pvMax - 2) / 8, Esquive: (st.esquive - 0.75) * 1.1 + st.poison * 0.2, Bond: (st.bond - 0.7) / 1.3 + (1.6 - st.recharge) * 0.3, Charme: 0.3 + st.plumes * 0.35 + (h === 'paisible') * 0.25, Carrure: 0.2 + st.panache * 1.3 + (p.social === 'solo') * 0.15 + (h === 'chasseur') * 0.15 }
    : { Vitesse: (st.vitesse - 0.6) / 1, Attaque: st.morsure * 0.33 + (st.morsure || st.epines ? p.bande * 0.04 : 0) + st.epines * 0.15 + st.electrique * 0.2 + st.poison * 0.15, Défense: (p.social === 'bande' ? st.pvMax * 0.25 : (st.pvMax - 2.5) / 8) + st.epines * 0.06, Vue: (st.vue - 0.5) / 0.8 + st.alerte * 0.25, Bond: (st.bond - 0.7) / 1.3, Agilité: (st.accel - 0.6) / 1.9 };
  $('ed-stats').innerHTML = Object.entries(barres).map(([n, v]) => `<div>${n}<i style="--k:${Math.max(0.04, Math.min(1, v))}"></i></div>`).join('');
  const manque = p.corps.pieces.some(q => S.estBouche(q.id)) ? '' : 'Il faut une bouche';
  $('ed-fin').disabled = !!manque; $('ed-fin').textContent = manque || 'C’est prêt !';
  $('ed-oter').hidden = ed.choisie < 0 || !S.retirable(p, ed.choisie); $('ed-allure').hidden = !(surTerre() && S.STYLES[p.corps.pieces[ed.choisie]?.id]);
  const corps = JSON.stringify(p.corps); if (surTerre() && corps !== ed.vu) { ed.vu = corps; terre.habiller(); }

  if (ed.onglet === 'pieces') {
    const defil = liste.scrollTop;
    const table = Object.entries(S.pieces(p));
    liste.replaceChildren(...[...new Set(table.map(([, q]) => q.genre))].flatMap(genre => {
      const h = Object.assign(document.createElement('h3'), { textContent: genre }), g = Object.assign(document.createElement('div'), { className: 'grille' });
      for (const [id, q] of table) if (q.genre === genre) g.append(cartePiece(id, q));
      return [h, g];
    }));
    liste.scrollTop = defil;
  } else if (ed.onglet === 'forme') {
    const b = Object.assign(document.createElement('button'), { className: 'doux', textContent: surTerre() ? 'Forme de départ' : 'Remettre rond' });
    b.onclick = () => { p.corps.forme = Array(surTerre() ? 6 : 5).fill(1); Son.jouer('pose'); majEditeur(); };
    const titre = textContent => Object.assign(document.createElement('h3'), { textContent }), g = Object.assign(document.createElement('div'), { className: 'grille' });
    if (surTerre()) for (const [id, q] of Object.entries(S.POSTURES)) {
      const k = document.createElement('button'); k.className = 'piece'; k.setAttribute('aria-pressed', p.corps.posture === id); k.append(terre.outils.silhouette(id), q.nom);
      k.onclick = () => { if (!S.dresser(p, id)) { Son.jouer('bloque'); info('Pas assez de place pour ces pattes : retire une pièce.'); return; } ed.choisie = -1; Son.jouer('pose'); info(`${q.nom}. ${q.txt}.`); majEditeur(); }; g.append(k);
    }
    const defil = liste.scrollTop; liste.replaceChildren(...(surTerre() ? [titre('Silhouette'), g] : []), titre('Tire sur les points autour du corps. La forme est gratuite et ne change pas tes capacités.'), b); liste.scrollTop = defil;
  } else {
    const bloc = (titre, classe, choix, cle, peindre) => {
      const g = Object.assign(document.createElement('div'), { className: classe });
      for (const v of choix) {
        const b = document.createElement('button');
        peindre(b, v); b.setAttribute('aria-pressed', p.corps[cle] === v);
        b.onclick = () => { p.corps[cle] = v; Son.jouer('pose'); majEditeur(); };
        g.append(b);
      }
      return [Object.assign(document.createElement('h3'), { textContent: titre }), g];
    };
    const pastille = (b, v) => { b.style.background = v; b.setAttribute('aria-label', `Couleur ${v}`); };
    const defil = liste.scrollTop;
    liste.replaceChildren(...bloc('Corps', 'couleurs', COULEURS, 'c1', pastille), ...bloc('Motif et membres', 'couleurs', COULEURS2, 'c2', pastille),
      ...bloc('Motif', 'grille motifs', S.MOTIFS, 'motif', (b, v) => { b.textContent = NOMS_MOTIFS[v]; }));
    liste.scrollTop = defil;
  }
}

function cartePiece(id, q) {
  const b = document.createElement('button');
  b.className = 'piece';
  if (!partie.debloque.includes(id)) {
    b.classList.add('secret'); b.innerHTML = '<b>?</b>À trouver';
    b.onclick = () => info('Cherche les coquilles dorées, ou bats une espèce qui porte cette pièce.');
    return b;
  }
  let k = surTerre() ? terre.outils.vignette(S.P2(id)) : null;
  if (!k) { k = Object.assign(document.createElement('canvas'), { width: 156, height: 138 }); D.vignette(k.getContext('2d'), id, 78, S.estOeil(id) ? 76 : id === 'flagelle' ? 84 : 96, id === 'flagelle' ? 62 : 88, partie.corps.c1, partie.corps.c2); }
  const cout = S.prix(partie, id), { non } = S.acheter({ ...partie, corps: structuredClone(partie.corps) }, { id }, ed.choisie), prix = document.createElement('small'); // achat pour de faux : est-ce possible ?
  prix.innerHTML = non === 'deja' ? 'en place' : cout ? `<i class="helice"></i> ${cout}` : 'gratuit'; b.append(k, q.nom, prix);
  if (non === 'deja') b.setAttribute('aria-pressed', true); else if (non) b.classList.add('cher');
  b.onpointerdown = e => edPrendre(e, { id, x: e.clientX, y: e.clientY });
  b.onclick = () => { if (ed.glisse) { ed.glisse = false; return; } if (ajouter(id)) { Son.jouer('pose'); majEditeur(); } };
  return b;
}

const borne = (v, a, b) => Math.max(a, Math.min(b, v));
/** Place autorisée sur la terre ferme : les yeux restent sur la tête ; la bouche et les pattes ont leur place, donnée par la silhouette. */
function poserEn(q, u, v) {
  if (S.estBouche(q.id) || S.estPatte(q.id)) return; if (S.estOeil(q.id)) { q.u = borne(u, 4.6, 5.3); q.v = borne(v, -0.85, 0.2); } else { q.u = borne(u, -0.4, 6.4); q.v = borne(v, -1.1, 1.1); }
}
const REFUS = { place: () => 'Plus de place : retire une pièce, ou grandis.', adn: r => `Il te manque ${r.manque} ADN.`, deja: () => 'C’est déjà ce qu’elle porte.' };
function ajouter(id) {
  const q = S.pieces(partie)[id], p = partie, genre = S.estOeil(id) ? S.estOeil : i => !S.estOeil(i) && !S.estPatte(i);
  let neuve = null;
  if (surTerre()) for (const d of [0, 0.9, -0.9, 0.5, -0.5, 1.4, -1.4, 1.9]) { const n = S.P2(id); poserEn(n, n.u + d, n.v); neuve ??= n; if (!p.corps.pieces.some(o => genre(o.id) && !S.estBouche(o.id) && Math.hypot(o.u - n.u, (o.v - n.v) * 0.8) < 0.4)) { neuve = n; break; } }
  else { let a = q.a; for (const d of [0, 0.45, -0.45, 0.9, -0.9, 1.35, -1.35, 1.8]) { const n = q.a + d; if (n >= 0 && n <= Math.PI && !p.corps.pieces.some(o => S.estOeil(o.id) === S.estOeil(id) && Math.abs(S.angleReel(o) - n) < 0.32)) { a = n; break; } } neuve = { id, a, r: 0.55 }; }
  const r = S.acheter(p, neuve, ed.choisie); if (r.non) { Son.jouer('bloque'); info(REFUS[r.non](r)); return false; }
  ed.choisie = r.i;
  info(`${q.nom} : ${q.txt.toLowerCase()}.`);
  return true;
}
function oter(i) {
  const { nom } = S.pieces(partie)[partie.corps.pieces[i].id]; if (!S.retirer(partie, i)) return;
  ed.choisie = -1; Son.jouer('ote'); info(`${nom} : ADN remboursé.`); majEditeur();
}
$('ed-oter').onclick = () => { if (ed.choisie >= 0) oter(ed.choisie); };
$('ed-allure').onclick = () => { const q = partie.corps.pieces[ed.choisie], l = S.STYLES[q?.id]; if (!l) return; q.s = l[(l.indexOf(q.s) + 1) % l.length]; Son.jouer('pose'); majEditeur(); };

const SUR_TERRE = [[6, 1, 0], [5, 0, -1], [3, 0.8, 0.6], [2, -0.3, 1], [0, -1, 0], [4, -1, -0.2]]; // réglage de forme → point du dos, et côté où le tirer
const poignees = s => (surTerre() ? SUR_TERRE.map(([k, dx, dy], i) => { const q = s.dos[k]; return { i, x: q.x + dx * q.r, y: q.y + dy * q.r, cx: q.x, cy: q.y }; }) : [0, 1, 2, 3, 4].flatMap(i => (i % 4 ? [1, -1] : [1]).map(k => {
  const a = HAUT + k * i * Math.PI / 4, R = s.r * partie.corps.forme[i] + s.r * 0.32;
  return { i, x: s.x + Math.cos(a) * R, y: s.y + Math.sin(a) * R, cx: s.x, cy: s.y };
})));

const reperes = s => (surTerre() ? s.pieces.slice(0, partie.corps.pieces.length) : D.reperes(partie.corps, s.x, s.y, s.r, HAUT));
/** Un seul doigt à la fois tient une carte ou une pièce : le dernier posé. Les autres contacts ne la font pas bouger. */
const edPrendre = (e, carte) => Object.assign(ed, { doigt: e.pointerId, prise: null, carte }), edTient = e => (ed.prise || ed.carte) && ed.doigt === e.pointerId;
function edAppui(e) {
  edPrendre(e, null);
  const s = scene(), proche = (l, max) => l.map(q => ({ ...q, d: Math.hypot(q.x - e.clientX, q.y - e.clientY) })).filter(q => q.d < max).sort((a, b) => a.d - b.d)[0];
  if (ed.onglet === 'forme') { const q = proche(poignees(s), 40); if (q) ed.prise = { poignee: q.i, cx: q.cx, cy: q.cy, f: partie.corps.forme[q.i], d: Math.max(8, Math.hypot(e.clientX - q.cx, e.clientY - q.cy)) }; return; }
  const q = proche(reperes(s), Math.max(28, s.r * 0.45));
  ed.choisie = q ? q.i : -1;
  if (q) {
    const P = S.pieces(partie)[partie.corps.pieces[q.i].id], libre = S.retirable(partie, q.i); Son.jouer('clic'); if (libre) ed.prise = { piece: q.i };
    info(`${P.nom} : ${P.txt.toLowerCase()}. ${libre ? 'Glisse-la dehors pour la retirer.' : 'Touche une autre carte pour changer.'}`);
  }
  majEditeur();
}
function edBouge(e) {
  if (ed.carte && !ed.prise) { // on tire une carte hors de la liste
    if (e.clientX - ed.carte.x < 14) return;
    const { id } = ed.carte;
    ed.carte = null; ed.glisse = true;
    if (!ajouter(id)) return;
    if (surTerre() && (S.estBouche(id) || S.estPatte(id))) { Son.jouer('pose'); majEditeur(); return; } // elle se met toute seule à sa place
    ed.prise = { piece: ed.choisie };
  }
  if (!ed.prise) return;
  const s = scene(), dx = e.clientX - s.x, dy = e.clientY - s.y, d = Math.hypot(dx, dy), sol = surTerre(), P = ed.prise;
  if (P.poignee !== undefined) { partie.corps.forme[P.poignee] = borne(sol ? P.f * Math.hypot(e.clientX - P.cx, e.clientY - P.cy) / P.d : (d - s.r * 0.32) / s.r, 0.7, 1.4); ed.brouillon = sol; return; }
  const q = partie.corps.pieces[P.piece], avant = P.dehors; P.x = e.clientX; P.y = e.clientY;
  if (sol) { const ou = s.place(P.x, P.y); P.dehors = ou.d > (S.estPatte(q.id) ? 125 : 62); if (!P.dehors) { poserEn(q, ou.u, ou.v); terre.glisser(P.piece); } ed.brouillon ||= P.dehors !== avant || q.id === 'carapace'; return; }
  const a = Math.abs(S.ecartAngle(Math.atan2(dy, dx) - HAUT)), bord = s.r * S.rayonForme(partie.corps.forme, a);
  q.a = borne(a, 0, Math.PI); q.r = borne(d / bord, 0.2, 0.85); P.dehors = d > s.r * 2.1;
}
function edLache(annule) {
  ed.carte = null;
  if (annule && ed.glisse) ed.glisse = false;
  setTimeout(() => { ed.glisse = false; }, 60);
  const q = ed.prise;
  ed.prise = null; ed.vu = ''; // fini de tirer : la créature est repeinte avec soin
  if (!q) return; if (q.poignee !== undefined) { majEditeur(); return; }
  if (q.dehors) oter(q.piece); else { Son.jouer('pose'); majEditeur(); }
}

function dessinerEditeur(dt) {
  const s = scene(), dehors = ed.prise?.dehors, regard = ed.prise?.x ? { x: ed.prise.x - s.x, y: ed.prise.y - s.y } : null;
  if (surTerre()) { if (ed.brouillon) { ed.brouillon = false; terre.habiller(true, dehors ? ed.prise.piece : -1); } ed.reperes = terre.editer(dt, $('ed-zone').getBoundingClientRect(), regard); Object.assign(s, ed.reperes); }
  else {
    fond(0, t * 12, 1, partie.niveau); D.halo(c, s.x, s.y, s.r * 3.2, 0.3);
    D.dessinerBete(c, partie.corps, s.x, s.y, s.r, t * 0.8, { fin: true, dir: HAUT, humeur: 'normal', regard: regard ?? { x: Math.sin(t * 0.7) * 0.6, y: -0.6 }, cligne: cligne(2), efface: dehors ? ed.prise.piece : -1 });
  }
  if (ed.onglet === 'forme') for (const q of poignees(s)) { c.beginPath(); c.arc(q.x, q.y, 10, 0, 7); c.fillStyle = '#ffd257'; c.fill(); c.lineWidth = 3; c.strokeStyle = D.ENCRE; c.stroke(); }
  else if (ed.choisie >= 0 && !dehors) for (const q of reperes(s)) if (q.i === ed.choisie) { c.setLineDash([5, 5]); c.lineDashOffset = -t * 12; c.beginPath(); c.arc(q.x, q.y, s.r * 0.4, 0, 7); c.lineWidth = 2.5; c.strokeStyle = '#fff'; c.stroke(); c.setLineDash([]); }
  if (dehors) { const { x, y, piece } = ed.prise; if (surTerre()) c.drawImage(terre.outils.vignette(partie.corps.pieces[piece]), x - 34, y - 34, 68, 68); c.font = '800 15px ui-rounded, system-ui'; c.textAlign = 'center'; c.fillStyle = '#fff'; c.strokeStyle = D.ENCRE; c.lineWidth = 4; c.lineJoin = 'round'; c.strokeText('Lâche pour retirer', x, y - 44); c.fillText('Lâche pour retirer', x, y - 44); }
}

// ───────────── Fin de la phase ─────────────
/** La bête file vers la lumière et crève la surface ; la suite se passe sur la plage. */
function percer(dt) {
  const j = monde.joueur, U = monde.U, k = tCinema += dt;
  j.vy = -U * (8 + 9 * k); j.vx *= 1 - 3 * dt; j.x += j.vx * dt; j.y += j.vy * dt; j.ph += dt * 1.8; j.dir += Math.atan2(Math.sin(HAUT - j.dir), Math.cos(HAUT - j.dir)) * Math.min(1, dt * 9); j.bouche = 1;
  cam.x += (j.x - cam.x) * Math.min(1, dt * 6); cam.y += (j.y + U - cam.y) * Math.min(1, dt * 6);
  if (Math.random() < dt * 40) particules.push({ x: j.x + (Math.random() - 0.5) * U, y: j.y + U, vx: 0, vy: 2 * U, r: U * (0.08 + Math.random() * 0.16), coul: '#dff8ff', t: 0.8 });
  particulesAvancent(dt); dessinerMonde();
  c.fillStyle = `rgba(255,253,240,${Math.min(1, Math.max(0, (k - 0.75) / 0.6))})`; c.fillRect(0, 0, L, H);
  if (k > 1.45) debarquer();
}
function ecranFin() {
  const p = partie, h = S.HERITAGE[S.styleDominant(p)], kills = Object.values(p.tues).reduce((a, b) => a + b, 0), min = Math.max(1, Math.round(p.temps / 60));
  $('fin-titre').textContent = `${p.nom} sort de l’eau !`;
  const l = [`${p.generation} génération${p.generation > 1 ? 's' : ''}, ${min} minute${min > 1 ? 's' : ''} de nage, ${kills} adversaire${kills > 1 ? 's' : ''} vaincu${kills > 1 ? 's' : ''}, ${p.morts} mort${p.morts > 1 ? 's' : ''}.`,
    `Ton style : ${h.titre.toLowerCase()}. Tu gagnes le pouvoir « ${h.pouvoir} ». ${h.txt}`, 'Ce qui servait à nager est resté sur la plage. À toi de lui faire un vrai corps de terre !'];
  $('fin-texte').replaceChildren(...paragraphes(l));
  aller('fin');
}

// ───────────── La terre ferme a son propre écran ─────────────
const terre = ecranTerre({
  $, c, toile, marges, insec, aller, sauver, exporter, annoncer, taire, conseil, coeurs, ouvrirEditeur, ecranMort, montrerChant,
  get monde() { return monde; }, set monde(m) { monde = m; }, get partie() { return partie; }, get t() { return t; },
  expression: () => expression?.[0] ?? null, humeur: (h, s) => { expression = [h, s]; }, bondir: () => { bondVoulu = 0.2; }, get nettete() { return nettete; }, sansJoy: joy.vider, arriver: ecranFin,
  impossible: () => { alert('Ce téléphone ne sait pas afficher la terre ferme. Essaie avec un navigateur plus récent : ta partie est gardée.'); monde = null; aller('titre'); },
});

// ───────────── Boucle ─────────────
// Si l'appareil peine, on baisse un peu la netteté ; si ça n'aide pas (économie d'énergie : 30 images par seconde), on la remet.
let nettete = 1, images = 0, lenteur = 0, essai = 0;
function mesurer(dt) {
  if (essai < 0) return; images++; lenteur += dt; if (images < 90) return;
  const m = lenteur / images; images = lenteur = 0;
  if (essai && m > essai * 0.93) { nettete += 0.2; essai = -1; taille(); return; }
  essai = 0; if (m > 0.0195 && nettete > 0.5) { essai = m; nettete -= 0.2; taille(); }
}
function taille() {
  const d = Math.min(2, devicePixelRatio || 1) * nettete;
  L = innerWidth; H = innerHeight;
  toile.width = L * d; toile.height = H * d; c.setTransform(d, 0, 0, d, 0, 0);
  marges.x = Math.max(0, parseFloat(getComputedStyle($('hautgauche')).left) - 12) || 0; merVue = false; terre.taille(L, H);
}
addEventListener('resize', () => { taille(); setTimeout(taille, 300); }); taille(); // iOS annonce parfois la bonne taille en retard
debout.addEventListener('change', () => { if (debout.matches && etat === 'jeu') aller('pause'); });

function avancerJeu(dt) {
  const sol = surTerre(), e = sol ? terre.entree(entree()) : entree();
  regles().pas(monde, dt, e);
  if (monde.joueur.tCharge || monde.duel) bondVoulu = 0;
  for (const ev of regles().gerer(monde)) (sol ? terre.R : REACTIONS)[ev.t]?.(ev);
}

function particulesAvancent(dt) {
  for (const p of particules) { p.t -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= 1 - 2.5 * dt; p.vy *= 1 - 2.5 * dt; }
  particules = particules.filter(p => p.t > 0);
}

let avant = performance.now();
function image(maintenant) {
  requestAnimationFrame(image);
  let dt = Math.min(0.05, (maintenant - avant) / 1000);
  avant = maintenant; t += dt;
  if (debout.matches) return;
  if (etat === 'jeu') {
    mesurer(dt); const sol = surTerre(), d = sol ? terre.rythme(dt) : dt, n = Math.ceil(d / 0.018); bondVoulu -= dt; zapVoulu -= dt; chantVoulu -= dt;
    for (let i = 0; i < n && etat === 'jeu'; i++) avancerJeu(d / n);
    if (expression && (expression[1] -= dt) <= 0) expression = null;
    if ((tSauve += dt) > 8) { tSauve = 0; sauver(); }
    if (monde?.mort && (tMort += dt) > 1.1) aller('mort');
    if (!sol) {
      particulesAvancent(dt);
      if (monde.danse && Math.random() < dt * 12) particules.push({ x: monde.centre.x + (Math.random() - 0.5) * 3 * monde.U, y: monde.centre.y, vx: 0, vy: -3 * monde.U, coeur: true, r: monde.U * (0.2 + Math.random() * 0.2), coul: '#ff6f9d', t: 1.1 });
      secousse = Math.max(0, secousse - dt * 4);
      const j = monde.joueur, k = 1 - Math.exp(-5 * dt), kz = 1 - Math.exp(-1.8 * dt);
      cam.x += (j.x + j.vx * 0.12 - cam.x) * k; cam.y += (j.y + j.vy * 0.12 - cam.y) * k;
      cam.z += (zoomVoulu() - cam.z) * kz; cam.n += (partie.niveau - cam.n) * kz;
    }
    if (etat === 'jeu') { if (sol) { terre.conseils(); terre.hud(); } else { conseils(); hud(); } defiler(); }
  }
  if (surTerre() && !['titre', 'choix', 'editeur'].includes(etat)) { merVue = false; terre.dessiner(dt, etat === 'jeu'); dessinerManche(); }
  else if (etat === 'jeu' || etat === 'pause' || etat === 'mort') dessinerMonde();
  else if (etat === 'editeur') dessinerEditeur(dt);
  else if (etat === 'cinema') percer(dt);
  else {
    fond(t * 60, 0, 1, etat === 'titre' ? 3.4 : 2.6);
    if (etat === 'choix' && choix.social === 'bande') for (const [i, x, y] of [[1, 0.1, 0.2], [2, 0.33, 0.17], [3, 0.12, 0.82], [4, 0.33, 0.84]])
      D.dessinerBete(c, choix.corps, L * x, H * y + Math.sin(t * 1.4 + i) * 5, H * 0.075, t + i, { dir: Math.sin(t * 0.8 + i) * 0.15, humeur: 'normal', cligne: cligne(i), regard: { x: 1, y: 0 } });
    if (etat === 'choix') D.dessinerBete(c, choix.corps, L * 0.2, H * 0.5, H * (choix.social === 'bande' ? 0.12 : 0.15), t, { dir: Math.sin(t * 0.8) * 0.12, humeur: 'normal', cligne: cligne(1), regard: { x: 1, y: Math.sin(t) * 0.4 } });
    else for (const [i, x, y, r, dir] of [[2, 0.12, 0.62, 0.1, 0.2], [12, 0.88, 0.6, 0.12, Math.PI + 0.25], [4, 0.95, 0.2, 0.06, Math.PI - 0.3], [0, 0.07, 0.24, 0.045, 0.3], [8, 0.5, 0.45, 0.125, 0]])
      D.dessinerBete(c, i === 8 ? titreCorps : S.ESPECES[i].corps, L * x, H * y + Math.sin(t * 1.2 + i) * 7, H * r, t + i, { dir: dir + Math.sin(t * 0.7 + i) * 0.1, humeur: i === 8 ? 'content' : 'normal', cligne: cligne(i), regard: { x: Math.cos(dir), y: Math.sin(t * 0.5) * 0.6 } });
  }
}
const titreCorps = { ...S.nouvellePartie('', 'viande').corps, pieces: [{ id: 'ventouse', a: 0, r: 0.5 }, { id: 'grandsyeux', a: 0.62, r: 0.55 }, { id: 'flagelle', a: Math.PI, r: 1 }, { id: 'cils', a: 1.9, r: 1 }, { id: 'carapace', a: 2.6, r: 1 }] };
aller('titre');
requestAnimationFrame(image);

// Accès pour les essais automatiques et le dépannage
window.petitBond = { get monde() { return monde; }, get partie() { return partie; }, get etat() { return etat; }, S, T };
