/**
 * Générateurs de grilles pour les deux jeux autonomes du cours.
 *
 * H5P génère ces grilles dans le navigateur, avec une taille fixe (15×15 pour le
 * mot croisé) inutilisable sur téléphone. On les calcule donc à la compilation :
 * résultat déterministe, taille maîtrisée, et vérifiable par les tests.
 */

/** PRNG déterministe (mulberry32) : même graine -> même grille. */
export function makeRng(seed) {
  let a = seed >>> 0;
  return function rng() {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const shuffle = (list, rng) => {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
};

const upper = (word) => word.trim().toLocaleUpperCase("lt");

/* ------------------------------------------------------------------ */
/* Mots croisés                                                        */
/* ------------------------------------------------------------------ */

/**
 * Place les mots en croisant les lettres, sans jamais créer de mot parasite.
 * Retourne { grid, entries, width, height } ou null si la graine échoue.
 */
function tryCrossword(words, rng) {
  const placed = []; // { word, row, col, dir }
  const cells = new Map(); // "r,c" -> lettre

  const key = (r, c) => `${r},${c}`;
  const at = (r, c) => cells.get(key(r, c)) ?? null;

  const longest = [...words].sort((a, b) => b.length - a.length)[0];
  placed.push({ word: longest, row: 0, col: 0, dir: "across" });
  [...longest].forEach((ch, i) => cells.set(key(0, i), ch));

  const fits = (word, row, col, dir) => {
    const dr = dir === "down" ? 1 : 0;
    const dc = dir === "across" ? 1 : 0;
    // la case avant et après le mot doivent être vides
    if (at(row - dr, col - dc)) return false;
    if (at(row + dr * word.length, col + dc * word.length)) return false;
    let crossings = 0;
    for (let i = 0; i < word.length; i++) {
      const r = row + dr * i;
      const c = col + dc * i;
      const existing = at(r, c);
      if (existing) {
        if (existing !== word[i]) return false;
        crossings++;
        continue;
      }
      // pas de voisin latéral, sinon on forme un mot involontaire
      if (dir === "across") {
        if (at(r - 1, c) || at(r + 1, c)) return false;
      } else if (at(r, c - 1) || at(r, c + 1)) {
        return false;
      }
    }
    return crossings;
  };

  for (const word of shuffle(
    words.filter((w) => w !== longest),
    rng,
  )) {
    let best = null;
    for (const entry of placed) {
      const dr = entry.dir === "down" ? 1 : 0;
      const dc = entry.dir === "across" ? 1 : 0;
      for (let i = 0; i < entry.word.length; i++) {
        const r = entry.row + dr * i;
        const c = entry.col + dc * i;
        const letter = entry.word[i];
        for (let j = 0; j < word.length; j++) {
          if (word[j] !== letter) continue;
          const dir = entry.dir === "across" ? "down" : "across";
          const row = dir === "down" ? r - j : r;
          const col = dir === "across" ? c - j : c;
          const crossings = fits(word, row, col, dir);
          if (!crossings) continue;
          // compacité : on pénalise l'agrandissement de la boîte englobante
          const rows = [...cells.keys()].map((k) => Number(k.split(",")[0]));
          const cols = [...cells.keys()].map((k) => Number(k.split(",")[1]));
          const endRow = row + (dir === "down" ? word.length - 1 : 0);
          const endCol = col + (dir === "across" ? word.length - 1 : 0);
          const height =
            Math.max(...rows, row, endRow) - Math.min(...rows, row) + 1;
          const width =
            Math.max(...cols, col, endCol) - Math.min(...cols, col) + 1;
          const score = crossings * 4 - height * width * 0.06;
          if (!best || score > best.score)
            best = { row, col, dir, crossings, score };
        }
      }
    }
    if (!best) return null;
    placed.push({ word, row: best.row, col: best.col, dir: best.dir });
    const dr = best.dir === "down" ? 1 : 0;
    const dc = best.dir === "across" ? 1 : 0;
    for (let i = 0; i < word.length; i++)
      cells.set(key(best.row + dr * i, best.col + dc * i), word[i]);
  }

  const rows = [...cells.keys()].map((k) => Number(k.split(",")[0]));
  const cols = [...cells.keys()].map((k) => Number(k.split(",")[1]));
  const minR = Math.min(...rows);
  const minC = Math.min(...cols);
  const height = Math.max(...rows) - minR + 1;
  const width = Math.max(...cols) - minC + 1;

  const grid = Array.from({ length: height }, () =>
    Array.from({ length: width }, () => null),
  );
  for (const [k, letter] of cells) {
    const [r, c] = k.split(",").map(Number);
    grid[r - minR][c - minC] = letter;
  }

  const entries = placed.map((p) => ({
    answer: p.word,
    dir: p.dir,
    row: p.row - minR,
    col: p.col - minC,
  }));

  return { grid, entries, width, height };
}

/**
 * @param {{clue: string, answer: string}[]} clues
 * @param {number} seed
 */
export function generateCrossword(clues, seed = 42) {
  const words = clues.map((c) => upper(c.answer)).filter(Boolean);
  const clean = clues
    .map((c, i) => ({ clue: c.clue, answer: words[i] }))
    .filter((c) => c.answer);

  let bestResult = null;
  let bestScore = Infinity;
  for (let attempt = 0; attempt < 40; attempt++) {
    const rng = makeRng(seed + attempt);
    const result = tryCrossword(words, rng);
    if (!result) continue;
    // on préfère une grille proche du carré : plus lisible sur téléphone
    const score =
      Math.max(result.width, result.height) * 100 +
      result.width * result.height;
    if (score < bestScore) {
      bestScore = score;
      bestResult = result;
    }
  }
  {
    const result = bestResult;
    if (!result)
      return { width: 0, height: 0, grid: [], entries: [], unplaced: clean };

    // numérotation classique : lecture ligne par ligne des débuts de mot
    const numbered = result.entries
      .map((e) => ({
        ...e,
        clue: clean.find((c) => c.answer === e.answer)?.clue ?? "",
        number: 0,
      }))
      .sort((a, b) => a.row - b.row || a.col - b.col);

    let current = 0;
    let lastKey = "";
    for (const entry of numbered) {
      const k = `${entry.row},${entry.col}`;
      if (k !== lastKey) {
        current++;
        lastKey = k;
      }
      entry.number = current;
    }

    return {
      width: result.width,
      height: result.height,
      grid: result.grid,
      entries: numbered,
      unplaced: clean.filter(
        (c) => !result.entries.some((e) => e.answer === c.answer),
      ),
    };
  }
}

/* ------------------------------------------------------------------ */
/* Mots mêlés                                                          */
/* ------------------------------------------------------------------ */

const DIRECTIONS = [
  [0, 1],
  [1, 0],
  [1, 1],
  [-1, 1],
  [0, -1],
  [-1, 0],
  [-1, -1],
  [1, -1],
];

/**
 * Grille de mots mêlés, 8 directions. Taille calculée pour rester lisible sur
 * téléphone (12×12 par défaut au lieu de 15×15 chez H5P).
 */
export function generateFindWords(words, seed = 7) {
  const list = words.map(upper).filter(Boolean);
  const longest = Math.max(...list.map((w) => w.length));
  const letters = list.reduce((n, w) => n + w.length, 0);
  const size = Math.max(longest + 2, Math.ceil(Math.sqrt(letters * 1.9)), 10);

  for (let attempt = 0; attempt < 60; attempt++) {
    const rng = makeRng(seed + attempt);
    const grid = Array.from({ length: size }, () =>
      Array.from({ length: size }, () => ""),
    );
    const placed = [];
    let ok = true;

    for (const word of shuffle(list, rng)) {
      let done = false;
      for (let tries = 0; tries < 400 && !done; tries++) {
        const [dr, dc] = DIRECTIONS[Math.floor(rng() * DIRECTIONS.length)];
        const row = Math.floor(rng() * size);
        const col = Math.floor(rng() * size);
        const endR = row + dr * (word.length - 1);
        const endC = col + dc * (word.length - 1);
        if (endR < 0 || endR >= size || endC < 0 || endC >= size) continue;

        let fits = true;
        for (let i = 0; i < word.length; i++) {
          const cell = grid[row + dr * i][col + dc * i];
          if (cell && cell !== word[i]) {
            fits = false;
            break;
          }
        }
        if (!fits) continue;

        for (let i = 0; i < word.length; i++)
          grid[row + dr * i][col + dc * i] = word[i];
        placed.push({ word, row, col, dr, dc });
        done = true;
      }
      if (!done) {
        ok = false;
        break;
      }
    }
    if (!ok) continue;

    const pool = [...new Set(list.join(""))];
    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        if (!grid[r][c]) grid[r][c] = pool[Math.floor(rng() * pool.length)];
      }
    }
    return { size, grid, words: list };
  }

  return { size: 0, grid: [], words: list };
}
