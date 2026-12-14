/**
 * Shared contract for character pose assets, dimensions, hero phone attachment
 * coordinates, and Chrome-Dino runner frames (`specs/04-descent.md`).
 */

export const CHARACTER_DIMENSIONS = Object.freeze({
  width: 1200,
  height: 1600,
});

export const CHARACTER_ASPECT_RATIO = 3 / 4;

/**
 * Normalized and pixel coordinates for Sriram's outstretched right hand in
 * `seated.webp` (viewer's left side of chair) where the phone cable attaches.
 */
export const CHARACTER_PHONE_ANCHOR = Object.freeze({
  xPct: 10.5,
  yPct: 36.56,
  xPx: 126,
  yPx: 585,
});

export const CHARACTER_POSES = Object.freeze({
  seated: "/images/character/seated.webp",
  chairEmpty: "/images/character/chair-empty.webp",
  fall1: "/images/character/fall-1.webp",
  fall2: "/images/character/fall-2.webp",
  fall3: "/images/character/fall-3.webp",
  fall4: "/images/character/fall-4.webp",
  fall5: "/images/character/fall-5.webp",
  fall6: "/images/character/fall-6.webp",
  fall7: "/images/character/fall-7.webp",
  fall8: "/images/character/fall-8.webp",
  fall9: "/images/character/fall-9.webp",
  fall10: "/images/character/fall-10.webp",
  landed: "/images/character/landed.webp",
  idle: "/images/character/idle.webp",
});

export const RUNNER_POSES = Object.freeze({
  run1: "/images/character/runner-run-1.webp",
  run2: "/images/character/runner-run-2.webp",
  jump: "/images/character/runner-jump.webp",
  duck: "/images/character/runner-duck.webp",
});
