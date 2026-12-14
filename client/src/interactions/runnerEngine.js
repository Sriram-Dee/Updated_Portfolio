/**
 * Plain HTML <canvas> Chrome-Dino-style endless runner engine starring Sriram's
 * custom character sprites. Clamps `dt` to prevent tab-switch spikes and
 * persists best score in localStorage.
 */

export const RUNNER_BEST_SCORE_KEY = "portfolio_v3_runner_best";
export const RUNNER_LOGICAL_WIDTH = 920;
export const RUNNER_LOGICAL_HEIGHT = 240;
export const RUNNER_GROUND_Y = 204;

const GRAVITY = 1950;
const FAST_FALL_GRAVITY = 4200;
const JUMP_VELOCITY = -620;
const BASE_SPEED = 310;
const MAX_SPEED = 620;
const MAX_DT = 0.032;

export function readRunnerBestScore() {
  try {
    const raw = window.localStorage.getItem(RUNNER_BEST_SCORE_KEY);
    const parsed = Number.parseInt(raw ?? "0", 10);
    return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
  } catch {
    return 0;
  }
}

export function writeRunnerBestScore(score) {
  try {
    window.localStorage.setItem(RUNNER_BEST_SCORE_KEY, String(score));
  } catch {
    // Ignore storage errors (private mode / quota)
  }
}

export function readRunnerThemeColors() {
  const fallback = {
    main: "#0B1220",
    secondary: "#162033",
    surfaceElevated: "#1F2937",
    accent: "#22D3EE",
    accentSecondary: "#FBBF24",
    accentTertiary: "#F472B6",
    textPrimary: "#F8FAFC",
    textMuted: "#94A3B8",
    border: "#334155",
  };
  if (typeof document === "undefined" || !window.getComputedStyle) return fallback;
  const styles = window.getComputedStyle(document.documentElement);
  const pick = (name, fb) => styles.getPropertyValue(name).trim() || fb;
  return {
    main: pick("--color-main", fallback.main),
    secondary: pick("--color-secondary", fallback.secondary),
    surfaceElevated: pick("--color-surface-elevated", fallback.surfaceElevated),
    accent: pick("--color-accent", fallback.accent),
    accentSecondary: pick("--color-accent-secondary", fallback.accentSecondary),
    accentTertiary: pick("--color-accent-tertiary", fallback.accentTertiary),
    textPrimary: pick("--color-text-primary", fallback.textPrimary),
    textMuted: pick("--color-text-muted", fallback.textMuted),
    border: pick("--color-border", fallback.border),
  };
}

export function createRunnerState({
  width = RUNNER_LOGICAL_WIDTH,
  height = RUNNER_LOGICAL_HEIGHT,
  groundY = RUNNER_GROUND_Y,
  reducedMotion = false,
} = {}) {
  return {
    width,
    height,
    groundY,
    reducedMotion,
    status: "idle",
    score: 0,
    distance: 0,
    bestScore: readRunnerBestScore(),
    speed: BASE_SPEED,
    runTimer: 0,
    runFrame: 0,
    nextSpawnIn: 240,
    player: {
      x: 78,
      y: groundY,
      vy: 0,
      width: 56,
      height: 78,
      duckWidth: 66,
      duckHeight: 48,
      isJumping: false,
      isDucking: false,
    },
    obstacles: [],
    clouds: Array.from({ length: 6 }, (_, i) => ({
      x: 80 + i * 165,
      y: 34 + (i % 3) * 26,
      w: 58 + (i % 3) * 18,
    })),
    groundTicks: Array.from({ length: 24 }, (_, i) => ({
      x: i * 44,
      w: 6 + (i % 4) * 5,
    })),
    dust: [],
  };
}

