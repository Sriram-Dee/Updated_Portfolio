import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowDown, ArrowUp, Play, RotateCcw, X } from "lucide-react";
import { RUNNER_POSES } from "@/descent/characterContract";
import {
  RUNNER_GROUND_Y,
  RUNNER_LOGICAL_HEIGHT,
  RUNNER_LOGICAL_WIDTH,
  createRunnerState,
  duckRunner,
  jumpRunner,
  readRunnerThemeColors,
  renderRunnerCanvas,
  resizeRunnerViewport,
  startRunner,
  stepRunnerEngine,
} from "./runnerEngine";
import { playCrash, playScore, playThrust, playTick } from "./soundEngine";

function isReducedMotionPreferred() {
  if (typeof window === "undefined" || !window.matchMedia) return false;
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/**
 * Full-width Chrome-Dino-style endless runner starring Sriram's inked sprites
 * (`run1`, `run2`, `jump`, `duck`). Preloads runner frames immediately on mount
 * so revealing & launching from the Footer Idle Touchdown Pad is instant.
 */
export function CharacterRunner({
  className = "",
  isActive = true,
  autoStartSignal = 0,
  onExit = null,
}) {
  const containerRef = useRef(null);
  const canvasRef = useRef(null);
  const stateRef = useRef(
    createRunnerState({
      width: RUNNER_LOGICAL_WIDTH,
      height: RUNNER_LOGICAL_HEIGHT,
      groundY: RUNNER_GROUND_Y,
      reducedMotion: isReducedMotionPreferred(),
    })
  );
  const colorsRef = useRef(readRunnerThemeColors());
  const spritesRef = useRef(null);
  const rafRef = useRef(null);
  const lastTimeRef = useRef(null);
  const inViewRef = useRef(true);
  const gameoverAtRef = useRef(0);

  const [playAgainReady, setPlayAgainReady] = useState(false);

  const [hud, setHud] = useState({
    status: stateRef.current.status,
    score: 0,
    bestScore: stateRef.current.bestScore,
    reducedMotion: stateRef.current.reducedMotion,
  });

  const syncHud = useCallback(() => {
    const s = stateRef.current;
    setHud((prev) => {
      if (
        prev.status === s.status &&
        prev.score === s.score &&
        prev.bestScore === s.bestScore &&
        prev.reducedMotion === s.reducedMotion
      ) {
        return prev;
      }
      return {
        status: s.status,
        score: s.score,
        bestScore: s.bestScore,
        reducedMotion: s.reducedMotion,
      };
    });
  }, []);

  const drawFrame = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    renderRunnerCanvas(ctx, stateRef.current, colorsRef.current, spritesRef.current);
  }, []);

  const stopLoop = useCallback(() => {
    if (rafRef.current !== null) {
      window.cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    lastTimeRef.current = null;
  }, []);

  const tick = useCallback(
    (now) => {
      if (stateRef.current.status !== "playing" || !inViewRef.current) {
        stopLoop();
        return;
      }
      if (lastTimeRef.current === null) {
        lastTimeRef.current = now;
      }
      const dt = (now - lastTimeRef.current) / 1000;
      lastTimeRef.current = now;

      const events = stepRunnerEngine(stateRef.current, dt);
      if (events.milestone) playScore();
      if (events.crashed) {
        gameoverAtRef.current = typeof performance !== "undefined" ? performance.now() : Date.now();
        playCrash();
        drawFrame();
        syncHud();
        stopLoop();
        return;
      }

      drawFrame();
      syncHud();
      rafRef.current = window.requestAnimationFrame(tick);
    },
    [drawFrame, stopLoop, syncHud]
  );

  useEffect(() => {
    if (hud.status !== "gameover") {
      setPlayAgainReady(false);
      return undefined;
    }
    const timer = window.setTimeout(() => {
      setPlayAgainReady(true);
    }, 1600);
    return () => window.clearTimeout(timer);
  }, [hud.status]);

  const handleAction = useCallback(() => {
    const s = stateRef.current;
    if (s.status === "gameover") {
      const elapsed =
        (typeof performance !== "undefined" ? performance.now() : Date.now()) -
        gameoverAtRef.current;
      if (!playAgainReady && elapsed < 1550) {
        return;
      }
      startRunner(s);
      jumpRunner(s);
      playThrust();
      colorsRef.current = readRunnerThemeColors();
      drawFrame();
      syncHud();
      if (inViewRef.current && rafRef.current === null) {
        rafRef.current = window.requestAnimationFrame(tick);
      }
      return;
    }
    if (s.status === "idle") {
      startRunner(s);
      jumpRunner(s);
      playThrust();
      colorsRef.current = readRunnerThemeColors();
      drawFrame();
      syncHud();
      if (inViewRef.current && rafRef.current === null) {
        rafRef.current = window.requestAnimationFrame(tick);
      }
      return;
    }

    if (jumpRunner(s)) {
      playThrust();
    }
  }, [drawFrame, playAgainReady, syncHud, tick]);

  const handleDuck = useCallback(
    (active) => {
      if (duckRunner(stateRef.current, active)) {
        drawFrame();
        if (active) playTick(720);
      }
    },
    [drawFrame]
  );

  // Trigger clean auto-start & transfer keyboard focus when idle character leaps into runner
  useEffect(() => {
    if (autoStartSignal > 0) {
      const s = stateRef.current;
      startRunner(s);
      colorsRef.current = readRunnerThemeColors();
      drawFrame();
      syncHud();
      if (inViewRef.current && rafRef.current === null) {
        rafRef.current = window.requestAnimationFrame(tick);
      }
      containerRef.current?.focus?.({ preventScroll: true });
      const focusTimer = window.setTimeout(() => {
        containerRef.current?.focus?.({ preventScroll: true });
      }, 80);
      return () => window.clearTimeout(focusTimer);
    }
    return undefined;
  }, [autoStartSignal, drawFrame, syncHud, tick]);

  // Preload runner sprite sheets & configure crisp DPR canvas
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || typeof window === "undefined") return undefined;

    if (typeof Image !== "undefined") {
      const loadImg = (src) => {
        const img = new Image();
        img.decoding = "async";
        img.onload = () => drawFrame();
        img.src = src;
        return img;
      };
      spritesRef.current = {
        run1: loadImg(RUNNER_POSES.run1),
        run2: loadImg(RUNNER_POSES.run2),
        jump: loadImg(RUNNER_POSES.jump),
        duck: loadImg(RUNNER_POSES.duck),
      };
    }

    const syncCanvasDimensions = () => {
      const rect = canvas.getBoundingClientRect?.();
      const targetW =
        rect && rect.width >= 120 ? Math.round(rect.width) : RUNNER_LOGICAL_WIDTH;
      const targetH =
        rect && rect.height >= 100 ? Math.round(rect.height) : RUNNER_LOGICAL_HEIGHT;

      resizeRunnerViewport(stateRef.current, targetW, targetH);

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = targetW * dpr;
      canvas.height = targetH * dpr;
      const ctx = canvas.getContext("2d");
      if (ctx && typeof ctx.setTransform === "function") {
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      }
      drawFrame();
    };

    colorsRef.current = readRunnerThemeColors();
    syncCanvasDimensions();

    let resizeObserver = null;
    if (typeof ResizeObserver !== "undefined") {
      resizeObserver = new ResizeObserver(() => {
        syncCanvasDimensions();
      });
      resizeObserver.observe(canvas);
    }
    window.addEventListener("resize", syncCanvasDimensions, { passive: true });

    const observer = new MutationObserver(() => {
      colorsRef.current = readRunnerThemeColors();
      drawFrame();
    });
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-theme", "style"],
    });

    return () => {
      resizeObserver?.disconnect();
      window.removeEventListener("resize", syncCanvasDimensions);
      observer.disconnect();
      stopLoop();
    };
  }, [drawFrame, stopLoop]);

  useEffect(() => {
    const node = containerRef.current;
    if (!node || typeof window === "undefined" || !("IntersectionObserver" in window)) {
      return undefined;
    }

    const io = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        inViewRef.current = Boolean(entry?.isIntersecting);
        if (!inViewRef.current) {
          stopLoop();
        } else if (stateRef.current.status === "playing" && rafRef.current === null) {
          rafRef.current = window.requestAnimationFrame(tick);
        }
      },
      { threshold: 0.1 }
    );
    io.observe(node);
    return () => io.disconnect();
  }, [stopLoop, tick]);

  const handleKeyDown = useCallback(
    (event) => {
      const isJumpKey =
        event.code === "Space" || event.key === " " || event.code === "ArrowUp" || event.key === "ArrowUp";
      const isDuckKey = event.code === "ArrowDown" || event.key === "ArrowDown";
      if (isJumpKey) {
        event.preventDefault();
        if (!event.repeat) handleAction();
      } else if (isDuckKey) {
        event.preventDefault();
        if (!event.repeat) handleDuck(true);
      }
    },
    [handleAction, handleDuck]
  );

  const handleKeyUp = useCallback(
    (event) => {
      if (event.code === "ArrowDown" || event.key === "ArrowDown") {
        event.preventDefault();
        handleDuck(false);
      }
    },
    [handleDuck]
  );

  // Listen globally while runner is revealed/active and visible so Space & Arrow keys work
  // immediately after clicking "Start Run · Jump Into Track" without needing an extra click
  useEffect(() => {
    if (!isActive || typeof window === "undefined") return undefined;

    const isTextField = (target) => {
      const tag = target?.tagName;
      return (
        tag === "INPUT" ||
        tag === "TEXTAREA" ||
        tag === "SELECT" ||
        Boolean(target?.isContentEditable)
      );
    };

    const onWindowKeyDown = (event) => {
      if (!inViewRef.current || isTextField(event.target)) return;
      if (containerRef.current?.contains(event.target)) return;
      if (
        event.code === "Space" ||
        event.key === " " ||
        event.code === "ArrowUp" ||
        event.key === "ArrowUp" ||
        event.code === "ArrowDown" ||
        event.key === "ArrowDown"
      ) {
        handleKeyDown(event);
      }
    };

    const onWindowKeyUp = (event) => {
      if (isTextField(event.target)) return;
      if (containerRef.current?.contains(event.target)) return;
      if (event.code === "ArrowDown" || event.key === "ArrowDown") {
        handleKeyUp(event);
      }
    };

    window.addEventListener("keydown", onWindowKeyDown);
    window.addEventListener("keyup", onWindowKeyUp);
    return () => {
      window.removeEventListener("keydown", onWindowKeyDown);
      window.removeEventListener("keyup", onWindowKeyUp);
    };
  }, [handleKeyDown, handleKeyUp, isActive]);

  const formattedScore = String(hud.score).padStart(5, "0");
  const formattedBest = String(hud.bestScore).padStart(5, "0");

  return (
    <div
      ref={containerRef}
      data-testid="character-runner-slot"
      data-score={hud.score}
      data-best={hud.bestScore}
      data-status={hud.status}
      tabIndex={0}
      onKeyDown={handleKeyDown}
      onKeyUp={handleKeyUp}
      aria-label="Full-width Sriram sprint runner mini-game"
      className={`w-full rounded-3xl border p-4 sm:p-5 outline-none focus-visible:ring-2 ${className}`.trim()}
      style={{
        backgroundColor: "var(--color-main)",
        borderColor: "var(--color-border)",
        color: "var(--color-text-primary)",
      }}
    >
      {/* Top HUD Bar */}
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <span
            className="font-mono text-[11px] font-semibold uppercase tracking-[0.2em]"
            style={{ color: "var(--color-accent)" }}
          >
            Sriram Sprint · Endless Footer Track
          </span>
          <span
            className="hidden sm:inline text-xs"
            style={{ color: "var(--color-text-muted)" }}
          >
            Space / ↑ Jump · ↓ Duck
          </span>
        </div>

        <div className="flex items-center gap-3 font-mono text-xs sm:text-sm font-bold">
          <span style={{ color: "var(--color-text-muted)" }}>
            HI {formattedBest}
          </span>
          <span data-testid="runner-score-display" style={{ color: "var(--color-accent)" }}>
            {formattedScore}
          </span>
          {typeof onExit === "function" && (
            <button
              type="button"
              onClick={() => {
                stopLoop();
                stateRef.current.status = "idle";
                syncHud();
                onExit();
              }}
              aria-label="Return character to standing idle pose"
              className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full border transition-colors"
              style={{
                backgroundColor: "var(--color-secondary)",
                borderColor: "var(--color-border)",
                color: "var(--color-text-primary)",
              }}
            >
              <X size={16} aria-hidden="true" />
            </button>
          )}
        </div>
      </div>

      {/* Full-Width Runner Track Canvas */}
      <div
        className="relative w-full overflow-hidden rounded-2xl border"
        style={{
          borderColor: "var(--color-border)",
          backgroundColor: "var(--color-secondary)",
        }}
      >
        <canvas
          ref={canvasRef}
          onClick={handleAction}
          width={RUNNER_LOGICAL_WIDTH}
          height={RUNNER_LOGICAL_HEIGHT}
          className="block w-full h-48 sm:h-60 md:h-64 cursor-pointer touch-manipulation select-none"
          aria-label="Sriram runner game canvas. Press Space or tap to jump, Down arrow to duck."
        />

        {hud.status !== "playing" && (
          <div
            className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center gap-2.5 px-4 text-center"
            style={{
              backgroundColor: "color-mix(in srgb, var(--color-main) 50%, transparent)",
            }}
          >
            <p className="font-display text-lg sm:text-2xl tracking-tight">
              {hud.status === "gameover"
                ? `Run Over · Score ${hud.score}`
                : "Jump Over Errors. Outrun 404s."}
            </p>
            <p
              className="text-xs sm:text-sm"
              style={{ color: "var(--color-text-secondary)" }}
            >
              {hud.reducedMotion
                ? "Reduced motion enabled — steady paced run speed."
                : hud.status === "gameover" && !playAgainReady
                  ? "Touchdown recorded · Preparing sprint track..."
                  : "Tap track, press Space / ↑ to jump, ↓ to duck under BUG drones."}
            </p>
            {hud.status === "gameover" && playAgainReady && (
              <button
                type="button"
                data-testid="runner-play-again-btn"
                onClick={handleAction}
                className="pointer-events-auto mt-1 inline-flex min-h-[44px] min-w-[44px] items-center gap-2 rounded-full px-5 py-2 text-xs sm:text-sm font-semibold shadow-lg transition-transform hover:-translate-y-0.5"
                style={{
                  backgroundColor: "var(--color-accent)",
                  color: "var(--color-on-accent)",
                }}
              >
                <RotateCcw size={15} aria-hidden="true" />
                <span>Play Again</span>
              </button>
            )}
          </div>
        )}
      </div>

      {/* Balanced Left-Right Arcade Controls Row (Jump Left / Duck Right, >= 44x44px hit targets) */}
      <div className="mt-3 flex w-full items-center justify-between gap-3">
        <button
          type="button"
          data-testid="runner-jump-btn"
          onClick={handleAction}
          disabled={hud.status === "gameover" && !playAgainReady}
          className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center gap-2 rounded-full px-5 py-2.5 text-xs sm:text-sm font-semibold transition-all hover:-translate-y-0.5 disabled:opacity-45"
          style={{
            backgroundColor: "var(--color-accent)",
            color: "var(--color-on-accent)",
          }}
        >
          {hud.status === "idle" ? (
            <>
              <Play size={16} aria-hidden="true" />
              <span>Start Run</span>
            </>
          ) : (
            <>
              <ArrowUp size={16} aria-hidden="true" />
              <span>Jump</span>
            </>
          )}
        </button>

        <span
          className="hidden sm:inline font-mono text-[11px]"
          style={{ color: "var(--color-text-muted)" }}
        >
          {hud.status === "playing" ? "Running · Speed scaling active" : "Ready on Sprint Track"}
        </span>

        <button
          type="button"
          data-testid="runner-duck-btn"
          disabled={hud.status === "gameover"}
          onPointerDown={() => handleDuck(true)}
          onPointerUp={() => handleDuck(false)}
          onPointerLeave={() => handleDuck(false)}
          onClick={() => {
            handleDuck(true);
            window.setTimeout(() => handleDuck(false), 360);
          }}
          className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center gap-2 rounded-full border px-5 py-2.5 text-xs sm:text-sm font-semibold transition-colors disabled:opacity-45"
          style={{
            backgroundColor: "var(--color-secondary)",
            borderColor: "var(--color-border)",
            color: "var(--color-text-primary)",
          }}
        >
          <span>Duck</span>
          <ArrowDown size={16} aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}

export default CharacterRunner;
