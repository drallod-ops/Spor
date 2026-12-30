// Les panneaux de la terre ferme : carnet, carte, nouvelles du matin, ragots de la Commère, choix difficiles et fins.
import * as T from './terre.js';
import * as Son from './son.js';
import { NATURE, ORDRE, REGIONS, affinite } from './regions.js';
import { ACTES, HUMEUR_CLAN, RANCUNES, SEUIL_AMI, SEUIL_CRAINTE, attitude, effet, phrase, reglee } from './social.js';

const { abs, max, min, round } = Math, lerp = (a, b, k) => a + (b - a) * k;
const maj = s => s.replace(/^./, l => l.toUpperCase());

export function panneaux(u) {
  const { o } = u, { $, insec } = o;
  const el = (tag, plus = {}, ...dans) => { const e = document.createElement(tag); for (const [k, v] of Object.entries(plus)) if (k in e) e[k] = v; else e.setAttribute(k, v); if (plus.textContent) e.textContent = insec(plus.textContent); e.append(...dans.filter(Boolean)); return e; };
  const p_ = txt => el('p', { textContent: txt });
  const bouton = (txt, f, className = 'gros') => el('button', { className, textContent: txt, onclick: () => { Son.reveiller(); Son.jouer('clic'); f(); } });
  /** Petite image, nette sur écran de téléphone. */
  const image = (g, n = 24) => { const k = el('canvas', { width: n * 2, height: n * 2, className: 'picto' }), sol = 'pomme poire prune orange baies viande gibier coquille fleurCadeau poisson noix perle champignon'.split(' ').includes(g); k.style.width = k.style.height = `${n}px`; u.S.picto(k.getContext('2d'), g, n, sol ? n * 1.72 : n, n * (sol ? 1.65 : 1.5)); return k; };
  const visage = (espece, humeur, n = 64) => { const k = el('canvas', { width: n * 2, height: n * 2, className: 'visage' }), i = u.visage(espece, humeur); k.style.width = k.style.height = `${n}px`; if (i) k.getContext('2d').drawImage(i, 0, 0, n * 2, n * 2); return k; };
  const fermer = () => o.aller('jeu');
  function ouvrir(classe, ...dans) { const e = $('panneau-corps'); e.className = `carte ${classe}`; e.replaceChildren(...dans.filter(Boolean)); o.aller('panneau'); e.scrollTop = 0; }
  const humeurDe = P => (P.pop <= 0 ? 'disparu' : attitude(P)), clans = ORDRE.map(r => REGIONS[r].clan);
  const liens = clan => { const l = f => clans.filter(c => c !== clan && f(affinite(clan, c))).map(c => NATURE[c].pl).join(' et les '); return { amis: l(k => k > 0.15), rivaux: l(k => k < 0) }; };
  const croix = () => el('button', { className: 'fermer', 'aria-label': 'Fermer', textContent: '×', onclick: () => { Son.jouer('clic'); fermer(); } });
  /** Le visage d'un peuple et ses deux jauges ; un point d'interrogation tant qu'on n'est pas allé chez lui. Le toucher ouvre son carnet. */
  const portrait = (r, choisi) => {
    const T0 = o.partie.terre, vu = T0.vues.includes(r), C = REGIONS[r].clan, k = el('canvas', { width: 132, height: 132 }); if (vu) u.dessinerClan(k.getContext('2d'), 66, 66, C, T0.peuples[C]);
    return el('button', { className: 'clan', disabled: !vu, 'aria-pressed': choisi, 'aria-label': vu ? NATURE[C].pl : 'Région inconnue', onclick: () => { Son.jouer('clic'); carnet(r); } }, vu ? k : el('b', { textContent: '?' }));
  };

  // ───────────── Carnet ─────────────

  const mesure = (cle, nom, v, seuil) => el('div', { className: `mesure ${cle}`, role: 'img', 'aria-label': `${nom} ${round(v)} sur 100` }, image(cle === 'c' ? 'coeur' : 'eclair', 22), Object.assign(el('i'), { style: `--k:${abs(v) / 100};--s:${seuil / 100}` }), el('b', { textContent: String(round(v)) }));
  const liste = (titre, l) => l.length ? el('div', { className: 'etapes' }, el('h3', { textContent: titre }), ...l.map(e => el('div', { className: e.ok ? 'fait' : '' }, el('span', { textContent: e.txt }), el('b', { textContent: e.ok ? 'Fait' : e.max > 1 ? `${e.n}/${e.max}` : 'À faire' })))) : null;
  function carnet(r = o.monde.region) {
    const m = o.monde, T0 = o.partie.terre, R = REGIONS[r], N = NATURE[R.clan], P = T0.peuples[R.clan], ici = r === m.region && !m.final, at = humeurDe(P), E = ici && !P.issue ? T.etapes(m) : null, L = liens(R.clan);
    const fache = [...P.rancunes].sort((a, b) => b.g - a.g), ligues = T0.ligue.includes(R.clan) && T0.ligue.filter(c => c !== R.clan).map(c => NATURE[c].pl).join(' et les ');
    const colere = fache.length ? el('div', { className: 'etapes rancunes' }, el('h3', { textContent: 'Ils t’en veulent' }), ...fache.slice(0, 4).map(q => el('div', {}, el('span', { textContent: q.n }), el('b', { textContent: RANCUNES[q.g] }))), p_('Chaque jour, une excuse et un cadeau qu’il aime calment un peu les choses. Lui rendre service compte double.')) : null;
    const etat = { allie: 'Vos peuples sont alliés. Chaque matin, ils te laissent un petit déjeuner.', domine: 'Ils t’obéissent et paient un tribut chaque matin. Sous 34 de crainte, ils se révoltent.', disparu: 'Leur village est vide.' }[P.issue];
    const souvenirs = [...P.s].sort((a, b) => b.j - a.j || abs(ACTES[b.a].c) - abs(ACTES[a.a].c)).slice(0, 5).map(q => { const e = effet(R.clan, q); return el('li', { className: e.c > 2 ? 'bon' : e.c < -2 ? 'mauvais' : '' }, el('small', { textContent: q.j === T0.jour ? 'Aujourd’hui' : `Jour ${q.j}` }), maj(phrase(q)) + (q.x > 1 ? ` (${q.x} fois)` : '')); });
    ouvrir('carnet', el('div', { className: 'clans' }, ...ORDRE.map(q => portrait(q, q === r))),
      el('div', { className: 'col' }, el('h2', { textContent: `Les ${N.pl}` }), el('p', { className: `etat ${at}`, textContent: HUMEUR_CLAN[at] }), mesure('c', 'Confiance', P.c, SEUIL_AMI), mesure('k', 'Crainte', P.k, SEUIL_CRAINTE), etat && p_(etat), ligues && el('p', { className: 'etat hostile', textContent: `Ligués contre toi avec les ${ligues}. Fais la paix avec l’un d’eux pour casser la ligue.` }), colere, E && liste('Pour en faire des alliés', E.ami), E && liste('Ou pour les faire plier', E.duel)),
      el('div', { className: 'col' }, el('p', { className: 'coutume', textContent: R.coutume }),
        el('div', { className: 'gouts' }, el('span', { textContent: 'Aiment' }), ...N.aime.slice(0, 7).map(g => image(g, 24))), N.deteste.length ? el('div', { className: 'gouts' }, el('span', { textContent: 'Détestent' }), ...N.deteste.map(g => image(g, 24))) : null,
        el('p', { className: 'liens', textContent: [L.amis && `Amis des ${L.amis}.`, L.rivaux && `Fâchés avec les ${L.rivaux}.`].filter(Boolean).join(' ') }),
        el('h3', { textContent: 'Ce qu’ils retiennent de toi' }), souvenirs.length ? el('ul', {}, ...souvenirs) : p_('Rien du tout, pour l’instant.')),
      croix());
  }

  // ───────────── Carte ─────────────

  const PAYS = { prairie: [46, 132, 'bas'], bois: [115, 30, 'gauche'], crocs: [184, 132, 'haut'], marais: [115, 234, 'cote'] }; // placés comme sur le terrain : on passe de l'un à l'autre à pied
  /** À gauche, la région vue du ciel : où tu es, où aller. À droite, le pays : qui est ami avec qui. */
  function carte() {
    const m = o.monde, T0 = o.partie.terre, ter = m.terrain, j = m.joueur, fond = u.S.plan, W = fond.width, H = fond.height, k = W / ter.L, but = T.objectif(m), t = el('canvas', { width: W, height: H, role: 'img', 'aria-label': `Carte : ${m.R.nom}. Objectif : ${but.txt}` }), c = t.getContext('2d');
    const pion = (x, y, r, coul, f) => { c.beginPath(); c.arc(x, y, r, 0, 7); c.fillStyle = coul; c.fill(); c.lineWidth = 5; c.strokeStyle = '#1d2450'; c.stroke(); f?.(); }, nom = (txt, x, y, px = 25, coul = '#fff') => { const w = u.mesurer(txt, px) / 2 + 8; u.ecrire(txt, max(w, min(W - w, x)), y, px, coul, { sur: c }); };
    const tete = (e, x, y, r) => pion(x, y, r, '#cfeae6', () => { const i = u.visage(e, u.VISAGE[humeurDe(T.peuple(m, e) ?? { pop: 1, c: 0, k: 0 })]); if (i) { c.save(); c.beginPath(); c.arc(x, y, r - 2, 0, 7); c.clip(); c.drawImage(i, x - r, y - r, r * 2, r * 2); c.restore(); } });
    c.drawImage(fond, 0, 0); const V = ter.village, C = ter.carrefour, N = NATURE[m.R.clan];
    for (const a of ter.arbres) if (a.geant && a.n) u.picto(m.R.fruits[0], a.x * k, (a.y - 3) * k, 40, 0, c);
    for (const q of ter.passages) { const x = q.x * k + q.dx * 14, y = q.y * k + q.dy * 14; pion(x, y, 22, '#ffd257', () => u.picto('fleche', x, y, 36, Math.atan2(-q.dy, -q.dx) + Math.PI / 2, c)); nom(REGIONS[q.vers].nom, x, y + (q.dy > 0 ? 50 : -32), 23, '#ffe9a8'); }
    u.picto('taniere', T0.taniere.x * k, T0.taniere.y * k + 14, 19, 0, c); nom('Ta tanière', T0.taniere.x * k, T0.taniere.y * k + 38, 21); if (ter.arene) nom('Arène', ter.arene.x * k, ter.arene.y * k - 16, 21);
    tete(m.R.clan, V.x * k, V.y * k, 34); nom(`Village des ${N.pl}`, V.x * k, V.y * k + 62); if (!m.final) { tete('commere', C.x * k, C.y * k, 25); nom('La Commère', C.x * k, C.y * k + 50, 21); }
    const perdue = o.partie.perdue; if (perdue?.r === m.region) pion(perdue.x * k, perdue.y * k, 14, '#ff9fc0');
    if (but.cible && ![V, ...ter.passages].includes(but.cible)) { const x = but.cible.x * k, y = but.cible.y * k; pion(x, y, 21, but.urgent ? '#ffd257' : '#ffd0e4', () => u.picto(but.g, x, y + (but.g === 'coquille' ? 8 : 0), 32, 0, c)); }
    const X = j.x * k, Y = j.y * k; c.beginPath(); c.moveTo(X, Y + 4); c.lineTo(X - 15, Y - 26); c.lineTo(X + 15, Y - 26); c.closePath(); c.fillStyle = c.strokeStyle = '#1d2450'; c.lineWidth = 10; c.lineJoin = 'round'; c.stroke(); c.fillStyle = '#ff6b5e'; c.fill(); pion(X, Y - 38, 19, '#ff6b5e'); pion(X, Y - 38, 8, '#fff'); nom('Toi', X, Y - 68, 26, '#ffe9a8');

    // Le pays : des traits roses entre amis, des pointillés entre fâchés, en rouge entre ligués
    const F = el('canvas', { width: 460, height: 528, role: 'img', 'aria-label': ORDRE.map(r => { const l = liens(REGIONS[r].clan); return `${NATURE[REGIONS[r].clan].pl}${l.amis ? `, amis des ${l.amis}` : ''}${l.rivaux ? `, fâchés avec les ${l.rivaux}` : ''}`; }).join('. ') }), g = F.getContext('2d'); g.scale(2, 2); g.lineCap = 'round';
    ORDRE.forEach((a, i) => { for (const b of ORDRE.slice(i + 1)) {
      const A = REGIONS[a].clan, B = REGIONS[b].clan, v = affinite(A, B), ligue = T0.ligue.includes(A) && T0.ligue.includes(B) && v > 0, [x0, y0] = PAYS[a], [x1, y1] = PAYS[b], q = v < 0 ? 0.5 : x0 === 115 ? 0.35 : 0.65, x = lerp(x0, x1, q), y = lerp(y0, y1, q); if (v >= 0 && v < 0.15 && !ligue) continue;
      for (const [coul, w] of [['#1d2450', 7], [ligue ? '#ff5a4a' : v > 0 ? '#ff8fb5' : '#b9b3cc', 3.5]]) { g.strokeStyle = coul; g.lineWidth = w; g.setLineDash(v < 0 ? [1, 10] : []); g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); } g.setLineDash([]); u.picto(ligue ? 'griffe' : v > 0 ? 'coeur' : 'brise', x, y, 27, 0, g);
    } });
    const pays = el('div', { className: 'pays' }, F, ...ORDRE.map(r => { const q = PAYS[r], P = T0.peuples[REGIONS[r].clan], vu = T0.vues.includes(r), e = el('div', { className: `lieu ${q[2]}`, style: `left:${q[0]}px;top:${q[1]}px` }, portrait(r, r === m.region), el('div', {}, el('b', { textContent: REGIONS[r].nom }), el('small', { textContent: T0.ligue.includes(REGIONS[r].clan) ? 'Ligués contre toi' : vu ? HUMEUR_CLAN[humeurDe(P)] : 'Terre inconnue' }))); return e; }));
    ouvrir('plan', el('div', { className: 'region-plan' }, el('h2', { textContent: m.R.nom }), t), el('div', { className: 'col' }, pays, el('p', { className: 'legende' }, image('coeur', 18), 'amis entre eux', image('brise', 18), 'fâchés')), croix());
  }

  // ───────────── Matin ─────────────

  function matin(l) {
    const T0 = o.partie.terre; Son.jouer('soin');
    ouvrir('matin', el('h2', { textContent: `Jour ${T0.jour}` }), l.length ? el('ul', {}, ...l.slice(0, 6).map(q => el('li', { className: q.ton }, image({ bon: 'coeur', mauvais: 'brise', neutre: 'note' }[q.ton], 24), el('span', { textContent: q.txt })))) : p_('Une nuit tranquille. Tu te réveilles en pleine forme.'), bouton('Debout !', fermer));
  }

  // ───────────── La Commère ─────────────

  const TUYAUX = { prairie: 'Les Toupis ? Refais leurs gestes, ils fondent à tous les coups.', bois: 'Au Bois Murmure, marche à pas de loup. Ils ont peur de leur ombre, là-bas.', crocs: 'Aux Crocs Rouges, ne baisse jamais les yeux. La bagarre, c’est leur bonjour.', marais: 'Au Marais, tout se marchande. Ne paie jamais le premier prix !' };
  function commere() {
    const p = o.partie, T0 = p.terre, q = T0.echos.at(-1), pret = T.toutRegle(T0) && !T0.final, nouvelle = ORDRE.find(r => !T0.vues.includes(r)), ligue = T0.ligue.map(c => NATURE[c].pl).join(' et les ');
    const ragot = pret ? 'Ils viennent tous ! Les quatre chefs, au même endroit. Je ne raterais ça pour rien au monde.' : ligue ? `Les ${ligue} s’entendent à merveille, ces temps-ci… sur ton dos ! À ta place, je me ferais pardonner.` : nouvelle && (T0.jour + T0.echos.length) % 2 ? TUYAUX[nouvelle] : q ? `On m’a dit que ${phrase(q, true)}. Moi je répète, c’est tout.` : TUYAUX[nouvelle ?? T0.region];
    ouvrir('commere', el('div', { className: 'tete' }, visage('commere', 'rire', 92), el('div', {}, p_(`« ${ragot} »`), T0.amadouee && el('p', { className: 'note', textContent: 'Cette nuit, la Commère dira du bien de toi dans les autres régions.' }))),
      el('div', { className: 'rang' }, bouton('À plus tard !', fermer, 'doux'), pret && bouton('Le Grand Rassemblement', () => { T.rassemblement(p); o.sauver(); u.entrer(); })));
  }

  // ───────────── Choix et dénouements ─────────────

  const OPTIONS = b => { const l = b.n.f ? 'La' : 'Le'; return { epargner: ['L’épargner', 'On s’en souviendra, en bien'], croquer: [`${l} croquer`, 'Un festin… et peut-être des témoins'], humilier: ['L’humilier', 'Plus de crainte, plus de rancune'], relacher: [`${l} relâcher`, 'L’espèce survivra grâce à toi'] }; };
  function choix(m, change) {
    const k = m.choix; if (!change('choix', k)) return; $('choix').hidden = !k; if (!k) return; const { b } = k, D = OPTIONS(b), nom = b.nom ?? b.n.nom;
    $('choix').replaceChildren(el('h2', { textContent: k.type === 'dernier' ? `C’est ${b.n.f ? 'la dernière' : 'le dernier'} ${nom} du pays.` : `${nom} est à ta merci.` }), el('div', { className: 'rang' }, ...k.options.map(id => el('button', { className: `gros ${id}`, onpointerdown: () => { Son.reveiller(); u.voulu.choix = id; }, onclick: () => { u.voulu.choix = id; } }, el('b', { textContent: D[id][0] }), el('small', { textContent: k.type === 'dernier' && id === 'croquer' ? 'Il n’y en aura plus jamais' : id === 'epargner' && k.faute ? 'Mais tu as frappé sans raison : la rancune reste' : D[id][1] })))));
  }
  function region(issue) {
    const m = o.monde, T0 = o.partie.terre, { R } = m, N = NATURE[R.clan], C = NATURE[R.chef], L = liens(R.clan), reste = ORDRE.filter(r => !reglee(T0, r)).length, content = issue === 'allie';
    const titre = { allie: `Les ${N.pl} sont tes alliés !`, domine: `Les ${N.pl} t’obéissent !`, disparu: `Il n’y a plus de ${N.pl}` }[issue];
    const l = { allie: [`${C.nom} a dansé avec toi devant tout le village. Chaque matin, un petit déjeuner t’attendra.`], domine: [`${C.nom} s’incline devant toi. Chaque matin, un tribut t’attendra. Mais la peur retombe vite : si tu te ramollis, ils se révolteront.`], disparu: ['Le village est vide. Même le vent n’ose plus y passer.'] }[issue];
    const echo = [L.amis && (content ? `Leurs amis, les ${L.amis}, t’ouvriront plus facilement les bras.` : `Leurs amis, les ${L.amis}, ne vont pas apprécier.`), L.rivaux && (content ? `Leurs rivaux, les ${L.rivaux}, l’auront en travers de la gorge.` : `Leurs rivaux, les ${L.rivaux}, vont adorer l’histoire.`)].filter(Boolean).join(' ');
    ouvrir('denouement', el('div', { className: 'tete' }, issue === 'disparu' ? null : visage(R.chef, content ? 'content' : 'peur', 92), el('div', {}, el('h2', { textContent: titre }), ...l.map(p_), echo && p_(echo), p_(reste ? `Les chemins, au bout de la carte, mènent aux autres régions. ${reste > 1 ? `Il en reste ${reste}` : 'Il en reste une'}.` : 'Tout le pays a choisi son camp. La Commère prépare quelque chose au carrefour…'))), bouton('Continuer', fermer));
  }
  const FINS = {
    paix: ['La Grande Paix', n => `Les quatre peuples dansent ensemble pour la première fois. ${n} ne commande personne : on suit ${n}, c’est différent.`],
    empire: ['Le Grand Empire', n => `Quatre peuples, une seule patte pour les tenir. On obéit à ${n}… en chuchotant.`],
    mosaique: ['Le Pays aux mille avis', n => `Certains adorent ${n}, d’autres en tremblent, et tout le monde en parle. C’est déjà ça.`],
    silence: ['Le Grand Silence', n => `Des villages entiers ont disparu. ${n} règne sur un pays très, très calme.`],
  };
  function epilogue(type) {
    const p = o.partie, T0 = p.terre, [titre, txt] = FINS[type], amis = clans.reduce((a, c) => a + T0.peuples[c].amis.length, 0);
    ouvrir('denouement', el('h2', { textContent: titre }), p_(txt(p.nom)), p_(`${T0.jour} jours sur la terre ferme, ${p.generation} génération${p.generation > 1 ? 's' : ''}, ${amis} ami${amis > 1 ? 's' : ''}, ${p.morts} mort${p.morts > 1 ? 's' : ''}.`), p_('La suite, l’âge des tribus, arrive bientôt : ta partie continuera d’ici, avec tous ces souvenirs.'),
      el('div', { className: 'rang' }, bouton('Exporter ma partie', o.exporter, 'doux'), bouton('Explorer encore', () => u.entrer())));
  }
  return { carnet, matin, carte, commere, choix, region, epilogue };
}
