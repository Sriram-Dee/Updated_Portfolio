/**
 * Shared contract for character pose assets, dimensions, and the hero phone
 * attachment anchor coordinates (`specs/04-descent.md` R2 & R4).
 */

export const CHARACTER_DIMENSIONS = Object.freeze({
  width: 1200,
  height: 1600,
});

export const CHARACTER_ASPECT_RATIO = 3 / 4;

/**
 * Normalized and pixel coordinates for the empty right hand in `seated.webp`
 * where the draggable phone charger cable attaches.
 */
export const CHARACTER_PHONE_ANCHOR = Object.freeze({
  xPct: 72,
  yPct: 54,
  xPx: 864,
  yPx: 864,
});

export const CHARACTER_POSES = Object.freeze({
  seated: '/images/character/seated.webp',
  chairEmpty: '/images/character/chair-empty.webp',
  fall1: '/images/character/fall-1.webp',
  fall2: '/images/character/fall-2.webp',
  fall3: '/images/character/fall-3.webp',
  fall4: '/images/character/fall-4.webp',
  landed: '/images/character/landed.webp',
});
