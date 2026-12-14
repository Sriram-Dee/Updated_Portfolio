/**
 * Pure spring-pendulum physics helpers for the draggable PhoneOnCable interaction.
 * Designed for ref-based `requestAnimationFrame` updates with zero React re-renders per frame.
 */

export const PHONE_PHYSICS_DEFAULTS = Object.freeze({
  restLength: 46,
  maxStretch: 120,
  stiffness: 185,
  damping: 11.5,
  idleEpsilon: 0.15,
  maxDt: 0.032,
  phoneWidth: 30,
  phoneHeight: 50,
});

function clampValue(value, min, max) {
  return Math.min(Math.max(value, min), max);
}

/**
 * Create initial mutable spring state anchored at `(0, restLength)`.
 */
export function createSpringState(config = {}) {
  const restLength = config.restLength ?? PHONE_PHYSICS_DEFAULTS.restLength;
  return {
    x: 0,
    y: restLength,
    vx: 0,
    vy: 0,
    angle: 0,
    isDragging: false,
    dragOffsetX: 0,
    dragOffsetY: 0,
    settled: true,
  };
}

/**
 * Clamp phone offset `(x, y)` from the hand anchor within safe cable reach.
 */
export function clampToCableReach(
  x,
  y,
  maxReach = PHONE_PHYSICS_DEFAULTS.maxStretch
) {
  const dist = Math.hypot(x, y);
  if (dist <= maxReach || dist === 0) {
    return { x, y };
  }
  const scale = maxReach / dist;
  return {
    x: x * scale,
    y: y * scale,
  };
}

/**
 * Apply an instantaneous velocity impulse (e.g. keyboard nudge) to the phone.
 */
export function applyImpulse(state, impulseX, impulseY) {
  state.vx += impulseX;
  state.vy += impulseY;
  state.settled = false;
  return state;
}

/**
 * Advance the spring-pendulum solver by `dtSeconds` (clamped to `maxDt`).
 * Marks `state.settled = true` when displacement and velocity drop below `idleEpsilon`.
 */
export function stepSpringPhysics(state, dtSeconds, config = {}) {
  const restLength = config.restLength ?? PHONE_PHYSICS_DEFAULTS.restLength;
  const stiffness = config.stiffness ?? PHONE_PHYSICS_DEFAULTS.stiffness;
  const damping = config.damping ?? PHONE_PHYSICS_DEFAULTS.damping;
  const idleEpsilon = config.idleEpsilon ?? PHONE_PHYSICS_DEFAULTS.idleEpsilon;
  const maxDt = config.maxDt ?? PHONE_PHYSICS_DEFAULTS.maxDt;
  const maxStretch = config.maxStretch ?? PHONE_PHYSICS_DEFAULTS.maxStretch;

  const dt = clampValue(Number.isFinite(dtSeconds) ? dtSeconds : 0, 0, maxDt);

  if (state.isDragging) {
    state.angle = clampValue(-state.x * 0.22 - state.vx * 0.025, -34, 34);
    state.settled = false;
    return state;
  }

  const dx = state.x;
  const dy = state.y - restLength;
  const ax = -stiffness * dx - damping * state.vx;
  const ay = -stiffness * dy - damping * state.vy;

  state.vx += ax * dt;
  state.vy += ay * dt;
  state.x += state.vx * dt;
  state.y += state.vy * dt;

  const clamped = clampToCableReach(state.x, state.y, maxStretch * 1.25);
  state.x = clamped.x;
  state.y = clamped.y;

  state.angle = clampValue(-state.x * 0.24 - state.vx * 0.03, -35, 35);

  const distFromRest = Math.hypot(state.x, state.y - restLength);
  const speed = Math.hypot(state.vx, state.vy);

  if (distFromRest < idleEpsilon && speed < idleEpsilon) {
    state.x = 0;
    state.y = restLength;
    state.vx = 0;
    state.vy = 0;
    state.angle = 0;
    state.settled = true;
  } else {
    state.settled = false;
  }

  return state;
}

/**
 * Compute the SVG coordinates of the phone's top USB-C port after rotation.
 */
export function computePhonePortPosition(
  anchorX,
  anchorY,
  state,
  phoneHeight = PHONE_PHYSICS_DEFAULTS.phoneHeight
) {
  const rad = (state.angle * Math.PI) / 180;
  const halfHeight = phoneHeight / 2;
  return {
    portX: anchorX + state.x + Math.sin(rad) * halfHeight,
    portY: anchorY + state.y - Math.cos(rad) * halfHeight,
  };
}

/**
 * Build a quadratic Bezier SVG path string from the stationary hand anchor
 * to the moving phone top port, adding natural slack when near rest.
 */
export function computeCablePath(
  anchorX,
  anchorY,
  phoneTopX,
  phoneTopY,
  restLength = PHONE_PHYSICS_DEFAULTS.restLength
) {
  const dx = phoneTopX - anchorX;
  const dy = phoneTopY - anchorY;
  const dist = Math.hypot(dx, dy);
  const slack = Math.max(0, restLength - dist) * 0.45;
  const cx = anchorX + dx * 0.5 + (dx >= 0 ? -slack * 0.35 : slack * 0.35);
  const cy = anchorY + dy * 0.5 + slack + 6;

  return `M ${anchorX.toFixed(2)} ${anchorY.toFixed(2)} Q ${cx.toFixed(2)} ${cy.toFixed(2)} ${phoneTopX.toFixed(2)} ${phoneTopY.toFixed(2)}`;
}
