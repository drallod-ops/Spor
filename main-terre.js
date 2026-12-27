// Terre ferme : affichage, boutons et réactions. « o » apporte les outils communs de main.js.
import * as S from './sim.js';
import * as T from './terre.js';
import * as D from './dessin-terre.js';
import * as Son from './son.js';
import { ENCRE } from './dessin.js';

const { K } = D, { sin, cos, max, min, abs } = Math;
const POLICE = 'ui-rounded, system-ui';

export function ecranTerre(o) {
  const { $, c } = o, tactile = matchMedia('(pointer: coarse)').matches;
  let hudVu = '', boutonsVus = '', regionVue = '', rayonBruit = 0, resultat = null;
  const voulu = { action: null, geste: null, tap: false, fuir: false };
  const ecran = (e, h = 1) => [e.x, e.y * K - h]; // position dans le repère dessiné
  const visible = e => o.vu({ x: e.x, y: e.y * K });

  // ───────────── Commandes ─────────────
  document.querySelectorAll('#gestes button').forEach(b => {
    const g = +b.dataset.geste, k = b.querySelector('canvas').getContext('2d');
    b.style.background = D.COUL_GESTES[g]; D.symbole(k, g, 44, 44, 40);
    b.addEventListener('pointerdown', () => { Son.reveiller(); voulu.geste = g; });
    b.onclick = e => { if (!e.detail) voulu.geste = g; }; // clavier et lecteurs d'écran
  });
  function touche(code) {
    if (['Digit1', 'Digit2', 'Digit3'].includes(code)) { const i = +code[5] - 1; if (o.monde.imite) voulu.geste = i; else voulu.action = T.actions(o.monde)[i]?.id ?? null; }
    if (code === 'Escape' && (o.monde.duel || o.monde.imite)) { voulu.fuir = true; return true; }
    return false;
  }
  function entree(e) {
    const r = { ...e, ...voulu, tap: voulu.tap || (o.monde.duel && e.bond) };
    Object.assign(voulu, { action: null, geste: null, tap: false, fuir: false });
    return r;
  }

  // ───────────── Réactions ─────────────
  const R = {
    miam(e) { const [x, y] = ecran(e, 0.6); if (!e.allie) Son.jouer(e.type === 'viande' || e.n > 1 ? 'gobe' : 'miam'); o.eclat(x, y, { baie: '#ff5d8f', fruit: '#ff9a3d', viande: '#ffb3a0' }[e.type], 3, 2, 0.09); if (e.n > 1) o.texte(x, y - 0.5, `+${e.n}`, '#ffd257'); },
    soin() { const [x, y] = ecran(o.monde.joueur, 2.6); Son.jouer('soin'); o.texte(x, y, '♥', '#ff8f9b'); },
    bond(e) { Son.jouer('bond'); o.eclat(...ecran(e, 0.1), '#e9d893', 8, 2.2, 0.13); },
    repere(e) {
      if (visible(e.b)) Son.jouer('alerte');
      if (e.cible.role === 'petit') o.conseil('t-petit', 'Un rôdeur vise ton petit ! Interpose-toi ou donne l’ordre d’attaquer.');
      else if (e.b.role === 'garde') o.conseil('t-garde', T.arme(o.monde) ? 'Le gardien arrive ! Charge-le avec un bond, ou sème-le.' : 'Le gardien arrive ! File te cacher dans les hautes herbes.');
      else o.conseil('t-chasseur', `Un ${e.b.esp.nom} t’a repéré ! Les hautes herbes cachent bien.`);
    },
    seme(e) { if (visible(e)) o.texte(...ecran(o.monde.joueur, 3), 'Semé !', '#ffd257'); },
    duel(e) {
      Son.jouer('alerte'); resultat = null; o.sansJoy();
      if (e.zap) { Son.jouer('zap'); o.texte(...ecran(e.b, 3), 'Zap !', '#ffe45c'); }
      else if (e.surprise) o.texte(...ecran(e.b, 3), 'Surprise !', '#ffd257');
      if (e.renfort) o.conseil('t-troupeau', 'Son troupeau le défend. Un animal isolé est bien plus facile.', true);
      if (!T.arme(o.monde)) o.conseil('t-sansarme', 'Sans arme, tu ne peux qu’esquiver. Tiens bon : après trois esquives, il se lassera.', true);
      o.conseil('t-duel', `Duel ! ${tactile ? 'Touche l’écran' : 'Appuie sur Espace'} quand les deux cercles se rejoignent.`, true);
    },
    coup(e) { resultat = [e.res === 'parfait' ? 'Parfait !' : e.res === 'bien' ? 'Touché !' : 'Raté…', e.res]; if (e.res === 'rate') return Son.jouer('rate'); Son.jouer(e.res === 'parfait' ? 'parfait' : 'touche'); Son.jouer('frappe'); o.eclat(...ecran(e, 1.2), e.c, e.res === 'parfait' ? 16 : 8, 4, 0.13); if (e.res === 'parfait') o.secouer(0.5); },
    esquive(e) { resultat = [e.res === 'parfait' ? 'Esquive parfaite !' : 'Esquivé !', e.res]; Son.jouer(e.res === 'parfait' ? 'parfait' : 'bond'); },
    riposte(e) { if (e.poison) Son.jouer('pouet'); o.eclat(...ecran(e, 1.2), e.poison ? '#c4ee5a' : e.c, 8, 3, 0.13); },
    bloque() { resultat = ['Bloqué !', 'bien']; Son.jouer('bloque'); },
    mal(e) { resultat = ['Aïe !', 'rate']; Son.jouer('mal'); o.secouer(1); navigator.vibrate?.(40); o.eclat(...ecran(e, 1.2), '#ff6f7d', 9, 4, 0.12); },
    echappe(e) { resultat = ['Échappé !', 'rate']; Son.jouer('rate'); o.annoncer(`Le ${e.nom} s’est échappé.`); },
    abandon() { Son.jouer('bond'); },
    lasse(e) { Son.jouer('soin'); o.annoncer(`Le ${e.nom} en a assez : il s’en va.`); },
    touche(e) { if (visible(e)) { Son.jouer('touche'); o.eclat(...ecran(e, 0.8), e.c, 5, 3, 0.1); } },
    chasse(e) { Son.jouer('pop'); o.texte(...ecran(e, 1.6), 'Ouste !', '#ffd257'); },
    gagne(e) {
      const [x, y] = ecran(e, 1); Son.jouer('pop'); o.eclat(x, y, e.c, 16, 5, 0.16); o.texte(x, y - 1, `+${e.n}`, '#ffd257'); o.humeur('content', 1.5);
      if (e.role === 'garde') o.annoncer('Le gardien boude et s’en va : ses fruits sont à toi !', true);
      if (o.monde.st.viande && e.role !== 'garde') o.conseil('t-carcasse', 'Reste près de la viande pour manger. Des voleurs vont l’avoir sentie…');
    },
    voleur(e) { if (visible(e.b)) Son.jouer('alerte'); o.conseil('t-voleur', 'Une Chipouille vient voler ta viande ! Un bond dessus suffit à la chasser.'); },
    geste(e) { Son.jouer(`geste${e.g}`); o.particule({ x: e.x, y: e.y * K - 3.6, vx: 0, vy: -0.8, geste: e.g, t: 0.75 }); },
    encore() { Son.jouer('soin'); },
    pardon(e) { Son.jouer('bloque'); o.texte(...ecran(e, 3), 'Tes plumes l’amusent : réessaie !', '#ffd257'); },
    faux(e) { Son.jouer('rate'); o.texte(...ecran(e, 3), 'Hein ?', '#fff'); o.annoncer('Raté : attends un peu avant de réessayer.'); },
    ami(e) {
      Son.jouer('trouve'); const [x, y] = ecran(e, 2); for (let i = 0; i < 6; i++) o.particule({ x: x + (Math.random() - 0.5) * 2, y, vx: 0, vy: -2, coeur: true, r: 0.25, coul: '#ff6f9d', t: 1.2 }); o.texte(x, y - 1, `+${e.n}`, '#ffd257'); o.humeur('content', 2);
      o.annoncer(e.role === 'peuple' ? (e.amis >= T.POUR_LE_CHEF ? 'Trois Toupis sont tes amis : le Grand Toupi veut te voir !' : `Un Toupi est ton ami. Encore ${T.POUR_LE_CHEF - e.amis} pour intéresser leur chef.`) : e.role === 'garde' ? 'Le Ronchonours te laisse ses fruits !' : `Le ${e.nom} te suit partout, maintenant.`, true);
    },
    soumis(e) { Son.jouer('trouve'); o.humeur('content', 1.5); o.annoncer(e.n >= T.POUR_LE_CHEF ? 'Trois Toupis vaincus : le Grand Toupi accepte ton défi !' : `Un Toupi s’incline. Encore ${T.POUR_LE_CHEF - e.n} avant de défier leur chef.`, true); },
    region() { o.sauver(); Son.jouer('niveau'); o.fete(); setTimeout(o.finRegion, 2600); },
    niveau(e) { Son.jouer('niveau'); Son.ambiance(e.n); o.humeur('content', 2); o.fete(); o.annoncer(`Ton cerveau grossit : ${T.NIVEAUX2[e.n - 1].toLowerCase()} !`, true); if (e.n === T.NIVEAU_PEUPLE) o.annoncer('Les Toupis te trouvent enfin intéressant : suis le drapeau.'); if (e.n === T.NIVEAU_CHEF) o.annoncer('Le Grand Toupi te prend au sérieux.'); o.sauver(); },
    secoue(e) { Son.jouer('secoue'); e.a.secoue = 0.5; },
    dodo() { Son.jouer('dodo'); },
    reveil() { Son.jouer('soin'); o.annoncer('Bien dormi : tous tes cœurs sont revenus.'); o.sauver(); },
    nid(e) { Son.jouer('pose'); o.eclat(...ecran(e, 0.2), '#a9824f', 12, 3, 0.15); o.annoncer('Nouvelle tanière ! Tu repartiras d’ici.'); o.sauver(); },
    ordre(e) { Son.jouer('releve'); o.texte(...ecran(o.monde.joueur, 3), 'Attaque !', '#ffb3a8'); }, suivre() { Son.jouer('chant'); o.texte(...ecran(o.monde.joueur, 3), 'Suis-moi !', '#8fd8ff'); },
    cri(e) { Son.jouer('cri'); o.secouer(0.6); const [x, y] = ecran(e, 1); for (const k of [0.5, 0.8, 1.1]) o.particule({ x, y, vx: 0, vy: 0, onde: 9 * k, coul: '#ffd257', t: 0.8 }); },
    chant(e) { Son.jouer('chant'); const [x, y] = ecran(e, 1); for (const k of [0.45, 0.75, 1.1]) o.particule({ x, y, vx: 0, vy: 0, onde: 11 * k, coul: '#ffb3d1', t: 1.1 }); o.conseil('t-chant', 'Quelqu’un a répondu ! Suis le cœur, mais attention aux rôdeurs sur la route.'); },
    danse() { Son.jouer('danse'); o.humeur('content', 3); o.sansJoy(); }, ponte() { o.ouvrirEditeur(); },
    petit() { o.conseil('t-naissance', 'Un petit est né ! Protège-le : il deviendra un compagnon.'); },
    grandit(e) { Son.jouer('niveau'); o.texte(...ecran(e, 2), 'Grand !', '#ffd257'); o.annoncer('Ton petit a grandi : il rejoint la bande !', true); },
    compagnon(e) { Son.jouer('mal'); o.eclat(...ecran(e, 0.7), e.c, 12, 4, 0.14); o.annoncer(e.petit ? 'Ton petit s’est fait croquer…' : e.reste ? 'Un compagnon est tombé.' : 'Tu es seul, maintenant : ponds pour repeupler la bande !'); },
    releve(e) { Son.jouer('releve'); o.secouer(1); o.annoncer(e.reste ? `Un compagnon prend la relève. Il en reste ${e.reste}.` : 'Un compagnon prend la relève. C’était le dernier !'); },
    coquille() { o.conseil('t-coquille', 'Une coquille dorée brille dans des hautes herbes, quelque part…'); },
    trouve(e) { Son.jouer('trouve'); o.eclat(...ecran(e, 0.5), '#ffd257', 18, 5, 0.14); o.annoncer(`Nouvelle pièce : ${S.PIECES2[e.id].nom} !`, true); o.sauver(); },
    recupere(e) { Son.jouer('trouve'); o.annoncer(e.remise ? `${S.PIECES2[e.id].nom} : récupérée !` : `${S.PIECES2[e.id].nom} récupérée, changée en ADN.`); o.sauver(); },
    mort(e) {
      Son.jouer('mort'); o.secouer(1.5); o.eclat(...ecran(e, 1), e.c, 26, 6, 0.2);
      const l = [e.par ? `Un ${e.par} a eu raison de ${o.partie.nom}.` : `${o.partie.nom} a trop pris de coups.`];
      if (e.adn) l.push(`ADN perdu : ${e.adn}.`);
      if (e.laissee) l.push(`Ta pièce « ${S.PIECES2[e.laissee].nom} » est restée là-bas. Suis la flèche rose pour la reprendre, sans mourir avant.`);
      l.push(`${o.partie.social === 'bande' ? 'Deux cousins reprennent' : 'Un cousin reprend'} l’aventure depuis ta tanière.`);
      if (e.oubliee) l.push(`« ${S.PIECES2[e.oubliee].nom} », laissée la fois d’avant, est perdue.`);
      o.ecranMort(l);
    },
  };

  function conseils() {
    const p = o.partie, m = o.monde, s = p.terre.temps, j = m.joueur, acts = T.actions(m), a = id => acts.some(q => q.id === id);
    if (m.duel || m.imite) { $('b-chant').hidden = true; return; }
    o.conseil('t-marcher', 'La terre ferme, enfin ! Marche comme tu nageais.');
    if (s > 5) o.conseil('t-manger', m.st.plantes ? 'Reste près d’un buisson pour manger ses baies, et secoue les arbres.' : 'Suis les empreintes : elles mènent aux troupeaux.');
    if (s > 16 && m.st.viande) o.conseil('t-traque', 'Ils t’entendent dans le cercle. Approche doucement, vise un traînard, puis bondis dessus.');
    if (s > 26) o.conseil('t-herbes', p.social === 'solo' ? 'Avance lentement dans les hautes herbes : invisible, et ta première attaque compte triple.' : 'Avance lentement dans les hautes herbes : on ne te voit plus.');
    if (a('dormir') && s > 20) o.conseil('t-dormir', 'Ta tanière : dors ici pour retrouver tous tes cœurs.');
    if (a('nicher')) o.conseil('t-nicher', 'Un bon coin secret : tu peux y installer ta tanière.');
    if (a('imiter')) o.conseil('t-imiter', 'Tu peux imiter cette bête pour t’en faire une amie.');
    if (a('ordre')) o.conseil('t-ordre', 'Donne l’ordre d’attaquer : ta bande s’en charge.');
    if (p.terre.heritage === 'chasseur' && s > 34) o.conseil('t-cri', 'Ton cri terrible fait fuir les plus faibles : bouton Cri.');
    if (m.arbres.some(q => q.geant && Math.hypot(q.x - j.x, q.y - j.y) < 12)) o.conseil('t-geant', 'Un arbre géant, plein de fruits… et son gardien. Bats-le, charme-le, ou agis caché dans l’herbe.');
    if (Math.hypot(j.x - T.VILLAGE.x, j.y - T.VILLAGE.y) < 14) {
      if (p.terre.niveau < T.NIVEAU_PEUPLE) o.conseil('t-jeune', `Les Toupis t’ignorent. Reviens quand tu seras « ${T.NIVEAUX2[T.NIVEAU_PEUPLE - 1].toLowerCase()} ».`);
      else o.conseil('t-village', T.arme(m) ? 'Le village des Toupis. Imite-les pour t’allier, ou défie-les pour dominer.' : 'Le village des Toupis. Imite-les pour devenir leur alliée.');
    }
    const chant = T.peutChanter(m);
    if (chant) o.conseil('t-evoluer', 'Assez d’ADN pour évoluer ! Chante pour trouver un partenaire.');
    $('b-chant').hidden = !chant;
  }

  function hud() {
    const m = o.monde, p = o.partie, q = p.terre, j = m.joueur, k = min(1, q.croissance / T.SEUILS2[q.niveau - 1]);
    const cle = [Math.ceil(j.pv), j.pvMax, p.adn, q.niveau, k, p.bande, q.petits, p.corps.c1, q.heritage].join();
    if (cle !== hudVu) {
      hudVu = cle;
      o.coeurs(j.pv, j.pvMax); $('adn-n').textContent = p.adn;
      $('bande').hidden = p.social !== 'bande';
      $('bande').innerHTML = Array.from({ length: T.tailleBande(p) }, (_, i) => `<i style="${i < p.bande ? `background:${p.corps.c1}` : i < p.bande + q.petits ? `background:${p.corps.c1};scale:.6` : ''}"></i>`).join('');
      $('bande').setAttribute('aria-label', `${p.bande} compagnon${p.bande > 1 ? 's' : ''}, ${q.petits} petit${q.petits > 1 ? 's' : ''}`);
      $('jauge').innerHTML = T.SEUILS2.map((_, i) => `<i style="--k:${i + 1 < q.niveau ? 1 : i + 1 === q.niveau ? k : 0}"></i>`).join('');
      $('taille').textContent = `${p.nom}, ${T.NIVEAUX2[q.niveau - 1].toLowerCase()}`;
      $('b-zap').hidden = q.heritage !== 'chasseur'; $('b-zap').textContent = 'Cri';
    }
    const reg = q.issue ? `Toupis : ${q.issue === 'allie' ? 'alliés' : 'dominés'}` : q.niveau < T.NIVEAU_PEUPLE ? '' : `Toupis : ${q.amis} ami${q.amis > 1 ? 's' : ''}${T.arme(m) || q.vaincus ? `, ${q.vaincus} vaincu${q.vaincus > 1 ? 's' : ''}` : ''} sur ${T.POUR_LE_CHEF}`;
    if (reg !== regionVue) { regionVue = reg; $('region').textContent = reg; $('region').hidden = !reg; }
    const l = m.duel || m.imite ? [{ id: 'fuir', txt: m.duel ? 'Fuir' : 'Laisser' }] : T.actions(m), cb = l.map(a => a.id + a.txt).join();
    if (cb !== boutonsVus) {
      boutonsVus = cb;
      $('contexte').replaceChildren(...l.map(a => {
        const b = Object.assign(document.createElement('button'), { textContent: a.txt.replace(' !', '\u00a0!'), className: a.id }), agir = () => { Son.reveiller(); if (a.id === 'fuir') voulu.fuir = true; else voulu.action = a.id; };
        b.addEventListener('pointerdown', agir); b.onclick = e => { if (!e.detail) agir(); };
        return b;
      }));
    }
    const occupe = m.imite ? 'imite' : m.duel || m.dodo ? 'duel' : '';
    if ((document.body.dataset.duel ?? '') !== occupe) { if (occupe) document.body.dataset.duel = occupe; else delete document.body.dataset.duel; o.taire(); }
    $('gestes').hidden = !m.imite; $('gestes').classList.toggle('attend', m.imite?.phase !== 'joue');
    $('actions').hidden = !!m.imite;
    $('b-bond').textContent = m.duel ? (m.duel.tour === 'lui' ? 'Esquive' : 'Frappe') : 'Bond';
    $('b-bond').style.setProperty('--k', m.duel ? 1 : 1 - j.tRechargeBond / m.st.recharge);
    $('b-zap').style.setProperty('--k', 1 - m.tCri / 18);
  }

  // ───────────── Dessin ─────────────
  const cligne = i => (o.t * 0.31 + i * 0.37) % 1 < 0.035;
  function bete(b, extra = {}) {
    const m = o.monde, j = m.joueur, v = Math.hypot(b.vx, b.vy), duel = m.duel?.b === b, cible = b.cible ?? (b.fuite ? b.menace : b.ami || b.role === 'peuple' || b.role === 'chef' || duel || m.imite?.b === b ? j : null);
    const humeur = b.tMal > 0 ? 'mal' : b.role === 'partenaire' || (b.ami && !b.fuite) ? 'content' : b.fuite ? 'peur' : b.mode === 'chasse' || (duel && b.role !== 'proie') || (b.role === 'membre' && m.ordre) ? 'colere' : b.soumis ? 'peur' : 'normal';
    D.ombre(c, b.x, b.y, b.r * 1.05);
    D.dessinerProfil(c, b.corps, b.x + (extra.dx ?? 0), b.y * K, b.r, o.t + b.ph, {
      sens: b.sens, marche: min(1, v / 2.2), humeur, cligne: cligne(b.r * 3), ouvre: b.bouche, geste: b.geste, flash: b.tMal > 0.15 ? 1 : 0, dort: b.mode === 'dort',
      regard: cible ? { x: cible.x - b.x, y: (cible.y - b.y) * K } : { x: b.sens, y: 0 }, ...extra,
    });
    const haut = b.y * K - b.r * (D.hauteur(b.corps) + 1.55);
    if (b.pv < b.pvMax && !b.soumis && !b.ami) { const w = max(1.1, b.r * 1.4); c.fillStyle = 'rgba(20,20,60,.55)'; c.fillRect(b.x - w / 2, haut, w, 0.18); c.fillStyle = '#ff7a6b'; c.fillRect(b.x - w / 2, haut, w * max(0, b.pv / b.pvMax), 0.18); }
    c.textAlign = 'center'; c.lineJoin = 'round';
    if (b.role === 'partenaire' || (b.ami && !m.imite)) { c.fillStyle = '#ff6f9d'; o.coeur(b.x, haut - 0.2 + sin(o.t * 4) * 0.1, b.role === 'partenaire' ? 0.45 : 0.24); }
    if (b.mode === 'dort') { c.font = `900 0.8px ${POLICE}`; c.fillStyle = '#fff'; c.fillText('z', b.x + 0.7, haut + sin(o.t * 2) * 0.15); }
    if (b.cible && b.mode === 'chasse' && !m.duel) mot('!', b.x, haut - 0.1, 1.1, b.cible === j ? '#ff5a5a' : '#ffd257');
    if (m.ordre === b) { c.strokeStyle = '#ffb3a8'; c.lineWidth = 0.12; c.beginPath(); c.ellipse(b.x, b.y * K, b.r * 1.5, b.r * 0.75, 0, 0, 7); c.stroke(); }
  }
  function mot(txt, x, y, px, coul, l = 0.2) { c.font = `900 ${px}px ${POLICE}`; c.textAlign = 'center'; c.lineJoin = 'round'; c.lineWidth = px * l; c.strokeStyle = ENCRE; c.strokeText(txt, x, y); c.fillStyle = coul; c.fillText(txt, x, y); }

  function dessiner(L, H, cam, s) {
    const m = o.monde, p = o.partie, j = m.joueur, t = o.t, z = cam.z, d = m.duel;
    c.save(); c.translate(L / 2 + sin(t * 71) * s, H / 2 + cos(t * 83) * s); c.scale(z, z); c.translate(-cam.x, -cam.y);
    const vue = { x0: cam.x - L / 2 / z - 0.5, x1: cam.x + L / 2 / z + 0.5, y0: cam.y - H / 2 / z - 0.5, y1: cam.y + H / 2 / z + 0.5 };
    const la = (q, r) => q.x > vue.x0 - r && q.x < vue.x1 + r && q.y * K > vue.y0 - r && q.y * K < vue.y1 + r + 3;
    D.dessinerSol(c, m, vue, t);
    for (const q of m.traces) if (la(q, 1)) D.dessinerTrace(c, q, m.st.viande);
    // Cercle de bruit du carnivore
    const guette = m.st.viande && !d && !m.danse && !m.mort && m.betes.some(b => b.role === 'proie' && !b.ami && Math.hypot(b.x - j.x, b.y - j.y) < 10);
    rayonBruit += ((guette ? j.r + T.bruit(m) : 0) - rayonBruit) * 0.12;
    if (rayonBruit > j.r) { c.globalAlpha = 0.5; c.strokeStyle = '#fff'; c.lineWidth = 0.08; c.setLineDash([0.25, 0.3]); c.beginPath(); c.ellipse(j.x, j.y * K, rayonBruit, rayonBruit * K, 0, 0, 7); c.stroke(); c.setLineDash([]); c.globalAlpha = 1; }

    // Tout ce qui est debout se dessine du fond vers l'avant
    const face = d?.b ?? m.imite?.b, l = [], aj = (y, f) => l.push([y, f]), T0 = p.terre.taniere;
    if (la(T0, 3)) aj(T0.y - 0.6, () => D.dessinerTaniere(c, T0, p.social === 'bande', p.corps, t));
    for (const q of D.DECOR_VILLAGE) if (la(q, 5)) aj(q.y, () => D.dessinerVillage(c, q, p.terre.issue, t));
    for (const h of m.herbes) if (la(h, h.r + 2)) for (const q of D.brins(h)) aj(q.y, () => D.dessinerTouffe(c, q, t, Math.hypot(q.x - j.x, q.y - j.y) < 1.1 ? (q.x > j.x ? 0.3 : -0.3) : 0));
    for (const a of m.arbres) if (la(a, a.geant ? 9 : 5)) aj(a.y, () => { a.secoue = max(0, (a.secoue ?? 0) - 0.016); const k = a.geant ? 1.75 : 1; D.dessinerArbre(c, a, t, [j, d?.b].some(q => q && q.y < a.y && a.y - q.y < 9 * k && abs(q.x - a.x) < 2.4 * k) ? (face ? 0.22 : 0.45) : 1); });
    for (const b of m.buissons) if (la(b, 2)) aj(b.y, () => D.dessinerBuisson(c, b, t));
    for (const q of m.carcasses) if (la(q, 2)) aj(q.y, () => D.dessinerCarcasse(c, q));
    for (const f of m.fruits) if (la(f, 2)) aj(f.y, () => { D.ombre(c, f.x, f.y, 0.3); D.fruit(c, f.x, f.y * K - 0.2 - f.h, 0.27); });
    if (m.capsule && la(m.capsule, 2)) aj(m.capsule.y + 0.8, () => D.dessinerCoquille(c, m.capsule.x, m.capsule.y * K - 0.9, 0.7, t));
    if (p.perdue && la(p.perdue, 2)) aj(p.perdue.y, () => { D.halo(c, p.perdue.x, p.perdue.y * K - 0.8, 2, 0.7); D.vignette(c, p.perdue.piece.id, p.perdue.x, p.perdue.y * K - 0.8 + sin(t * 2) * 0.1, 0.75, p.corps.c1, p.corps.c2, t); });
    for (const q of D.lisiere(vue.x0 - 3, vue.x1 + 3, vue.y0 / K - 3, vue.y1 / K + 3)) aj(q.y, () => D.dessinerLisiere(c, q));
    for (const b of m.betes) if (la(b, 4)) aj(b.y, () => {
      // Un rôdeur tapi dans l'herbe ne se voit qu'avec de bonnes oreilles
      const tapi = b.role === 'chasseur' && !b.cible && m.herbes.some(h => Math.hypot(h.x - b.x, h.y - b.y) < h.r);
      if (tapi) c.globalAlpha = m.st.oreilles ? 0.9 : 0.35;
      if (face && b !== face && Math.hypot(b.x - cam.x, b.y - face.y) < 7) c.globalAlpha = 0.25; // on ne voit bien que les deux concernés
      const elan = d?.b === b ? charge(d, 'lui') : 0; bete(b, elan ? { dx: b.sens * elan } : {}); c.globalAlpha = 1;
    });
    if (!m.mort) aj(j.y, () => {
      const v = Math.hypot(j.vx, j.vy); D.ombre(c, j.x, j.y, j.r * 1.05);
      if (j.protege && !d && !m.dodo && !p.terre.issue) { c.globalAlpha = 0.35 + 0.2 * sin(t * 8); c.strokeStyle = '#fff'; c.lineWidth = 0.1; c.beginPath(); c.ellipse(j.x, j.y * K, j.r * 1.5, j.r * 0.8, 0, 0, 7); c.stroke(); }
      c.globalAlpha = j.cachee ? 0.7 : 1;
      D.dessinerProfil(c, p.corps, j.x + (d ? j.sens * charge(d, 'moi') : 0), j.y * K, j.r, t + j.ph, {
        sens: j.sens, marche: min(1, v / 2.2), saut: j.tCharge ? sin((0.32 - j.tCharge) / 0.32 * Math.PI) * 0.9 : d?.tour === 'lui' && d.pause && d.res !== 'rate' ? sin(d.pause / 0.45 * Math.PI) * 0.8 : 0,
        humeur: j.tMal > 0 ? 'mal' : o.expression ?? (d ? (T.arme(m) ? 'colere' : 'peur') : j.chasseurs ? 'peur' : 'normal'), cligne: cligne(1), ouvre: j.bouche, geste: j.geste, dort: m.dodo > 0,
        regard: d || m.imite ? { x: j.sens, y: 0 } : v > 0.5 ? { x: j.vx, y: j.vy * K } : { x: j.sens, y: 0 }, flash: j.tMal > 0.35 ? 1 : 0,
      }); c.globalAlpha = 1;
    });
    l.sort((a, b) => a[0] - b[0]); for (const [, f] of l) f();
    o.particules(1);
    if (d) dessinerDuel(d); else if (m.imite) dessinerImite(m.imite, cam.x, vue.y0 + 2.6);
    c.restore();
    if (m.dodo) { c.globalAlpha = min(1, sin(m.dodo / 2.4 * Math.PI) * 1.3); c.fillStyle = '#1b1a4a'; c.fillRect(0, 0, L, H); mot('Zzz…', L / 2, H / 2, 40, '#fff6e3'); c.globalAlpha = 1; }
    if (!m.mort && !d && !m.imite && !m.dodo) fleches(m, p, j);
  }
  /** Avancée de celui qui frappe, juste après l'appui. */
  function charge(d, qui) { return d.pause > 0 && d.res && d.tour === qui && d.pause < 0.46 ? sin(d.pause / 0.45 * Math.PI) * 1.1 : 0; }

  function dessinerDuel(d) {
    const m = o.monde, j = m.joueur, moi = d.tour === 'moi', q = moi ? d.b : j, corps = moi ? d.b.corps : o.partie.corps;
    if (d.pause > 0) { if (resultat && d.tour) mot(resultat[0], q.x, q.y * K - q.r * 3.6 - (0.45 - d.pause), 1.05, { parfait: '#ffd257', bien: '#fff', rate: '#ff9d94' }[resultat[1]]); return; }
    const x = q.x, y = q.y * K - D.hauteur(corps) * q.r, R = max(1.25, q.r * 1.25), k = d.t / d.duree, pres = abs(d.t - d.duree) < T.FENETRE.bien * (moi ? 1 : m.st.esquive), coul = moi ? '#ffd257' : '#8fd8ff';
    c.lineWidth = 0.42; c.strokeStyle = 'rgba(20,20,60,.55)'; c.beginPath(); c.arc(x, y, R, 0, 7); c.stroke();
    c.lineWidth = 0.24; c.strokeStyle = pres ? '#fff' : coul; c.beginPath(); c.arc(x, y, R, 0, 7); c.stroke();
    c.lineWidth = 0.34; c.strokeStyle = ENCRE; c.beginPath(); c.arc(x, y, max(0.1, R * (1 + 2 * (1 - k))), 0, 7); c.stroke(); c.lineWidth = 0.2; c.strokeStyle = coul; c.stroke();
    mot(moi ? 'Frappe !' : 'Esquive !', x, y - R - 0.5, 0.85, coul);
  }
  function dessinerImite(q, x, y) {
    const n = q.suite.length;
    for (let i = 0; i < n; i++) {
      const fait = q.phase === 'montre' ? i <= q.i : i < q.i || q.phase === 'fin' && q.ok, X = x + (i - (n - 1) / 2) * 1.35, montre = q.phase === 'montre' ? i === q.i && q.t > 0.12 : fait;
      c.beginPath(); c.arc(X, y, 0.56, 0, 7); c.fillStyle = montre ? D.COUL_GESTES[q.suite[i]] : 'rgba(255,246,227,.75)'; c.fill(); c.lineWidth = 0.12; c.strokeStyle = ENCRE; c.stroke();
      if (montre) D.symbole(c, q.suite[i], X, y, 0.42); else if (fait) { c.fillStyle = ENCRE; c.beginPath(); c.arc(X, y, 0.13, 0, 7); c.fill(); }
    }
    mot(q.phase === 'montre' ? 'Regarde bien' : q.phase === 'joue' ? 'À toi !' : q.ok ? (q.tours > 1 ? 'Bravo, encore une !' : 'Bravo !') : 'Raté…', x, y - 0.95, 0.75, '#fff');
  }

  function fleches(m, p, j) {
    const f = (q, coul, icone, h = 1) => o.fleche({ x: q.x, y: q.y * K - h }, coul, icone), t = o.t, T0 = p.terre.taniere;
    if (m.partenaire) f(m.partenaire, '#fff6e3', (x, y) => { c.fillStyle = '#ff4f86'; o.coeur(x, y, 8 + sin(t * 6)); });
    if (p.perdue) f(p.perdue, '#ff9fc0', (x, y) => D.vignette(c, p.perdue.piece.id, x, y, 10, p.corps.c1, p.corps.c2));
    if (m.capsule && (p.terre.heritage === 'malin' || Math.hypot(m.capsule.x - j.x, m.capsule.y - j.y) < 24)) f(m.capsule, '#ffd257', (x, y) => D.dessinerCoquille(c, x, y, 9, 0));
    if (p.terre.niveau >= T.NIVEAU_PEUPLE && !p.terre.issue) f(T.VILLAGE, '#7fd8d0', (x, y) => { c.strokeStyle = ENCRE; c.lineWidth = 2.5; c.beginPath(); c.moveTo(x - 5, y + 9); c.lineTo(x - 5, y - 8); c.stroke(); c.fillStyle = ENCRE; c.beginPath(); c.moveTo(x - 5, y - 9); c.lineTo(x + 8, y - 4); c.lineTo(x - 5, y + 1); c.fill(); });
    if (j.pv <= 3) f(T0, '#d8a45c', (x, y) => { c.fillStyle = ENCRE; c.beginPath(); c.arc(x, y + 5, 8, Math.PI, 0); c.fill(); });
    const alerte = m.betes.filter(b => (b.role === 'chasseur' || b.role === 'garde') && b.cible), petit = alerte.find(b => b.cible.role === 'petit');
    if (petit) f(petit, '#ff8f6b', (x, y) => mot('!', x, y + 6, 18, '#fff'));
    if (m.st.alerte) for (const b of m.betes) if (b.role === 'chasseur' && Math.hypot(b.x - j.x, b.y - j.y) < 24) f(b, '#ff5a5a', (x, y) => mot('!', x, y + 6, 18, '#fff'));
    // Sans rien en vue, un carnivore sent où se trouve le troupeau le plus proche
    if (m.st.viande && !m.carcasses.length && !m.betes.some(b => b.role === 'proie' && !b.ami && Math.hypot(b.x - j.x, b.y - j.y) < 13)) { const tr = [...m.troupeaux].filter(q => q.nb).sort((a, b) => Math.hypot(a.x - j.x, a.y - j.y) - Math.hypot(b.x - j.x, b.y - j.y))[0]; if (tr) f(tr, '#e9c79a', (x, y) => { c.fillStyle = '#7a4a2f'; for (const s of [-4, 0, 4]) { c.beginPath(); c.arc(x + s, y - 4 + abs(s) * 0.4, 2, 0, 7); c.fill(); } c.beginPath(); c.arc(x, y + 3, 4.5, 0, 7); c.fill(); }); }
  }

  /** Caméra : suit le joueur, et se rapproche pendant un duel ou une imitation. */
  function camera(cam, dt, L, H) {
    const m = o.monde, j = m.joueur, face = m.duel?.b ?? m.imite?.b, base = min(H / 11.5, L / 23);
    const x = face ? (j.x + face.x) / 2 : j.x + j.vx * 0.15, y = (face ? (j.y + face.y) / 2 : j.y + j.vy * 0.15) * K - (face ? 1.9 : 2);
    const z = face ? min(H / 9, L / 15) / max(1, face.r * 0.8) : base / m.st.vue, k = dt ? 1 - Math.exp(-5 * dt) : 1, kz = dt ? 1 - Math.exp(-4 * dt) : 1;
    cam.z += (z - cam.z) * kz; cam.x += (x - cam.x) * k; cam.y += (y - cam.y) * k;
    if (!face) { cam.x = max(cam.x, L / 2 / cam.z - 1); cam.x = min(cam.x, T.TERRAIN.L + 5 - L / 2 / cam.z); cam.y = max(cam.y, H / 2 / cam.z - 3.6); cam.y = min(cam.y, T.TERRAIN.H * K + 3.4 - H / 2 / cam.z); }
  }
  const remise = () => { hudVu = boutonsVus = regionVue = '-'; resultat = null; };
  return { R, conseils, hud, dessiner, camera, entree, touche, remise, tap: () => { voulu.tap = true; } };
}
