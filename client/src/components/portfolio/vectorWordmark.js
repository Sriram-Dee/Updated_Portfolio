// Geometric heavy-display SVG vector glyph definitions (120-unit cap height)
// Each glyph provides closed `fill` paths (evenodd) and individual `strokes`
// subpaths so GSAP DrawSVGPlugin traces outer contours and inner counters cleanly.

const GLYPHS = {
  S: {
    w: 96,
    strokes: [
      "M 89 34 C 89 12, 74 2, 49 2 C 19 2, 6 15, 6 34 C 6 53, 18 62, 45 67 L 56 69 C 68 71, 72 76, 72 84 C 72 93, 63 98, 49 98 C 34 98, 27 92, 26 81 L 4 81 C 4 106, 21 118, 49 118 C 80 118, 94 105, 94 84 C 94 65, 81 55, 55 50 L 44 48 C 32 46, 28 41, 28 33 C 28 24, 36 20, 49 20 C 61 20, 67 25, 68 34 Z",
    ],
  },
  R: {
    w: 98,
    strokes: [
      "M 8 2 L 62 2 C 84 2, 95 14, 95 36 C 95 52, 86 63, 71 67 L 96 118 L 69 118 L 47 71 L 34 71 L 34 118 L 8 118 Z",
      "M 34 23 L 57 23 C 66 23, 70 28, 70 37 C 70 46, 66 51, 57 51 L 34 51 Z",
    ],
  },
  I: {
    w: 40,
    strokes: ["M 7 2 L 33 2 L 33 118 L 7 118 Z"],
  },
  A: {
    w: 104,
    strokes: [
      "M 37 2 L 67 2 L 100 118 L 74 118 L 68 96 L 36 96 L 30 118 L 4 118 Z",
      "M 52 28 L 41 76 L 63 76 Z",
    ],
  },
  M: {
    w: 114,
    strokes: [
      "M 6 2 L 36 2 L 57 68 L 78 2 L 108 2 L 108 118 L 84 118 L 84 42 L 65 96 L 49 96 L 30 42 L 30 118 L 6 118 Z",
    ],
  },
  B: {
    w: 96,
    strokes: [
      "M 8 2 L 58 2 C 80 2, 90 13, 90 31 C 90 44, 83 53, 72 57 C 85 61, 93 71, 93 86 C 93 106, 80 118, 57 118 L 8 118 Z",
      "M 33 22 L 53 22 C 62 22, 66 26, 66 34 C 66 42, 62 47, 53 47 L 33 47 Z",
      "M 33 68 L 55 68 C 65 68, 69 74, 69 83 C 69 92, 65 98, 55 98 L 33 98 Z",
    ],
  },
  C: {
    w: 94,
    strokes: [
      "M 90 40 L 66 40 C 64 28, 57 22, 47 22 C 35 22, 30 34, 30 60 C 30 86, 35 98, 47 98 C 58 98, 65 91, 67 78 L 91 78 C 89 104, 72 118, 47 118 C 19 118, 5 96, 5 60 C 5 24, 19 2, 47 2 C 72 2, 88 15, 90 40 Z",
    ],
  },
  D: {
    w: 98,
    strokes: [
      "M 8 2 L 52 2 C 80 2, 94 22, 94 60 C 94 98, 80 118, 52 118 L 8 118 Z",
      "M 33 23 L 49 23 C 62 23, 68 35, 68 60 C 68 85, 62 97, 49 97 L 33 97 Z",
    ],
  },
  E: {
    w: 88,
    strokes: [
      "M 8 2 L 84 2 L 84 24 L 34 24 L 34 48 L 78 48 L 78 69 L 34 69 L 34 96 L 85 96 L 85 118 L 8 118 Z",
    ],
  },
  F: {
    w: 84,
    strokes: [
      "M 8 2 L 81 2 L 81 24 L 34 24 L 34 49 L 74 49 L 74 71 L 34 71 L 34 118 L 8 118 Z",
    ],
  },
  G: {
    w: 98,
    strokes: [
      "M 92 38 L 67 38 C 65 27, 58 22, 48 22 C 35 22, 30 34, 30 60 C 30 86, 36 98, 50 98 C 62 98, 68 91, 70 77 L 50 77 L 50 56 L 94 56 L 94 118 L 75 118 L 73 105 C 66 114, 57 118, 46 118 C 19 118, 5 96, 5 60 C 5 24, 20 2, 48 2 C 74 2, 89 15, 92 38 Z",
    ],
  },
  H: {
    w: 96,
    strokes: [
      "M 8 2 L 34 2 L 34 48 L 62 48 L 62 2 L 88 2 L 88 118 L 62 118 L 62 71 L 34 71 L 34 118 L 8 118 Z",
    ],
  },
  J: {
    w: 78,
    strokes: [
      "M 46 2 L 72 2 L 72 78 C 72 104, 58 118, 35 118 C 14 118, 4 106, 4 86 L 4 78 L 28 78 L 28 84 C 28 93, 31 98, 37 98 C 44 98, 46 92, 46 80 Z",
    ],
  },
  K: {
    w: 96,
    strokes: [
      "M 8 2 L 34 2 L 34 47 L 64 2 L 94 2 L 58 55 L 96 118 L 66 118 L 40 72 L 34 80 L 34 118 L 8 118 Z",
    ],
  },
  L: {
    w: 82,
    strokes: ["M 8 2 L 34 2 L 34 95 L 80 95 L 80 118 L 8 118 Z"],
  },
  N: {
    w: 98,
    strokes: [
      "M 8 2 L 36 2 L 66 72 L 66 2 L 90 2 L 90 118 L 64 118 L 32 45 L 32 118 L 8 118 Z",
    ],
  },
  O: {
    w: 100,
    strokes: [
      "M 50 2 C 80 2, 95 24, 95 60 C 95 96, 80 118, 50 118 C 20 118, 5 96, 5 60 C 5 24, 20 2, 50 2 Z",
      "M 50 22 C 36 22, 30 35, 30 60 C 30 85, 36 98, 50 98 C 64 98, 70 85, 70 60 C 70 35, 64 22, 50 22 Z",
    ],
  },
  P: {
    w: 92,
    strokes: [
      "M 8 2 L 59 2 C 81 2, 90 15, 90 38 C 90 61, 80 74, 58 74 L 34 74 L 34 118 L 8 118 Z",
      "M 34 23 L 54 23 C 62 23, 66 28, 66 38 C 66 48, 62 53, 54 53 L 34 53 Z",
    ],
  },
  Q: {
    w: 100,
    strokes: [
      "M 50 2 C 80 2, 95 24, 95 60 C 95 96, 80 118, 50 118 C 20 118, 5 96, 5 60 C 5 24, 20 2, 50 2 Z",
      "M 50 22 C 36 22, 30 35, 30 60 C 30 85, 36 98, 50 98 C 64 98, 70 85, 70 60 C 70 35, 64 22, 50 22 Z",
    ],
  },
  T: {
    w: 90,
    strokes: [
      "M 4 2 L 86 2 L 86 25 L 58 25 L 58 118 L 32 118 L 32 25 L 4 25 Z",
    ],
  },
  U: {
    w: 96,
    strokes: [
      "M 8 2 L 34 2 L 34 74 C 34 90, 39 97, 48 97 C 57 97, 62 90, 62 74 L 62 2 L 88 2 L 88 74 C 88 103, 73 118, 48 118 C 23 118, 8 103, 8 74 Z",
    ],
  },
  V: {
    w: 100,
    strokes: [
      "M 4 2 L 32 2 L 50 86 L 68 2 L 96 2 L 64 118 L 36 118 Z",
    ],
  },
  W: {
    w: 124,
    strokes: [
      "M 4 2 L 30 2 L 41 79 L 54 2 L 70 2 L 83 79 L 94 2 L 120 2 L 96 118 L 71 118 L 62 56 L 53 118 L 28 118 Z",
    ],
  },
  X: {
    w: 96,
    strokes: [
      "M 6 2 L 35 2 L 48 40 L 61 2 L 90 2 L 63 59 L 92 118 L 63 118 L 48 79 L 33 118 L 4 118 L 33 59 Z",
    ],
  },
  Y: {
    w: 94,
    strokes: [
      "M 4 2 L 33 2 L 47 47 L 61 2 L 90 2 L 60 72 L 60 118 L 34 118 L 34 72 Z",
    ],
  },
  Z: {
    w: 90,
    strokes: [
      "M 7 2 L 85 2 L 85 24 L 38 95 L 86 95 L 86 118 L 5 118 L 5 96 L 52 25 L 7 25 Z",
    ],
  },
};

const FALLBACK_GLYPH = {
  w: 64,
  strokes: ["M 8 8 L 56 8 L 56 112 L 8 112 Z", "M 22 24 L 42 24 L 42 96 L 22 96 Z"],
};

/**
 * Computes positioned SVG glyph items and viewBox dimensions for DrawSVG wordmarks.
 */
export function buildVectorWordmarkLayout(word = "SRIRAM", gap = 10) {
  const upper = String(word || "SRIRAM")
    .trim()
    .toUpperCase();
  const letters = [];
  let cursorX = 0;

  for (let i = 0; i < upper.length; i += 1) {
    const ch = upper[i];
    if (ch === " ") {
      cursorX += 28;
      continue;
    }
    const def = GLYPHS[ch] || FALLBACK_GLYPH;
    letters.push({
      key: `${ch}-${i}`,
      char: ch,
      x: cursorX,
      w: def.w,
      h: 120,
      fillD: def.strokes.join(" "),
      strokes: def.strokes,
    });
    cursorX += def.w + gap;
  }

  const totalWidth = Math.max(120, cursorX - (letters.length ? gap : 0));
  return {
    letters,
    width: totalWidth,
    height: 120,
  };
}
