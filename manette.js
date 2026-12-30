// La manette de gauche, sans l'écran : parmi les doigts posés, lequel dirige ?
// La main qui tient le téléphone frôle l'écran, et l'iPhone oublie parfois d'annoncer qu'un doigt s'est levé :
// aucun contact ne doit confisquer la manette. Elle suit donc le dernier doigt qui a vraiment glissé.
const { hypot, max } = Math, GLISSE = 10;
export const PORTEE = 52;

export function manette() {
  const doigts = new Map(); let tient = null;
  return {
    /** Le doigt qui dirige, ou null : son centre x0, y0 et sa direction x, y entre -1 et 1. */
    get tient() { return tient; },
    connait: id => doigts.has(id),
    /** timide : contact douteux (né au bord de l'écran, ou déjà là avant). Il ne dirige qu'en glissant, et seulement si personne ne dirige. */
    poser(id, X, Y, timide = false) { const q = { id, timide, x0: X, y0: Y, rx: X, ry: Y, x: 0, y: 0 }; doigts.set(id, q); if (!tient && !timide) tient = q; },
    glisser(id, X, Y) {
      const q = doigts.get(id); if (!q) return;
      const dx = X - q.x0, dy = Y - q.y0, d = hypot(dx, dy), n = max(PORTEE, d);
      if (d > PORTEE) { q.x0 += dx * (1 - PORTEE / d); q.y0 += dy * (1 - PORTEE / d); } // le manche suit le pouce
      q.x = dx / n; q.y = dy / n;
      if (q === tient || hypot(X - q.rx, Y - q.ry) < GLISSE || (tient && q.timide)) return;
      tient = q; for (const o of doigts.values()) { o.rx = o.x0 + o.x * PORTEE; o.ry = o.y0 + o.y * PORTEE; } // pour reprendre la main, les autres devront glisser à leur tour
    },
    lever(id) { doigts.delete(id); if (tient?.id === id) tient = null; },
    vider() { doigts.clear(); tient = null; },
  };
}
