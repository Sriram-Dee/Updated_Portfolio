/**
 * Plain HTML <canvas> Flappy Rocket game engine (~150 lines, zero game libraries).
 * Clamps dt to avoid tab-switch spikes and persists best score in localStorage.
 */

export const BEST_SCORE_STORAGE_KEY = "portfolio_v3_flappy_best";
export const FLAPPY_LOGICAL_WIDTH = 360;
export const FLAPPY_LOGICAL_HEIGHT = 240;

const GRAVITY = 620;
const THRUST_VELOCITY = -215;
const OBSTACLE_SPEED = 115;
const OBSTACLE_WIDTH = 42;
const GAP_HEIGHT = 88;
const SPAWN_SPACING = 175;
const MAX_DT = 0.032;

export function readBestScore() {
  try {
    const raw = window.localStorage.getItem(BEST_SCORE_STORAGE_KEY);
    const parsed = Number.parseInt(raw ?? "0", 10);
    return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
  } catch {
    return 0;
  }
}

export function writeBestScore(score) {
  try {
    window.localStorage.setItem(BEST_SCORE_STORAGE_KEY, String(score));
  } catch {
    // Ignore storage errors (private mode / quota)
  }
}

export function readThemeColors() {
  const fallback = {
    main: "#0B1220",
    secondary: "#162033",
    accent: "#22D3EE",
    accentTertiary: "#F472B6",
    textPrimary: "#F8FAFC",
  };
  if (typeof document === "undefined" || !window.getComputedStyle) return fallback;
  const styles = window.getComputedStyle(document.documentElement);
  const pick = (name, fb) => styles.getPropertyValue(name).trim() || fb;
  return {
    main: pick("--color-main", fallback.main),
    secondary: pick("--color-secondary", fallback.secondary),
    accent: pick("--color-accent", fallback.accent),
    accentTertiary: pick("--color-accent-tertiary", fallback.accentTertiary),
    textPrimary: pick("--color-text-primary", fallback.textPrimary),
  };
}

export function createFlappyState({
  width = FLAPPY_LOGICAL_WIDTH,
  height = FLAPPY_LOGICAL_HEIGHT,
  reducedMotion = false,
} = {}) {
  return {
    width,
    height,
    reducedMotion,
    status: "idle",
    score: 0,
    bestScore: readBestScore(),
    rocket: { x: 84, y: height / 2, vy: 0, radius: 11 },
    obstacles: [],
    distanceSinceSpawn: SPAWN_SPACING * 0.65,
    stars: Array.from({ length: 14 }, (_, i) => ({
      x: ((i * 53) % width),
      y: ((i * 37) % (height - 20)) + 10,
      size: (i % 2) + 1,
    })),
  };
}

export function startFlappyRun(state) {
  state.status = "playing";
  state.score = 0;
  state.rocket.y = state.height / 2;
  state.rocket.vy = THRUST_VELOCITY * 0.55;
  state.obstacles = [];
  state.distanceSinceSpawn = SPAWN_SPACING * 0.75;
  return state;
}

export function applyRocketThrust(state) {
  if (state.status !== "playing") return false;
  state.rocket.vy = THRUST_VELOCITY;
  return true;
}

function spawnObstacle(state) {
  const margin = 36 + GAP_HEIGHT / 2;
  const span = Math.max(20, state.height - margin * 2);
  const gapY = margin + Math.random() * span;
  state.obstacles.push({
    x: state.width + 12,
    width: OBSTACLE_WIDTH,
    gapY,
    gapHeight: GAP_HEIGHT,
    passed: false,
  });
}

function collidesWithObstacle(rocket, obs) {
  const rx = rocket.x;
  const ry = rocket.y;
  const r = rocket.radius - 1;
  if (rx + r < obs.x || rx - r > obs.x + obs.width) return false;
  const gapTop = obs.gapY - obs.gapHeight / 2;
  const gapBottom = obs.gapY + obs.gapHeight / 2;
  return ry - r < gapTop || ry + r > gapBottom;
}

