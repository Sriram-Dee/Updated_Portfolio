import { useCallback, useEffect, useId, useRef, useState } from "react";
import {
  FLAPPY_LOGICAL_HEIGHT,
  FLAPPY_LOGICAL_WIDTH,
  applyRocketThrust,
  createFlappyState,
  readThemeColors,
  renderFlappyCanvas,
  startFlappyRun,
  stepFlappyEngine,
} from "./flappyEngine";
import { playCrash, playScore, playThrust } from "./soundEngine";

function getReducedMotion() {
  if (typeof window === "undefined" || !window.matchMedia) return false;
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/**
 * Plain HTML `<canvas>` Flappy Rocket mini-game for the Footer launchpad slot.
 * Lazy-loaded into Footer so canvas code stays out of the initial JS bundle.
 */
export function FlappyRocket({ className = "" }) {
  const containerRef = useRef(null);
  const canvasRef = useRef(null);
  const stateRef = useRef(
    createFlappyState({
      width: FLAPPY_LOGICAL_WIDTH,
      height: FLAPPY_LOGICAL_HEIGHT,
      reducedMotion: getReducedMotion(),
    })
  );
  const colorsRef = useRef(readThemeColors());
  const rafIdRef = useRef(null);
  const lastTimeRef = useRef(null);
  const isInViewRef = useRef(true);

  const [status, setStatus] = useState("idle");
  const [score, setScore] = useState(0);
  const [bestScore, setBestScore] = useState(() => stateRef.current.bestScore);
  const [announcement, setAnnouncement] = useState(
    "Ready to launch. Press Start to play."
  );

  const descriptionId = useId();

  const drawFrame = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const targetW = FLAPPY_LOGICAL_WIDTH * dpr;
    const targetH = FLAPPY_LOGICAL_HEIGHT * dpr;
    if (canvas.width !== targetW || canvas.height !== targetH) {
      canvas.width = targetW;
      canvas.height = targetH;
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    renderFlappyCanvas(ctx, stateRef.current, colorsRef.current);
  }, []);

  const stopLoop = useCallback(() => {
    if (rafIdRef.current !== null) {
      window.cancelAnimationFrame(rafIdRef.current);
      rafIdRef.current = null;
    }
    lastTimeRef.current = null;
  }, []);

  const pauseGame = useCallback(() => {
    if (stateRef.current.status !== "playing") return;
    stopLoop();
    stateRef.current.status = "paused";
    setStatus("paused");
    setAnnouncement("Game paused. Press Resume to continue.");
  }, [stopLoop]);

  const startLoop = useCallback(() => {
    if (
      rafIdRef.current !== null ||
      stateRef.current.status !== "playing" ||
      document.hidden ||
      !isInViewRef.current
    ) {
      return;
    }

    const tick = (now) => {
      if (
        stateRef.current.status !== "playing" ||
        document.hidden ||
        !isInViewRef.current
      ) {
        stopLoop();
        return;
      }

      const lastTime = lastTimeRef.current ?? now;
      const dt = (now - lastTime) / 1000;
      lastTimeRef.current = now;

      const result = stepFlappyEngine(stateRef.current, dt);
      drawFrame();

      if (result.scored) {
        setScore(result.score);
        setBestScore(result.bestScore);
        setAnnouncement(`Score ${result.score}.`);
        playScore();
      }

      if (result.gameOver) {
        stopLoop();
        setStatus("gameover");
        setScore(result.score);
        setBestScore(result.bestScore);
        setAnnouncement(
          `Game over. Final score ${result.score}. Best score ${result.bestScore}.`
        );
        playCrash();
        return;
      }

      rafIdRef.current = window.requestAnimationFrame(tick);
    };

    rafIdRef.current = window.requestAnimationFrame(tick);
  }, [drawFrame, stopLoop]);

  const handleStart = useCallback(() => {
    stopLoop();
    colorsRef.current = readThemeColors();
    stateRef.current.reducedMotion = getReducedMotion();
    startFlappyRun(stateRef.current);
    setScore(0);
    setBestScore(stateRef.current.bestScore);
    setStatus("playing");
    setAnnouncement("Game playing. Score 0.");
    drawFrame();
    startLoop();
    canvasRef.current?.focus();
  }, [drawFrame, startLoop, stopLoop]);

  const handleResume = useCallback(() => {
    if (stateRef.current.status !== "paused") return;
    colorsRef.current = readThemeColors();
    stateRef.current.status = "playing";
    lastTimeRef.current = null;
    setStatus("playing");
    setAnnouncement(`Game playing. Score ${stateRef.current.score}.`);
    drawFrame();
    startLoop();
    canvasRef.current?.focus();
  }, [drawFrame, startLoop]);

  const handleThrust = useCallback(() => {
    if (stateRef.current.status === "playing") {
      applyRocketThrust(stateRef.current);
      playThrust();
    }
  }, []);

  const handleCanvasKeyDown = (e) => {
    if (e.key === " " || e.code === "Space" || e.key === "ArrowUp") {
      if (stateRef.current.status === "playing") {
        e.preventDefault();
        handleThrust();
      }
    }
  };

  useEffect(() => {
    colorsRef.current = readThemeColors();
    drawFrame();

    const mediaQuery =
      typeof window !== "undefined" && window.matchMedia
        ? window.matchMedia("(prefers-reduced-motion: reduce)")
        : null;

    const handleMotionChange = () => {
      stateRef.current.reducedMotion = Boolean(mediaQuery?.matches);
      drawFrame();
    };

    const handleVisibilityChange = () => {
      if (document.hidden && stateRef.current.status === "playing") {
        pauseGame();
      }
    };

    mediaQuery?.addEventListener?.("change", handleMotionChange);
    document.addEventListener("visibilitychange", handleVisibilityChange);

    let intersectionObserver = null;
    if (typeof IntersectionObserver !== "undefined" && containerRef.current) {
      intersectionObserver = new IntersectionObserver(
        (entries) => {
          const visible = Boolean(entries[0]?.isIntersecting);
          isInViewRef.current = visible;
          if (!visible && stateRef.current.status === "playing") {
            pauseGame();
          }
        },
        { threshold: 0.1 }
      );
      intersectionObserver.observe(containerRef.current);
    }

    let themeObserver = null;
    if (typeof MutationObserver !== "undefined" && document.documentElement) {
      themeObserver = new MutationObserver(() => {
        colorsRef.current = readThemeColors();
        drawFrame();
      });
      themeObserver.observe(document.documentElement, {
        attributes: true,
        attributeFilter: ["data-theme", "style", "class"],
      });
    }

    return () => {
      stopLoop();
      mediaQuery?.removeEventListener?.("change", handleMotionChange);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      intersectionObserver?.disconnect();
      themeObserver?.disconnect();
    };
  }, [drawFrame, pauseGame, stopLoop]);

  return (
    <div
      ref={containerRef}
      className={`w-full max-w-[360px] rounded-2xl border p-3 ${className}`.trim()}
      style={{
        backgroundColor: "var(--color-secondary)",
        borderColor: "var(--color-border)",
        color: "var(--color-text-primary)",
      }}
    >
      <div className="mb-2 flex items-center justify-between gap-2 text-sm font-semibold">
        <span>Flappy Rocket</span>
        <div className="flex items-center gap-3 tabular-nums">
          <span>Score: {score}</span>
          <span>Best: {bestScore}</span>
        </div>
      </div>

      <div className="relative w-full overflow-hidden rounded-xl border border-[var(--color-border)]">
        <canvas
          ref={canvasRef}
          tabIndex={0}
          aria-label="Flappy Rocket game canvas"
          aria-describedby={descriptionId}
          onClick={handleThrust}
          onKeyDown={handleCanvasKeyDown}
          className="block w-full aspect-[3/2] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-accent)]"
        />

        {status !== "playing" && (
          <div
            className="absolute inset-0 flex flex-col items-center justify-center gap-2 px-4 text-center"
            style={{ backgroundColor: "rgba(11, 18, 32, 0.72)" }}
          >
            {status === "gameover" && (
              <p className="text-sm font-semibold text-white">
                Game Over — Score: {score} · Best: {bestScore}
              </p>
            )}
            {status === "paused" && (
              <p className="text-sm font-semibold text-white">Paused</p>
            )}

            <div className="flex flex-wrap items-center justify-center gap-2">
              {status === "idle" && (
                <button
                  type="button"
                  onClick={handleStart}
                  className="min-h-[44px] min-w-[44px] rounded-lg px-4 py-2 text-sm font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-2"
                  style={{
                    backgroundColor: "var(--color-accent)",
                    color: "var(--color-on-accent)",
                  }}
                >
                  Start
                </button>
              )}

              {status === "paused" && (
                <>
                  <button
                    type="button"
                    onClick={handleResume}
                    className="min-h-[44px] min-w-[44px] rounded-lg px-4 py-2 text-sm font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-2"
                    style={{
                      backgroundColor: "var(--color-accent)",
                      color: "var(--color-on-accent)",
                    }}
                  >
                    Resume
                  </button>
                  <button
                    type="button"
                    onClick={handleStart}
                    className="min-h-[44px] min-w-[44px] rounded-lg border px-4 py-2 text-sm font-semibold text-white transition focus-visible:outline-2 focus-visible:outline-offset-2"
                    style={{ borderColor: "var(--color-accent)" }}
                  >
                    Restart
                  </button>
                </>
              )}

              {status === "gameover" && (
                <button
                  type="button"
                  onClick={handleStart}
                  className="min-h-[44px] min-w-[44px] rounded-lg px-4 py-2 text-sm font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-2"
                  style={{
                    backgroundColor: "var(--color-accent)",
                    color: "var(--color-on-accent)",
                  }}
                >
                  Restart
                </button>
              )}
            </div>
          </div>
        )}
      </div>

      <p
        id={descriptionId}
        className="mt-2 text-xs"
        style={{ color: "var(--color-text-secondary)" }}
      >
        Pilot the rocket through gaps. Tap, click, or press Space or Up Arrow to
        thrust.
      </p>

      <div className="sr-only" role="status" aria-live="polite">
        {announcement}
      </div>
    </div>
  );
}

export default FlappyRocket;
