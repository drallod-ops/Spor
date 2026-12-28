// Les panneaux de la terre ferme : carnet, nouvelles du matin, carte chez la Commère, choix difficiles et fins.
import * as T from './terre.js';
import * as Son from './son.js';
import { NATURE, ORDRE, REGIONS, affinite } from './regions.js';
import { ACTES, HUMEUR_CLAN, SEUIL_AMI, SEUIL_CRAINTE, attitude, effet, phrase, reglee } from './social.js';

const { abs, round } = Math;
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

  // ───────────── Carnet ─────────────

  const mesure = (cle, nom, v, seuil) => el('div', { className: `mesure ${cle}`, role: 'img', 'aria-label': `${nom} ${round(v)} sur 100` }, image(cle === 'c' ? 'coeur' : 'eclair', 22), Object.assign(el('i'), { style: `--k:${abs(v) / 100};--s:${seuil / 100}` }), el('b', { textContent: String(round(v)) }));
  const liste = (titre, l) => l.length ? el('div', { className: 'etapes' }, el('h3', { textContent: titre }), ...l.map(e => el('div', { className: e.ok ? 'fait' : '' }, el('span', { textContent: e.txt }), el('b', { textContent: e.ok ? 'Fait' : e.max > 1 ? `${e.n}/${e.max}` : 'À faire' })))) : null;
  function carnet(r = o.monde.region) {
    const m = o.monde, T0 = o.partie.terre, R = REGIONS[r], N = NATURE[R.clan], P = T0.peuples[R.clan], ici = r === m.region && !m.final, at = humeurDe(P), E = ici && !P.issue ? T.etapes(m) : null, L = liens(R.clan);
    const onglets = ORDRE.map(q => {
      const vu = T0.vues.includes(q), C = REGIONS[q].clan, k = el('canvas', { width: 132, height: 132 }), b = el('button', { className: 'clan', disabled: !vu, 'aria-pressed': q === r, 'aria-label': vu ? NATURE[C].pl : 'Région inconnue', onclick: () => { Son.jouer('clic'); carnet(q); } }, vu ? k : el('b', { textContent: '?' }));
      if (vu) u.dessinerClan(k.getContext('2d'), 66, 66, C, T0.peuples[C]); return b;
    });
    const etat = { allie: 'Vos peuples sont alliés. Chaque matin, ils te laissent un petit déjeuner.', domine: 'Ils t’obéissent et paient un tribut chaque matin. Sous 34 de crainte, ils se révoltent.', disparu: 'Leur village est vide.' }[P.issue];
    const souvenirs = [...P.s].sort((a, b) => b.j - a.j || abs(ACTES[b.a].c) - abs(ACTES[a.a].c)).slice(0, 5).map(q => { const e = effet(R.clan, q); return el('li', { className: e.c > 2 ? 'bon' : e.c < -2 ? 'mauvais' : '' }, el('small', { textContent: q.j === T0.jour ? 'Aujourd’hui' : `Jour ${q.j}` }), maj(phrase(q)) + (q.x > 1 ? ` (${q.x} fois)` : '')); });
    ouvrir('carnet', el('div', { className: 'clans' }, ...onglets),
      el('div', { className: 'col' }, el('h2', { textContent: `Les ${N.pl}` }), el('p', { className: `etat ${at}`, textContent: HUMEUR_CLAN[at] }), mesure('c', 'Confiance', P.c, SEUIL_AMI), mesure('k', 'Crainte', P.k, SEUIL_CRAINTE), etat && p_(etat), E && liste('Pour en faire des alliés', E.ami), E && liste('Ou pour les faire plier', E.duel)),
      el('div', { className: 'col' }, el('p', { className: 'coutume', textContent: R.coutume }),
        el('div', { className: 'gouts' }, el('span', { textContent: 'Aiment' }), ...N.aime.slice(0, 7).map(g => image(g, 24))), N.deteste.length ? el('div', { className: 'gouts' }, el('span', { textContent: 'Détestent' }), ...N.deteste.map(g => image(g, 24))) : null,
        el('p', { className: 'liens', textContent: [L.amis && `Amis des ${L.amis}.`, L.rivaux && `Fâchés avec les ${L.rivaux}.`].filter(Boolean).join(' ') }),
        el('h3', { textContent: 'Ce qu’ils retiennent de toi' }), souvenirs.length ? el('ul', {}, ...souvenirs) : p_('Rien du tout, pour l’instant.')),
      el('button', { className: 'fermer', 'aria-label': 'Fermer', textContent: '×', onclick: () => { Son.jouer('clic'); fermer(); } }));
  }

  // ───────────── Matin ─────────────

  function matin(l) {
    const T0 = o.partie.terre; Son.jouer('soin');
    ouvrir('matin', el('h2', { textContent: `Jour ${T0.jour}` }), l.length ? el('ul', {}, ...l.slice(0, 6).map(q => el('li', { className: q.ton }, image({ bon: 'coeur', mauvais: 'brise', neutre: 'note' }[q.ton], 24), el('span', { textContent: q.txt })))) : p_('Une nuit tranquille. Tu te réveilles en pleine forme.'), bouton('Debout !', fermer));
  }

  // ───────────── La Commère ─────────────

  const TUYAUX = { prairie: 'Les Toupis ? Refais leurs gestes, ils fondent à tous les coups.', bois: 'Au Bois Murmure, marche à pas de loup. Ils ont peur de leur ombre, là-bas.', crocs: 'Aux Crocs Rouges, ne baisse jamais les yeux. La bagarre, c’est leur bonjour.', marais: 'Au Marais, tout se marchande. Ne paie jamais le premier prix !' };
  function partir(r, final = false) { const p = o.partie; if (final) p.terre.rassemblement = true; const l = T.voyager(p, r); o.sauver(); u.entrer(final ? null : l); }
  function carte() {
    const p = o.partie, T0 = p.terre, q = T0.echos.at(-1), pret = T.toutRegle(T0) && !T0.final, nouvelle = ORDRE.find(r => !T0.vues.includes(r) && T.accessible(T0, r));
    const ragot = pret ? 'Ils viennent tous ! Les quatre chefs, au même endroit. Je ne raterais ça pour rien au monde.' : nouvelle && (T0.jour + T0.echos.length) % 2 ? TUYAUX[nouvelle] : q ? `On m’a dit que ${phrase(q, true)}. Moi je répète, c’est tout.` : TUYAUX[nouvelle ?? T0.region];
    const regions = ORDRE.map(r => { const R = REGIONS[r], P = T0.peuples[R.clan], ouvert = T.accessible(T0, r), vu = T0.vues.includes(r), ici = r === T0.region; return el('button', { className: `region ${r}`, disabled: !ouvert || ici, onclick: () => { Son.jouer('clic'); partir(r); } }, vu ? visage(R.clan, u.VISAGE[humeurDe(P)], 58) : el('span', { className: 'inconnu', textContent: '?' }), el('span', {}, el('b', { textContent: R.nom }), el('small', { textContent: ici ? 'Tu es ici' : !ouvert ? 'Règle d’abord les affaires de la Prairie' : vu ? HUMEUR_CLAN[humeurDe(P)] : 'Terre inconnue' }))); });
    ouvrir('commere', el('div', { className: 'tete' }, visage('commere', 'rire', 72), el('p', { textContent: `« ${ragot} »` })), el('div', { className: 'regions' }, ...regions),
      el('p', { className: 'note', textContent: `Voyager prend une nuit.${p.perdue ? ' Attention : ta pièce perdue resterait ici.' : ''}${T0.amadouee ? ' Cette nuit, la Commère dira du bien de toi.' : ''}` }), el('div', { className: 'rang' }, bouton('Rester ici', fermer, 'doux'), pret && bouton('Le Grand Rassemblement', () => partir('prairie', true))));
  }

  // ───────────── Choix et dénouements ─────────────

  const OPTIONS = b => { const l = b.n.f ? 'La' : 'Le'; return { epargner: ['L’épargner', 'On s’en souviendra, en bien'], croquer: [`${l} croquer`, 'Un festin… et peut-être des témoins'], humilier: ['L’humilier', 'Plus de crainte, plus de rancune'], relacher: [`${l} relâcher`, 'L’espèce survivra grâce à toi'] }; };
  function choix(m, change) {
    const k = m.choix; if (!change('choix', k)) return; $('choix').hidden = !k; if (!k) return; const { b } = k, D = OPTIONS(b), nom = b.nom ?? b.n.nom;
    $('choix').replaceChildren(el('h2', { textContent: k.type === 'dernier' ? `C’est ${b.n.f ? 'la dernière' : 'le dernier'} ${nom} du pays.` : `${nom} est à ta merci.` }), el('div', { className: 'rang' }, ...k.options.map(id => el('button', { className: `gros ${id}`, onpointerdown: () => { Son.reveiller(); u.voulu.choix = id; }, onclick: () => { u.voulu.choix = id; } }, el('b', { textContent: D[id][0] }), el('small', { textContent: k.type === 'dernier' && id === 'croquer' ? 'Il n’y en aura plus jamais' : D[id][1] })))));
  }
  function region(issue) {
    const m = o.monde, T0 = o.partie.terre, { R } = m, N = NATURE[R.clan], C = NATURE[R.chef], L = liens(R.clan), reste = ORDRE.filter(r => !reglee(T0, r)).length, content = issue === 'allie';
    const titre = { allie: `Les ${N.pl} sont tes alliés !`, domine: `Les ${N.pl} t’obéissent !`, disparu: `Il n’y a plus de ${N.pl}` }[issue];
    const l = { allie: [`${C.nom} a dansé avec toi devant tout le village. Chaque matin, un petit déjeuner t’attendra.`], domine: [`${C.nom} s’incline devant toi. Chaque matin, un tribut t’attendra. Mais la peur retombe vite : si tu te ramollis, ils se révolteront.`], disparu: ['Le village est vide. Même le vent n’ose plus y passer.'] }[issue];
    const echo = [L.amis && (content ? `Leurs amis, les ${L.amis}, t’ouvriront plus facilement les bras.` : `Leurs amis, les ${L.amis}, ne vont pas apprécier.`), L.rivaux && (content ? `Leurs rivaux, les ${L.rivaux}, l’auront en travers de la gorge.` : `Leurs rivaux, les ${L.rivaux}, vont adorer l’histoire.`)].filter(Boolean).join(' ');
    ouvrir('denouement', el('div', { className: 'tete' }, issue === 'disparu' ? null : visage(R.chef, content ? 'content' : 'peur', 92), el('div', {}, el('h2', { textContent: titre }), ...l.map(p_), echo && p_(echo), p_(reste ? `La Commère, au carrefour, connaît le chemin des autres régions. ${reste > 1 ? `Il en reste ${reste}` : 'Il en reste une'}.` : 'Tout le pays a choisi son camp. La Commère prépare quelque chose au carrefour…'))), bouton('Continuer', fermer));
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
  return { carnet, matin, carte, choix, region, epilogue };
}
