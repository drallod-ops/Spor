// Ce que l'on voit, entend et lit quand il se passe quelque chose sur la terre ferme, et les conseils au bon moment.
import * as T from './terre.js';
import * as Son from './son.js';
import { CHOSES, NATURE, REGIONS, un } from './regions.js';
import { RANCUNES, phrase } from './social.js';
import { P2, PIECES2 } from './sim.js';

const { random, round, hypot } = Math;
const OR = '#ffd257', ROSE = '#ff9fc0', CREME = '#fff6e3', ROUGE = '#ff6b5e', GRIS = '#d5d0ea';
const dist = (a, b) => hypot(a.x - b.x, a.y - b.y), maj = s => s.replace(/^./, l => l.toUpperCase());
const JUS = { baies: '#e8486e', pomme: '#ff8a7a', poire: '#dff07a', prune: '#c08af0', orange: '#ffb35c', noix: '#e0a970', champignon: '#8ff0e4', viande: '#ff9a80', gibier: '#ff9a80', poisson: '#9ad4ff' };

export function reactions(u, P) {
  const { o, mot, tactile } = u, nom = b => b.nom ?? `${b.n.f ? 'la' : 'le'} ${b.n.nom}`, haut = b => (u.S.squelette(u.cle(b))?.haut ?? 1.6) * b.r, sur = (b, dz = 0.4) => ({ x: b.x, y: b.y, z: haut(b) + dz }), vu = q => dist(q, o.monde.joueur) < 17, clan = () => NATURE[o.monde.R.clan], peuples = (l, de = 'les') => maj(l.map(e => `${de} ${NATURE[e].pl}`).join(' et '));
  const dire = (txt, q) => o.annoncer(txt, q), conseil = (cle, txt, urgent) => o.conseil(cle, txt, urgent), visage = (h, e = o.monde.R.clan) => u.visage(e, h);
  let attente = null;
  /** Fait la fête autour du joueur. */
  function fete() { const j = o.monde.joueur; for (const k of [OR, '#ff7a6b', '#7fe07a', '#8fd8ff']) u.eclats({ x: j.x, y: j.y, z: 1.4 }, k, 9, 5.5); u.onde(j, 5, OR); }

  const R = {
    bond({ x, y }) { Son.jouer('bond'); for (let i = 0; i < 5; i++) u.S.particule({ type: 'poudre', x: x + (random() - 0.5), y: y + 0.1, z: 0.1, vx: (random() - 0.5) * 2.4, vz: 0.7, vie: 0.5, r: 0.8, coul: '#ffffff', alpha: 0.55 }); },
    miam({ x, y, g, n, allie }) { if (!allie) Son.jouer(n > 2 ? 'gobe' : 'miam'); u.eclats({ x, y, z: 0.6 }, JUS[g] ?? OR, 5, 2.4, 'etincelle', 0.2); mot(`+${n}`, { x: x + (random() - 0.5) * 0.8, y, z: 1.3 }, OR, allie ? 14 : 17, null, 0.7); if (n > 2 && !allie) o.humeur('content', 0.6); },
    prend({ g, vole }) { Son.jouer('pose'); mot(vole ? 'Le trésor !' : maj(CHOSES[g].nom), sur(o.monde.joueur), vole ? OR : CREME, 18); if (!vole) conseil('r-porte', 'Tu portes ça dans la gueule. Offre-le à quelqu’un qui en rêve : ça crée des liens.'); },
    voleur({ b }) { Son.jouer('alerte'); conseil(`r-voleur-${b.espece}`, `${maj(un(b.espece))} vient voler ta viande ! Un bond dessus suffit.`); },
    soin() { Son.jouer('soin'); mot('', sur(o.monde.joueur), ROSE, 22, 'coeur'); },
    niveau({ n }) { Son.jouer('niveau'); Son.ambiance(n, o.monde.region); o.humeur('content', 2); fete(); dire(`Tu grandis : ${T.NIVEAUX2[n - 1].toLowerCase()} !`, { fete: true }); conseil('niveau', 'Tu as une place de plus pour une pièce.'); o.sauver(); },
    cle({ type }) { Son.jouer('trouve'); fete(); dire({ cercle: 'Les Lumignons te font une place dans leur lumière !', arene: 'Champion de l’arène ! Les Grognacs scandent ton nom.', perle: 'La Baronne adore sa perle !' }[type], { fete: true }); },
    rang({ n }) { Son.jouer('fier'); if (n < 3) dire(`Arène : ${n} victoire${n > 1 ? 's' : ''} sur 3 !`, { fete: true }); },
    sursaut({ b }) { Son.voix(b.espece, 'peur'); conseil('r-timide', `Les ${b.n.pl} sursautent si tu cours. Approche doucement, puis ne bouge plus : ils viendront.`); },
    suit({ b }) { Son.voix(b.espece, 'content'); u.pluie(b, 'coeur', 4); dire(`${b.nom} te suit. Ramène-le au village, sans courir trop loin devant !`, { visage: visage('content') }); },
    ramene({ b }) { Son.jouer('ami'); u.pluie(b, 'coeur', 12); fete(); dire(`${b.nom} est rentré à la maison !`, { fete: true }); },
    repere({ b, cible }) {
      if (!vu(b)) return; Son.voix(b.espece, 'attaque'); Son.jouer('alerte');
      if (cible.role === 'petit') conseil('r-petit', 'Un rôdeur vise ton petit ! Mets-toi entre les deux.');
      else if (b.role === 'garde') conseil('r-garde', T.arme(o.monde) ? 'Le gardien se réveille ! Affronte-le, offre-lui ce qu’il aime, ou file.' : 'Le gardien se réveille ! File te cacher, ou offre-lui ce qu’il aime.');
      else if (cible.joueur) conseil('r-chasseur', `${maj(un(b.espece))} t’a vu ! ${o.partie.temps < 90 ? 'Cours vers les hautes herbes, ou fais-lui face.' : tactile ? 'Un cri peut l’impressionner : glisse le bouton Bond vers le haut.' : 'Un cri peut l’impressionner : touche R.'}`);
    },
    seme() { if (o.monde.joueur.protege) return; Son.jouer('esquive'); mot('Semé !', sur(o.monde.joueur), '#c9f7a0', 22); },
    grandit({ nom }) { Son.jouer('soin'); dire(`${nom} a grandi et rejoint ta bande !`); },
    compagnon({ b, petit }) { Son.jouer('releve'); dire(petit ? 'Ton petit s’est fait croquer…' : `${b.nom} est tombé au combat…`); },
    touche({ x, y, b }) { if (!vu(b)) return; Son.jouer('coup'); u.eclats({ x, y, z: 0.8 }, '#fff3c0', 6, 3); },
    proieTuee({ b }) { if (vu(b)) conseil('r-equilibre', 'Les rôdeurs chassent aussi. Si une espèce disparaît, toute la région a faim.'); },
    croque({ b }) { Son.jouer('mort'); dire(`${b.nom ?? b.n.nom} s’est fait croquer…`, { visage: visage('peur') }); },
    choix() { Son.jouer('duel'); },
    gagne({ x, y, b, n }) { Son.jouer('pop'); u.eclats({ x, y, z: 0.9 }, OR, 14, 4); mot(`+${n}`, { x, y, z: 1.8 }, OR, 24); if (o.monde.st.viande && b.role === 'proie') conseil('r-carcasse', 'Reste sur la viande pour manger. Fais vite : l’odeur attire les voleurs.'); },
    disparu({ e, clan: c }) { Son.jouer('mort'); if (!c) dire(`Il n’y a plus de ${NATURE[e].pl}. Plus jamais. La région s’en souviendra.`, { urgent: true }); },
    region({ issue }) { Son.jouer(issue === 'disparu' ? 'mort' : 'niveau'); if (issue !== 'disparu') fete(); o.sauver(); attente = { t: o.t + (issue === 'disparu' ? 1.6 : 2.8), f: () => P.region(issue) }; },
    secours({ n, e, b }) { Son.jouer('ami'); u.ralentir(0.7); u.secouer(1); u.onde(b, 5, ROSE); u.eclats({ x: b.x, y: b.y, z: 1 }, ROSE, 20, 6); mot(`${n} à la rescousse !`, { X: u.L / 2, Y: u.H * 0.36 }, ROSE, 32, null, 1.8); dire(`${n} n’a pas oublié ce que tu as fait.`, { urgent: true, visage: visage('content', e) }); },
    promis({ b, peur }) { dire(peur ? `${maj(nom(b))} n’osera rien raconter.` : `${maj(nom(b))} promet de ne rien dire.`); },
    ami({ b, chef }) { if (b.role === 'chasseur') dire(`${maj(nom(b))} ne te chassera plus aujourd’hui.`); else if (b.role === 'garde') dire('Le gardien te laisse son arbre !'); else if (!chef) conseil('r-ami', 'Un ami parle de toi en bien, te défend quand on médit, et peut surgir pour te sauver.'); },
    soumis({ b, chef }) { if (b.role === 'clan' && !chef) conseil('r-soumis', 'Il va raconter que tu fais peur. La crainte ouvre des portes, mais elle retombe chaque nuit.'); },
    lasse({ b }) { if (b.role === 'chasseur') dire(`${maj(nom(b))} abandonne.`); },
    boude({ b }) { dire(`${maj(nom(b))} boude. Laisse-lui un peu de temps, ou offre-lui quelque chose.`); },
    raclee({ b, adn, dehors }) { Son.voix(b.espece, 'rire'); dire(`${maj(nom(b))} t’a mis une raclée${adn ? ` : ${adn} ADN perdus` : ''}.${dehors ? ' On t’a jeté hors du village.' : ' Tout le monde le saura.'}`, { visage: b.role === 'clan' ? visage('content') : null }); },
    relache({ b }) { u.pluie(b, 'coeur', 8); dire(`Le dernier des ${b.n.pl} te doit la vie. L’espèce est sauvée !`, { fete: true }); },
    epargner({ b }) { u.pluie(b, 'coeur', 5); dire(`${maj(nom(b))} n’oubliera pas ta clémence.`); },
    humilier({ b }) { Son.jouer('fier'); dire(`${maj(nom(b))} n’oubliera pas non plus. Et il rumine.`); },
    // Rancune : épargner n'est pas se faire pardonner
    rancunier({ b }) { Son.voix(b.espece, 'menace'); dire(`${maj(nom(b))} repart en boitant. Tu l’as ${b.n.f ? 'épargnée' : 'épargné'}, mais c’est toi qui avais commencé.`, { visage: visage('mefiant', b.espece) }); conseil('r-rancune', 'Épargner n’efface pas les coups. Chaque jour, une excuse et un cadeau calment un peu les choses. La liste est dans ton carnet.'); },
    excuse({ b, reste, geste }) { Son.jouer(reste ? 'bien' : 'ami'); u.pluie(b, 'coeur', reste ? 3 : 9); dire(reste ? `${maj(nom(b))} accepte ${geste ? 'ton geste' : 'tes excuses'}, mais reste ${RANCUNES[reste]}.` : `${maj(nom(b))} te pardonne. On repart de zéro !`, { visage: visage(reste ? 'mefiant' : 'content', b.espece) }); },
    refuse({ b }) { Son.voix(b.espece, 'menace'); dire(`${maj(nom(b))} a déjà entendu tes excuses aujourd’hui. Essaie un cadeau, ou reviens demain.`); },
    perduAmi({ b, q }) { Son.jouer('mort'); u.pluie(b, 'brise', 5); dire(`${b.nom} a vu que ${phrase(q)}. Votre amitié est finie.`, { urgent: true, visage: visage('colere', b.espece) }); },

    // Le village se défend
    halte({ b }) { if (!vu(b)) return; Son.voix(b.espece, 'menace'); Son.jouer('alerte'); mot('Halte !', sur(b, 1.6), ROUGE, 28, null, 1.4); conseil('r-halte', 'Depuis ta dernière attaque, le village monte la garde. Éloigne-toi, ou la sentinelle sonnera l’alarme !', true); },
    alarme({ b }) { Son.jouer('cor'); u.secouer(0.7); u.onde(b, 9, ROUGE); dire(`L’alarme sonne ! Tous les ${clan().pl} accourent.`, { urgent: true, visage: visage('colere') }); conseil('r-alarme', 'Ils se relaient contre toi, sans te laisser souffler. Quitte le village et tiens-toi loin : ils finiront par rentrer.'); },
    finAlarme() { dire('L’alarme se tait. Ils rentrent chez eux… mais personne n’a oublié.'); },
    gardes({ b, chef }) { Son.voix(b.espece, 'menace'); conseil('r-gardes', `${b.nom} se jette devant ${chef.n.nom}. Il faut passer tous ses gardes pour l’atteindre.`, true) || mot('Pas touche au chef !', { X: u.L / 2, Y: u.H * 0.3 }, ROUGE, 26, null, 1.6); },
    relais({ b }) { Son.voix(b.espece, 'attaque'); conseil('r-relais', `${maj(nom(b))} prend le relais, et tu gardes tes blessures ! « Filer » est parfois le plus malin.`, true) || mot(`${maj(nom(b))} prend le relais !`, { X: u.L / 2, Y: u.H * 0.3 }, ROUGE, 26, null, 1.6); },
    coupDeForce() { dire(`Tu as pris le village de force. Les ${clan().pl} obéissent, mais ils te détestent.`, { urgent: true, visage: visage('colere') }); },
    abandon({ b, combat }) { if (combat && b.role !== 'chasseur') conseil('r-filer', 'Filer sauve ta peau, mais on te craint un peu moins.'); },

    // Les peuples entre eux
    emissaire({ b, q, bien }) { Son.jouer('alerte'); dire(`${b.nom}, ${un(b.espece)} de passage, a tout vu. Les siens vont apprendre que ${phrase(q)}.`, { visage: visage(bien ? 'content' : 'colere', b.espece) }); if (!bien) conseil('r-emissaire', 'Rattrape un visiteur avant qu’il quitte la région : s’il ne parle pas, son peuple n’en saura rien.'); },
    parti({ b, contre }) { Son.jouer('ami'); u.pluie(b, 'coeur', 7); u.pluie(contre, 'brise', 4); dire(`Tu prends le parti de ${b.nom}. ${contre.nom} s’en souviendra.`, { visage: visage('content', b.espece) }); },
    ligue({ l }) { Son.jouer('cor'); u.secouer(0.8); dire(`${peuples(l)} se liguent contre toi !`, { urgent: true, visage: visage('colere', l[0]) }); conseil('r-ligue', 'Chaque jour, ils enverront trois costauds à ta recherche. Regagne la confiance d’un des peuples pour casser la ligue.'); },
    finLigue() { Son.jouer('ami'); dire('La ligue se défait : on ne te cherche plus !', { fete: true }); },
    traque({ l }) { Son.jouer('cor'); dire(`${peuples(l, 'des')} sont à tes trousses ! Cache-toi, ou prépare-toi.`, { urgent: true, visage: visage('colere', l[0]) }); },
    passage({ vers }) { Son.jouer('fouette'); T.traverser(o.partie, vers); u.entrer(null, null, true); },

    // À chaque région son danger
    gronde() { Son.jouer('gronde'); u.secouer(1); mot('Cavalcade !', { X: u.L / 2, Y: u.H * 0.44 }, ROUGE, 32, null, 2); conseil('r-gronde', 'La terre gronde : un troupeau affolé arrive ! Sors vite de la bande rouge. Les rôdeurs, eux, se feront piétiner…', true); },
    heurte({ x, y, par }) { Son.jouer('mal'); navigator.vibrate?.(40); u.secouer(1.4); u.eclats({ x, y, z: 0.9 }, '#ff6f7d', 14, 4.5); mot(par ? 'Piétiné !' : 'Bing !', sur(o.monde.joueur), ROUGE, 28); },
    pietine({ x, y, b }) { if (!vu(b)) return; Son.jouer('coup'); u.eclats({ x, y, z: 0.7 }, '#fff3c0', 10, 4); mot('Aplati !', { x, y, z: 1.6 }, OR, 22); },
    eboulis() { Son.jouer('gronde'); u.secouer(0.8); conseil('r-eboulis', 'Des pierres tombent ! Écarte-toi des ombres. Un cri près des falaises les fait tomber aussi : sers-t’en contre un rôdeur.', true); },
    rocher({ x, y }) { if (!vu({ x, y })) return; Son.jouer('rocher'); u.secouer(0.6); u.eclats({ x, y, z: 0.2 }, '#d9825c', 9, 4, 'etincelle', 0.5); for (let i = 0; i < 6; i++) u.S.particule({ type: 'poudre', x: x + (random() - 0.5) * 1.6, y: y + 0.1, z: 0.1, vx: (random() - 0.5) * 4, vz: 0.6, vie: 0.7, r: 1, coul: '#e8b08a', alpha: 0.7, frein: 2 }); },
    clarte({ c }) { conseil(c ? 'r-clarte' : 'r-penombre', c ? 'Dans ce rond de lumière, les Ombrechats n’osent pas t’approcher.' : 'Dans le noir, les Ombrechats te voient de loin. Passe de lumière en lumière, ou porte un champignon : il éclaire.'); },
    plouf({ x, y }) { Son.jouer('plouf'); u.onde({ x, y }, 2.6, '#ffffff'); u.eclats({ x, y, z: 0.3 }, '#e8fbff', 9, 3.4); conseil('r-plouf', 'À la nage, tu avances lentement, et les Bûchodiles sont chez eux. Les nénuphars te portent : tu y restes au sec.'); },

    trahison({ b }) { Son.jouer('mort'); u.secouer(1); dire(`Tu as trahi ${nom(b)}. Les quatre peuples le sauront.`, { urgent: true, visage: visage('colere') }); conseil('r-trahison', 'Pour te racheter : trois beaux gestes, puis demande pardon au chef.'); },
    rumeur({ b, q, c, k, vu, ragot, avocat }) {
      const soi = vu || !b || q.n === b.nom, txt = ragot ? `${soi ? 'Le village jase' : `${b.nom} exagère`} : « ${phrase(q, true)} ! »` : soi ? `Tout le village le sait : ${phrase(q)}.` : `${b.nom} raconte que ${phrase(q)}.`;
      if (b) Son.voix(b.espece, 'rumeur'); dire(avocat ? `${txt} Mais ${avocat.nom} prend ta défense.` : txt, { visage: visage(c > 2 ? 'content' : c < -2 ? 'colere' : k > 4 ? 'peur' : 'normal'), c: round(c), k: round(k) });
      conseil('r-carnet', 'Le portrait en haut à droite, c’est ton carnet : à droite leur confiance, à gauche leur crainte.');
    },
    niVuNiConnu() { Son.jouer('esquive'); dire('Ni vu, ni connu. Personne n’en saura rien.'); },
    temoin({ b }) { Son.jouer('alerte'); dire(`${b.nom} a tout vu et court le raconter au village !`, { urgent: true, visage: visage('peur') }); conseil('r-temoin', 'Rattrape un témoin avant qu’il parle : gagne son cœur, ou fais-lui peur.'); },
    attitude({ at, avant }) {
      const l = clan().pl, txt = { terrifie: `Les ${l} sont terrifiés. Ils te fuient.`, hostile: `Les ${l} sont furieux ! Ils t’attaqueront à vue.`, mefiant: `Les ${l} se méfient de toi.`, neutre: ['hostile', 'mefiant'].includes(avant) ? `Les ${l} commencent à te pardonner.` : `Les ${l} ne savent plus quoi penser de toi.`, cordial: `Les ${l} t’aiment bien.`, ami: `Les ${l} t’adorent !` }[at];
      if (txt) dire(txt, { visage: visage({ terrifie: 'peur', hostile: 'colere', mefiant: 'mefiant', neutre: 'normal' }[at] ?? 'content') });
    },
    chefPret({ type }) { Son.jouer('trouve'); const n = o.monde.chef.n.nom; dire(type === 'ami' ? `${n} veut te rencontrer !` : `${n} a entendu parler de toi. Va ${o.monde.chef.n.f ? 'la' : 'le'} défier !`, { fete: true }); },
    situation({ type, b, autre, fauve, g }) {
      Son.voix(b.espece, type === 'demande' ? 'question' : 'peur'); if (type !== 'demande') Son.jouer('alerte');
      dire({ perdu: `${b.nom} s’est perdu loin du village ! Va le chercher avant qu’on le croque.`, attaque: fauve && `${b.nom} se fait attaquer par ${un(fauve.espece)} ! À toi de voir si tu t’en mêles.`, voleur: `${maj(un(b.espece))} file avec le trésor du village !`, demande: `${b.nom} voudrait bien ${CHOSES[g]?.nom}.`, dispute: autre && `${b.nom} et ${autre.nom}, ${un(autre.espece)} en visite, se disputent au village. Va choisir ton camp !` }[type], { visage: visage(type === 'demande' ? 'normal' : type === 'voleur' ? 'colere' : 'peur') });
    },
    sauve({ b }) { Son.jouer('ami'); fete(); dire(`${b.nom} te doit la vie !`, { fete: true }); },
    finSituation({ type, ok }) { if (!ok && type !== 'attaque') dire({ perdu: 'Trop tard : on a retrouvé le petit sans toi.', voleur: 'Le voleur a filé avec le trésor.', demande: 'Trop tard : l’envie est passée.', dispute: 'Ils se sont quittés fâchés, sans ton avis.' }[type]); },
    offre({ g, b, res }) {
      const [txt, coul, son] = { rendu: ['Mon trésor !', ROSE, 'ami'], service: ['Merci !', ROSE, 'ami'], festin: ['Il se régale…', '#c9f7a0', 'soin'], bof: ['Bof…', GRIS, 'ote'], aime: ['Miam, merci !', ROSE, 'soin'], deteste: ['Beurk !', ROUGE, 'rate'] }[res]; Son.jouer(son); mot(b.n.f && res === 'festin' ? 'Elle se régale…' : txt, sur(b, 0.8), coul, 24); if (coul === ROSE) u.pluie(b, 'coeur', 7);
      if (res === 'deteste') conseil('r-deteste', `${maj(nom(b))} déteste ça ! Les goûts du clan sont dans ton carnet.`); if (res === 'festin') conseil('r-festin', 'Le ventre plein, un rôdeur ne chasse plus. Bien vu !');
    },
    amadouee() { Son.jouer('ami'); dire('La Commère est sous le charme. Cette nuit, elle dira du bien de toi dans les autres régions.', { visage: visage('rire', 'commere') }); },
    rend({ b, g }) { dire(`${b.nom} te donne ${CHOSES[g].nom} en échange. Un cadeau reçu est un cadeau rendu !`); },
    cri({ x, y, r }) { Son.jouer('cri'); u.secouer(0.7); for (const k of [0.5, 0.8, 1.05]) u.onde({ x, y }, r * k, '#fff0b0'); mot('GRAOU !', sur(o.monde.joueur, 0.7), OR, 32); },
    ordre({ b }) { Son.jouer('frappe'); mot('Sus !', sur(b), ROUGE, 24); },
    suivre() { Son.jouer('ote'); mot('Au pied !', sur(o.monde.joueur), CREME, 20); },
    matin({ nouvelles }) { u.entrer(nouvelles); },
    pardonne({ b }) { Son.jouer('ami'); u.pluie(b, 'coeur', 8); dire(`${b.n.nom} accepte tes excuses. Tout peut recommencer.`, { fete: true }); },
    invite({ b }) { Son.jouer('soin'); dire(`${b.nom} t’accompagne pour la journée !`); },
    commere() { Son.voix('commere', 'rumeur'); P.commere(); },
    dodo() { Son.jouer('dodo'); },
    nid({ x, y }) { Son.jouer('pose'); u.onde({ x, y }, 3, OR); dire('Ta nouvelle tanière ! Tu dors et tu renais ici, désormais.'); },
    trouve({ id, x, y }) { Son.jouer('trouve'); u.eclats({ x, y, z: 1 }, OR, 18, 5); o.humeur('content', 1.5); dire(`Nouvelle pièce : ${PIECES2[id].nom.toLowerCase()} !`, { fete: true, visage: u.vignette(P2(id)) }); o.sauver(); },
    coquille() { conseil('r-coquille', 'Une coquille dorée est apparue dans des hautes herbes. Elle cache une pièce.'); },
    recupere({ id, remise, x, y }) { Son.jouer('trouve'); if (remise) u.habiller(); u.eclats({ x, y, z: 0.8 }, ROSE, 12, 4); dire(remise ? `${PIECES2[id].nom} : récupérée !` : `${PIECES2[id].nom} récupérée, changée en ADN.`); o.sauver(); },
    chant({ x, y }) { Son.jouer('chant'); o.humeur('content', 1.4); o.taire(); for (const k of [5, 8, 12]) u.onde({ x, y }, k, '#ffb3d1'); for (let i = 0; i < 4; i++) u.S.particule({ type: 'note', x, y: y + 0.1, z: 1.6, vx: (random() - 0.5) * 3, vz: 1.6, vie: 1.3, r: 0.36, coul: '#ffffff', a: 0.2 }); conseil('r-chant', 'Quelqu’un a répondu ! Suis le cœur. Attention, les rôdeurs aussi ont entendu.'); },
    danse() { Son.jouer('danse'); o.humeur('content', 3); u.pluie(o.monde.joueur, 'coeur', 10); u.pluie(o.monde.partenaire, 'coeur', 10); },
    ponte() { o.ouvrirEditeur(); },
    petit() { conseil('r-naissance', 'Un petit est né ! Protège-le une minute et il rejoindra ta bande.'); },
    releve({ nom, reste, x, y }) { Son.jouer('releve'); u.secouer(1); u.eclats({ x, y, z: 0.9 }, CREME, 18, 5); dire(reste ? `${nom} prend la relève. Il en reste ${reste}.` : `${nom} prend la relève. C’était le dernier !`); },
    mort({ par, adn, laissee, oubliee, x, y }) {
      const p = o.partie, q = NATURE[par], l = [q ? (q.role === 'clan' ? `Un ${q.nom} en colère` : maj(un(par))) + ` a eu raison de ${p.nom}.` : `${p.nom} a trop pris de coups.`]; Son.jouer('mort'); u.secouer(1.5); u.eclats({ x, y, z: 0.8 }, p.corps.c1, 24, 5);
      if (adn) l.push(`ADN perdu : ${adn}.`); if (laissee) l.push(`Ta pièce « ${PIECES2[laissee].nom} » est restée là-bas. Suis la flèche rose pour la reprendre, sans mourir avant.`);
      l.push(p.social === 'bande' ? 'Deux cousins reprennent l’aventure depuis ta tanière.' : 'Un cousin reprend l’aventure depuis ta tanière.'); if (oubliee) l.push(`« ${PIECES2[oubliee].nom} », laissée la fois d’avant, est perdue.`); o.ecranMort(l);
    },
    reconcilie({ b }) { Son.jouer('ami'); fete(); dire(`${b.n.nom} et toi, vous voilà réconciliés !`, { fete: true }); },
    libre({ b }) { dire(`${b.n.nom} reprend sa liberté, la tête haute.`); },
    epilogue({ type }) { Son.jouer('niveau'); fete(); attente = { t: o.t + 2.6, f: () => P.epilogue(type) }; },
    chasse({ x, y }) { Son.jouer('pop'); mot('Ouste !', { x, y, z: 1.6 }, CREME, 22); },
    butin({ x, y }) { Son.jouer('trouve'); u.eclats({ x, y, z: 0.8 }, OR, 12, 4); },
    secoue({ x, y, a }) { Son.jouer('secoue'); u.secouerArbre(a); u.secouer(0.35); for (let i = 0; i < 9; i++) u.S.particule({ type: 'feuille', x: x + (random() - 0.5) * 3, y: y + 0.2, z: 2 + random() * 2, vx: (random() - 0.5) * 1.5, vz: -0.4, g: 1.2, vie: 1.4, r: 0.3, va: 3 * (random() - 0.5), coul: { prairie: '#8cc850', bois: '#6fd0c0', crocs: '#ff9a50', marais: '#a5d39a' }[o.monde.region] }); },
  };

  /** Les conseils arrivent quand on en a besoin, jamais tous à la fois. */
  function conseils() {
    if (attente && o.t > attente.t && !o.monde.duel && !o.monde.mort) { const { f } = attente; attente = null; f(); return; }
    const m = o.monde, p = o.partie, j = m.joueur, s = p.terre.temps, st = m.st, a = id => m.boutons?.includes(id); if (m.duel || m.prise || m.mort || m.final) { if (m.final) conseil('r-final', 'Les chefs sont tous là. Salue tes alliés, et réponds à ceux qui t’en veulent.'); return; }
    conseil('r-marcher', tactile ? 'La terre ferme, enfin ! Glisse ton pouce gauche pour marcher.' : 'La terre ferme, enfin ! Marche avec les flèches du clavier.');
    if (s > 5) conseil('r-manger', st.plantes ? 'Va sur un buisson pour manger ses baies. Fonce dans un arbre pour faire tomber ses fruits !' : 'Suis la flèche brune : elle mène au troupeau le plus proche.');
    if (s > 12) conseil('r-bond', tactile ? 'Touche à droite pour bondir.' : 'Barre d’espace pour bondir.');
    if (s > 19) conseil('r-tapi', st.viande ? `Ils t’entendent dans le cercle. ${tactile ? 'Tire le bouton Bond vers le bas et garde-le' : 'Garde la touche C'} pour te faire tout petit, puis bondis !` : `${tactile ? 'Tire le bouton Bond vers le bas et garde-le' : 'Garde la touche C'} pour te faire tout petit.`);
    if (s > 32) conseil('r-herbes', p.social === 'solo' ? 'Dans les hautes herbes, avance doucement : invisible, ta première attaque compte triple.' : 'Dans les hautes herbes, avance doucement : on ne te voit plus.');
    if (s > 45) conseil('r-cri', tactile ? 'Glisse le bouton Bond vers le haut pour crier. Les petits s’enfuient, les autres hésitent.' : 'Touche R pour crier. Les petits s’enfuient, les autres hésitent.');
    if (a('dormir') && s > 25) conseil('r-dormir', 'Ta tanière : dormir soigne tes cœurs et fait passer une nuit. Le monde change pendant ce temps.');
    if (a('nicher')) conseil('r-nicher', 'Un bon coin secret : tu peux y installer ta tanière.');
    if (p.bande && T.arme(m) && s > 40) conseil('r-ordre', tactile ? 'Touche une proie ou un rôdeur : ta bande s’en occupe.' : 'Clique sur une proie ou un rôdeur : ta bande s’en occupe.');
    if (m.terrain.arbres.some(q => q.geant && q.n && dist(q, j) < 10)) conseil('r-geant', 'Un arbre géant plein de fruits… et son gardien qui dort. Charme-le, bats-le, ou agis vite.');
    if (dist(j, m.terrain.village) < 15) conseil(`r-village-${m.region}`, `Le village des ${clan().pl}. ${m.R.coutume}`);
    if (a('aborder')) conseil('r-aborder', 'Aborde quelqu’un pour lui parler avec ton corps : saluer, charmer, impressionner ou frapper.');
    if (a('commere')) conseil('r-commere', 'La Commère sait tout et répète tout. Un petit cadeau, et elle t’arrange une belle réputation.');
    if (s > 55) conseil('r-carte', `${tactile ? 'Touche' : 'Clique sur'} la carte, en haut à droite, pour te repérer.`);
    const porte = m.terrain.passages.find(q => dist(q, j) < 12); if (porte) conseil('r-passage', `Au bout de ce chemin : ${REGIONS[porte.vers].article}. Continue à pied pour y aller !`);
    const hote = m.betes.find(b => b.visite && !b.fini && dist(b, j) < 9); if (hote) conseil('r-visite', `${hote.nom} est ${un(hote.espece)} en visite chez ses voisins. Ce que tu fais ici, ${hote.n.f ? 'elle' : 'il'} le racontera chez ${hote.n.f ? 'elle' : 'lui'}.`);
    if (a('inviter')) conseil('r-inviter', 'Un ami peut t’accompagner pour la journée, et se battre à tes côtés.');
    const chant = T.peutChanter(m); if (chant && s > 20) conseil('r-evoluer', 'Assez d’ADN pour évoluer ! Chante pour trouver un partenaire.'); o.montrerChant(chant);
    if (j.pv <= 2 && j.pv < j.pvMax) conseil('r-blesse', 'Plus beaucoup de cœurs. Mange un peu, ou va dormir à ta tanière.');
  }
  return { ...R, conseils };
}