export function startRunner(state) {
  state.status = "playing";
  state.score = 0;
  state.distance = 0;
  state.speed = BASE_SPEED;
  state.runTimer = 0;
  state.runFrame = 0;
  state.nextSpawnIn = Math.min(220, Math.max(150, Math.round(state.width * 0.45)));
  state.obstacles = [];
  state.dust = [];
  state.player.x = state.width < 520 ? 54 : 78;
  state.player.y = state.groundY;
  state.player.vy = 0;
  state.player.isJumping = false;
  state.player.isDucking = false;
  return state;
}

export function resizeRunnerViewport(state, nextWidth, nextHeight) {
  const width = Math.max(280, Math.round(Number(nextWidth) || RUNNER_LOGICAL_WIDTH));
  const height = Math.max(160, Math.round(Number(nextHeight) || RUNNER_LOGICAL_HEIGHT));
  const groundY = height - 34;
  const wasGrounded = !state.player.isJumping || state.player.y >= state.groundY - 1;

  state.width = width;
  state.height = height;
  state.groundY = groundY;
  state.player.x = width < 520 ? 54 : 78;
  if (wasGrounded) {
    state.player.y = groundY;
  } else {
    state.player.y = Math.min(state.player.y, groundY);
  }
  state.obstacles.forEach((obs) => {
    if (obs.kind !== "drone") {
      obs.yBottom = groundY;
    } else {
      obs.yBottom = obs.label === "BUG" ? groundY - 54 : groundY - 14;
    }
  });
  return state;
}

export function jumpRunner(state) {
  if (state.status !== "playing") return false;
  if (state.player.isJumping) return false;
  state.player.isJumping = true;
  state.player.isDucking = false;
  state.player.vy = JUMP_VELOCITY;
  return true;
}

export function duckRunner(state, active) {
  if (state.status !== "playing") return false;
  state.player.isDucking = Boolean(active);
  if (active && state.player.isJumping && state.player.vy < 320) {
    state.player.vy = 320;
  }
  return true;
}

function spawnRunnerObstacle(state) {
  const canSpawnAerial = state.score >= 35 && Math.random() < 0.34;
  if (canSpawnAerial) {
    const highAlt = Math.random() < 0.65;
    state.obstacles.push({
      kind: "drone",
      label: highAlt ? "BUG" : "CORS",
      x: state.width + 24,
      // High drone clears only if crouching/running; low drone forces jump
      yBottom: highAlt ? state.groundY - 54 : state.groundY - 14,
      width: 48,
      height: 28,
      passed: false,
      wingPhase: Math.random() * Math.PI * 2,
    });
    return;
  }

  const variants = [
    { kind: "stack", label: "404", width: 28, height: 42 },
    { kind: "stack", label: "ERR", width: 34, height: 50 },
    { kind: "double", label: "500", width: 52, height: 38 },
  ];
  const pick = variants[Math.floor(Math.random() * variants.length)];
  state.obstacles.push({
    ...pick,
    x: state.width + 24,
    yBottom: state.groundY,
    passed: false,
  });
}

function overlapsForPlayer(player, obs) {
  const pw = player.isDucking && !player.isJumping ? player.duckWidth : player.width;
  const ph = player.isDucking && !player.isJumping ? player.duckHeight : player.height;
  // Forgiving inner hitbox so near-misses on sneaker/hair outlines feel fair
  const padX = 11;
  const padTop = 8;
  const px1 = player.x - pw / 2 + padX;
  const px2 = player.x + pw / 2 - padX;
  const py1 = player.y - ph + padTop;
  const py2 = player.y - 3;

  const ox1 = obs.x + 3;
  const ox2 = obs.x + obs.width - 3;
  const oy1 = obs.yBottom - obs.height + 3;
  const oy2 = obs.yBottom - 2;

  return px1 < ox2 && px2 > ox1 && py1 < oy2 && py2 > oy1;
}

