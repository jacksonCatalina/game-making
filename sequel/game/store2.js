// What the game remembers after you close it.
export const book = (() => { let d = {}; try { d = JSON.parse(localStorage.getItem('bb2') || '{}'); } catch (e) {} for (const k of ['ends', 'deaths', 'met', 'minis']) d[k] ??= {}; d.duane ??= 4; d.nights ??= 0; return d; })();
export const keep = () => { try { localStorage.setItem('bb2', JSON.stringify(book)); } catch (e) {} };
export const met = id => { book.met[id] = (book.met[id] || 0) + 1; keep(); };
