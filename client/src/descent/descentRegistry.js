/**
 * Lightweight, zero-GSAP registry coordinating hero seated character visibility
 * and external HeroCharacterSlot registration across `Hero`, `PhoneOnCable`,
 * and `DescentStage`. Keeping this module GSAP-free allows `Hero` to render on
 * initial paint while `DescentStage` + GSAP lazy-load after first paint.
 */

let heroSeatedState = { visible: true, opacity: 1 };
let lastNotifiedOpacity = 1;
let lastNotifiedVisible = true;
const visibilityListeners = new Set();

let externalHeroSlotRefs = null;
const slotPresenceListeners = new Set();

export function notifyHeroSeatedVisibility(visible, opacity, force = false) {
  const rounded = Math.round(opacity * 20) / 20;
  if (
    !force &&
    visible === lastNotifiedVisible &&
    Math.abs(rounded - lastNotifiedOpacity) < 0.05
  ) {
    return;
  }
  lastNotifiedVisible = visible;
  lastNotifiedOpacity = rounded;
  heroSeatedState = { visible, opacity: Number(opacity.toFixed(3)) };
  visibilityListeners.forEach((listener) => {
    try {
      listener(heroSeatedState);
    } catch {
      // Ignore subscriber errors to keep scroll loop isolated
    }
  });
}

export function subscribeHeroSeatedVisibility(callback) {
  if (typeof callback !== "function") {
    return () => {};
  }
  visibilityListeners.add(callback);
  callback({ ...heroSeatedState });
  return () => {
    visibilityListeners.delete(callback);
  };
}

export function getHeroSeatedVisibility() {
  return { ...heroSeatedState };
}

export function registerHeroCharacterSlot(refs) {
  externalHeroSlotRefs = refs;
  slotPresenceListeners.forEach((listener) => listener(Boolean(refs)));
  return () => {
    if (externalHeroSlotRefs === refs) {
      externalHeroSlotRefs = null;
      slotPresenceListeners.forEach((listener) => listener(false));
    }
  };
}

export function subscribeHeroSlotPresence(callback) {
  if (typeof callback !== "function") {
    return () => {};
  }
  slotPresenceListeners.add(callback);
  callback(Boolean(externalHeroSlotRefs));
  return () => {
    slotPresenceListeners.delete(callback);
  };
}

export function getExternalHeroSlotRefs() {
  return externalHeroSlotRefs;
}