export function stepFlappyEngine(state, dtSeconds) {
  if (state.status !== "playing") {
    return { scored: false, gameOver: false, score: state.score, bestScore: state.bestScore };
  }

  const dt = Math.min(Math.max(Number.isFinite(dtSeconds) ? dtSeconds : 0, 0), MAX_DT);
  state.rocket.vy += GRAVITY * dt;
  state.rocket.y += state.rocket.vy * dt;

  state.distanceSinceSpawn += OBSTACLE_SPEED * dt;
  if (state.distanceSinceSpawn >= SPAWN_SPACING) {
    state.distanceSinceSpawn = 0;
    spawnObstacle(state);
  }

  let scored = false;
  for (const obs of state.obstacles) {
    obs.x -= OBSTACLE_SPEED * dt;
    if (!obs.passed && obs.x + obs.width / 2 < state.rocket.x) {
      obs.passed = true;
      state.score += 1;
      scored = true;
      if (state.score > state.bestScore) {
        state.bestScore = state.score;
        writeBestScore(state.bestScore);
      }
    }
    if (collidesWithObstacle(state.rocket, obs)) {
      state.status = "gameover";
    }
  }
  state.obstacles = state.obstacles.filter((obs) => obs.x + obs.width > -10);

  if (!state.reducedMotion) {
    for (const star of state.stars) {
      star.x -= 24 * dt;
      if (star.x < 0) star.x = state.width;
    }
  }

  if (
    state.rocket.y - state.rocket.radius <= 0 ||
    state.rocket.y + state.rocket.radius >= state.height
  ) {
    state.rocket.y = Math.min(
      Math.max(state.rocket.y, state.rocket.radius),
      state.height - state.rocket.radius
    );
    state.status = "gameover";
  }

  return {
    scored,
    gameOver: state.status === "gameover",
    score: state.score,
    bestScore: state.bestScore,
  };
}

export function renderFlappyCanvas(ctx, state, colors) {
  const { width, height, rocket, obstacles } = state;
  ctx.fillStyle = colors.main;
  ctx.fillRect(0, 0, width, height);

  if (!state.reducedMotion) {
    ctx.fillStyle = colors.textPrimary;
    ctx.globalAlpha = 0.25;
    for (const star of state.stars) {
      ctx.fillRect(star.x, star.y, star.size, star.size);
    }
    ctx.globalAlpha = 1;
  }

  for (const obs of obstacles) {
    const gapTop = obs.gapY - obs.gapHeight / 2;
    const gapBottom = obs.gapY + obs.gapHeight / 2;
    ctx.fillStyle = colors.secondary;
    ctx.strokeStyle = colors.accent;
    ctx.lineWidth = 2;
    ctx.fillRect(obs.x, 0, obs.width, gapTop);
    ctx.strokeRect(obs.x, 0, obs.width, gapTop);
    ctx.fillRect(obs.x, gapBottom, obs.width, height - gapBottom);
    ctx.strokeRect(obs.x, gapBottom, obs.width, height - gapBottom);
  }

  // Draw rocket
  ctx.save();
  ctx.translate(rocket.x, rocket.y);
  const tilt = state.reducedMotion ? 0 : Math.min(Math.max(rocket.vy * 0.0018, -0.45), 0.55);
  ctx.rotate(tilt);

  if (!state.reducedMotion && state.status === "playing") {
    ctx.fillStyle = colors.accentTertiary;
    ctx.beginPath();
    ctx.moveTo(-12, -4);
    ctx.lineTo(-22, 0);
    ctx.lineTo(-12, 4);
    ctx.closePath();
    ctx.fill();
  }

  ctx.fillStyle = colors.accent;
  ctx.beginPath();
  ctx.moveTo(14, 0);
  ctx.lineTo(-8, -9);
  ctx.lineTo(-11, 0);
  ctx.lineTo(-8, 9);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = colors.main;
  ctx.beginPath();
  ctx.arc(2, 0, 3.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}