export function stepRunnerEngine(state, rawDt) {
  const dt = Math.min(Math.max(Number(rawDt) || 0, 0), MAX_DT);
  const events = { jumped: false, landed: false, milestone: false, crashed: false, cleared: false };
  if (state.status !== "playing" || dt <= 0) return events;

  const p = state.player;
  const effectiveSpeed = state.reducedMotion ? BASE_SPEED * 0.78 : state.speed;

  // Parallax scenery scroll
  state.clouds.forEach((cloud) => {
    cloud.x -= effectiveSpeed * 0.16 * dt;
    if (cloud.x + cloud.w < -20) {
      cloud.x = state.width + 30 + Math.random() * 80;
    }
  });
  state.groundTicks.forEach((tick) => {
    tick.x -= effectiveSpeed * dt;
    if (tick.x + tick.w < 0) {
      tick.x += state.groundTicks.length * 44;
    }
  });

  // Vertical jump/gravity kinematics
  if (p.isJumping || p.y < state.groundY) {
    const g = p.isDucking ? FAST_FALL_GRAVITY : GRAVITY;
    p.vy += g * dt;
    p.y += p.vy * dt;
    if (p.y >= state.groundY) {
      p.y = state.groundY;
      p.vy = 0;
      p.isJumping = false;
      events.landed = true;
      for (let i = 0; i < 4; i += 1) {
        state.dust.push({
          x: p.x - 10 + i * 8,
          y: state.groundY - 2,
          vx: -60 - Math.random() * 60,
          vy: -25 - Math.random() * 35,
          life: 0.28,
        });
      }
    }
  }

  // Stride cycle & dust particles
  if (!p.isJumping) {
    state.runTimer += dt * (effectiveSpeed / BASE_SPEED);
    if (state.runTimer >= 0.115) {
      state.runTimer = 0;
      state.runFrame = state.runFrame === 0 ? 1 : 0;
    }
  }
  state.dust = state.dust
    .map((d) => ({ ...d, x: d.x + d.vx * dt, y: d.y + d.vy * dt, life: d.life - dt }))
    .filter((d) => d.life > 0);

  // Obstacles update & collision check
  state.nextSpawnIn -= effectiveSpeed * dt;
  if (state.nextSpawnIn <= 0) {
    spawnRunnerObstacle(state);
    const minGap = Math.max(250, effectiveSpeed * 0.85);
    const maxGap = Math.max(410, effectiveSpeed * 1.45);
    state.nextSpawnIn = minGap + Math.random() * (maxGap - minGap);
  }

  for (const obs of state.obstacles) {
    obs.x -= effectiveSpeed * dt;
    if (obs.kind === "drone") {
      obs.wingPhase += dt * 14;
    }
    if (!obs.passed && obs.x + obs.width < p.x - p.width / 2) {
      obs.passed = true;
      events.cleared = true;
    }
    if (overlapsForPlayer(p, obs)) {
      state.status = "gameover";
      events.crashed = true;
      if (state.score > state.bestScore) {
        state.bestScore = state.score;
        writeRunnerBestScore(state.bestScore);
      }
      return events;
    }
  }
  state.obstacles = state.obstacles.filter((obs) => obs.x + obs.width > -40);

  // Distance score progression (Chrome-Dino style ~10 pts/sec + obstacle clear feel)
  const prevHundred = Math.floor(state.score / 100);
  state.distance += effectiveSpeed * dt * 0.045;
  const nextScore = Math.floor(state.distance);
  if (nextScore > state.score) {
    state.score = nextScore;
    if (state.score > state.bestScore) {
      state.bestScore = state.score;
      writeRunnerBestScore(state.bestScore);
    }
    if (Math.floor(state.score / 100) > prevHundred && state.score > 0) {
      events.milestone = true;
    }
  }

  state.speed = Math.min(MAX_SPEED, BASE_SPEED + state.score * 0.65);
  return events;
}

function pickSprite(state, sprites) {
  if (!sprites) return null;
  const p = state.player;
  let img = null;
  if (p.isJumping) {
    img = sprites.jump;
  } else if (p.isDucking) {
    img = sprites.duck;
  } else {
    img = state.runFrame === 0 ? sprites.run1 : sprites.run2;
  }
  if (img && img.complete && img.naturalWidth > 0) return img;
  return null;
}

export function renderRunnerCanvas(ctx, state, colors, sprites) {
  if (!ctx) return;
  const { width, height, groundY } = state;
  ctx.clearRect(0, 0, width, height);

  // Subtle sky-to-horizon backdrop band
  ctx.fillStyle = colors.secondary;
  ctx.fillRect(0, 0, width, height);

  // Clouds parallax
  ctx.fillStyle = colors.border;
  state.clouds.forEach((c) => {
    ctx.beginPath();
    ctx.roundRect?.(c.x, c.y, c.w, 10, 5);
    if (!ctx.roundRect) ctx.rect(c.x, c.y, c.w, 10);
    ctx.fill();
    ctx.beginPath();
    ctx.roundRect?.(c.x + c.w * 0.18, c.y - 6, c.w * 0.56, 8, 4);
    if (!ctx.roundRect) ctx.rect(c.x + c.w * 0.18, c.y - 6, c.w * 0.56, 8);
    ctx.fill();
  });

  // Ground horizon track & scrolling ticks
  ctx.strokeStyle = colors.accent;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, groundY);
  ctx.lineTo(width, groundY);
  ctx.stroke();

  ctx.fillStyle = colors.textMuted;
  state.groundTicks.forEach((t, idx) => {
    ctx.fillRect(t.x, groundY + (idx % 2 === 0 ? 7 : 13), t.w, 2);
  });

  // Landing dust puffs
  ctx.fillStyle = colors.accent;
  state.dust.forEach((d) => {
    ctx.fillRect(d.x, d.y, 4, 4);
  });

  // Obstacles (ground blocks + flying bug drones)
  state.obstacles.forEach((obs) => {
    const oy = obs.yBottom - obs.height;
    ctx.fillStyle = obs.kind === "drone" ? colors.accentTertiary : colors.main;
    ctx.strokeStyle = obs.kind === "drone" ? colors.accentTertiary : colors.accent;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect?.(obs.x, oy, obs.width, obs.height, 6);
    if (!ctx.roundRect) ctx.rect(obs.x, oy, obs.width, obs.height);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = obs.kind === "drone" ? colors.main : colors.accent;
    ctx.font = "700 11px monospace";
    ctx.textAlign = "center";
    ctx.fillText(obs.label, obs.x + obs.width / 2, oy + obs.height / 2 + 4);
  });

  // Player sprite or crisp vector runner silhouette fallback
  const p = state.player;
  const spriteImg = pickSprite(state, sprites);
  const isCrouching = p.isDucking && !p.isJumping;
  const isCompact = width < 520;
  const standSize = isCompact ? 70 : 84;
  const drawW = isCrouching ? (isCompact ? 80 : 96) : standSize;
  const drawH = isCrouching ? (isCompact ? 44 : 52) : standSize;
  const drawX = p.x - drawW / 2;
  const drawY = p.y - drawH + 4;

  // Ground shadow scaling dynamically with jump height
  const heightAboveGround = Math.max(0, groundY - p.y);
  const shadowWidth = Math.max(18, 42 - heightAboveGround * 0.16);
  ctx.fillStyle = colors.border;
  ctx.fillRect(p.x - shadowWidth / 2, groundY + 2, shadowWidth, 3);

  if (spriteImg) {
    ctx.drawImage(spriteImg, drawX, drawY, drawW, drawH);
  } else {
    ctx.fillStyle = colors.accent;
    const fbH = p.isDucking && !p.isJumping ? p.duckHeight : p.height;
    const fbW = p.isDucking && !p.isJumping ? p.duckWidth : 34;
    ctx.fillRect(p.x - fbW / 2, p.y - fbH, fbW, fbH);
    ctx.fillStyle = colors.accentSecondary;
    ctx.fillRect(p.x - 10, p.y - 6, 20, 6);
  }
}
