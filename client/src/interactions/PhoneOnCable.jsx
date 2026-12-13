import { useCallback, useEffect, useRef, useState } from "react";
import { subscribeHeroSeatedVisibility } from "@/descent/descentRegistry";
import { getInitials } from "../utils/helpers";
import {
  PHONE_PHYSICS_DEFAULTS,
  applyImpulse,
  clampToCableReach,
  computeCablePath,
  computePhonePortPosition,
  createSpringState,
  stepSpringPhysics,
} from "./springPhysics";
import { playPluck } from "./soundEngine";

const PHONE_WIDTH = PHONE_PHYSICS_DEFAULTS.phoneWidth;
const PHONE_HEIGHT = PHONE_PHYSICS_DEFAULTS.phoneHeight;

function prefersReducedMotion() {
  if (typeof window === "undefined" || !window.matchMedia) return false;
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/**
 * Interactive SVG phone hanging on a charger cable anchored to the seated
 * character's right hand in `#hero`. Runs spring physics via refs and `rAF`
 * with zero per-frame React state updates.
 */
export function PhoneOnCable({
  profileName = "",
  restLength = PHONE_PHYSICS_DEFAULTS.restLength,
  anchorX = 120,
  anchorY = 24,
  width = 240,
  height = 240,
  heroDetachControlled = false,
  className = "",
}) {
  const wrapperRef = useRef(null);
  const phoneButtonRef = useRef(null);
  const cablePathRef = useRef(null);

  const stateRef = useRef(createSpringState({ restLength }));
  const rafIdRef = useRef(null);
  const lastTimeRef = useRef(null);
  const isInViewRef = useRef(true);
  const isHeroSeatedRef = useRef(true);
  const reducedMotionRef = useRef(prefersReducedMotion());
  const dragOriginRef = useRef(null);
  const activePointerIdRef = useRef(null);

  const [statusMessage, setStatusMessage] = useState("");

  const trimmedName = typeof profileName === "string" ? profileName.trim() : "";
  const computedInitials = trimmedName ? getInitials(trimmedName) : "</>";
  const screenText =
    computedInitials && computedInitials !== "?" ? computedInitials : "</>";

  const applyVisuals = useCallback(() => {
    const state = stateRef.current;
    const phoneEl = phoneButtonRef.current;
    const pathEl = cablePathRef.current;

    if (phoneEl) {
      const offsetY = state.y - restLength;
      phoneEl.style.transform = `translate3d(${state.x.toFixed(2)}px, ${offsetY.toFixed(2)}px, 0) rotate(${state.angle.toFixed(2)}deg)`;
    }

    if (pathEl) {
      const { portX, portY } = computePhonePortPosition(
        anchorX,
        anchorY,
        state,
        PHONE_HEIGHT
      );
      pathEl.setAttribute(
        "d",
        computeCablePath(anchorX, anchorY, portX, portY, restLength)
      );
    }
  }, [anchorX, anchorY, restLength]);

  const stopLoop = useCallback(() => {
    if (rafIdRef.current !== null) {
      window.cancelAnimationFrame(rafIdRef.current);
      rafIdRef.current = null;
    }
    lastTimeRef.current = null;
  }, []);

  const resetToRestPose = useCallback(() => {
    stopLoop();
    stateRef.current = createSpringState({ restLength });
    applyVisuals();
  }, [applyVisuals, restLength, stopLoop]);

  const startLoop = useCallback(() => {
    if (
      reducedMotionRef.current ||
      !isInViewRef.current ||
      !isHeroSeatedRef.current ||
      document.hidden ||
      rafIdRef.current !== null
    ) {
      return;
    }

    const tick = (now) => {
      if (
        reducedMotionRef.current ||
        !isInViewRef.current ||
        !isHeroSeatedRef.current ||
        document.hidden
      ) {
        stopLoop();
        return;
      }

      const lastTime = lastTimeRef.current ?? now;
      const dt = (now - lastTime) / 1000;
      lastTimeRef.current = now;

      const state = stepSpringPhysics(stateRef.current, dt, { restLength });
      applyVisuals();

      if (state.settled && !state.isDragging) {
        stopLoop();
        return;
      }

      rafIdRef.current = window.requestAnimationFrame(tick);
    };

    rafIdRef.current = window.requestAnimationFrame(tick);
  }, [applyVisuals, restLength, stopLoop]);

  useEffect(() => {
    stateRef.current = createSpringState({ restLength });
    applyVisuals();
  }, [applyVisuals, restLength]);

  useEffect(() => {
    const mediaQuery =
      typeof window !== "undefined" && window.matchMedia
        ? window.matchMedia("(prefers-reduced-motion: reduce)")
        : null;

    const handleMotionChange = () => {
      reducedMotionRef.current = Boolean(mediaQuery?.matches);
      if (reducedMotionRef.current) {
        resetToRestPose();
      }
    };

    const handleVisibilityChange = () => {
      if (document.hidden) {
        stateRef.current.isDragging = false;
        dragOriginRef.current = null;
        stopLoop();
      } else if (!stateRef.current.settled && !reducedMotionRef.current) {
        startLoop();
      }
    };

    mediaQuery?.addEventListener?.("change", handleMotionChange);
    document.addEventListener("visibilitychange", handleVisibilityChange);

    let observer = null;
    if (
      typeof IntersectionObserver !== "undefined" &&
      wrapperRef.current
    ) {
      observer = new IntersectionObserver(
        (entries) => {
          const entry = entries[0];
          const visible = Boolean(entry?.isIntersecting);
          isInViewRef.current = visible;
          if (!visible) {
            stateRef.current.isDragging = false;
            dragOriginRef.current = null;
            stopLoop();
          } else if (!stateRef.current.settled && !reducedMotionRef.current) {
            startLoop();
          }
        },
        { threshold: 0.05 }
      );
      observer.observe(wrapperRef.current);
    }

    return () => {
      stopLoop();
      mediaQuery?.removeEventListener?.("change", handleMotionChange);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      observer?.disconnect();
    };
  }, [resetToRestPose, startLoop, stopLoop]);

  useEffect(() => {
    if (!heroDetachControlled) {
      isHeroSeatedRef.current = true;
      return undefined;
    }

    return subscribeHeroSeatedVisibility(({ visible }) => {
      isHeroSeatedRef.current = Boolean(visible);
      if (wrapperRef.current) {
        wrapperRef.current.dataset.heroDetached = visible ? "false" : "true";
      }
      if (!visible) {
        stateRef.current.isDragging = false;
        dragOriginRef.current = null;
        activePointerIdRef.current = null;
        stopLoop();
      } else if (!stateRef.current.settled && !reducedMotionRef.current) {
        startLoop();
      }
    });
  }, [heroDetachControlled, startLoop, stopLoop]);

  const updateDragPosition = useCallback(
    (clientX, clientY) => {
      const origin = dragOriginRef.current;
      if (!origin || reducedMotionRef.current) return;

      const rawX = origin.startX + (clientX - origin.clientX);
      const rawY = origin.startY + (clientY - origin.clientY);
      const clamped = clampToCableReach(rawX, rawY);

      const state = stateRef.current;
      state.vx = (clamped.x - state.x) * 16;
      state.vy = (clamped.y - state.y) * 16;
      state.x = clamped.x;
      state.y = clamped.y;
      state.settled = false;
      applyVisuals();
    },
    [applyVisuals]
  );

  const endDrag = useCallback(() => {
    if (!stateRef.current.isDragging) return;
    stateRef.current.isDragging = false;
    stateRef.current.settled = false;
    dragOriginRef.current = null;
    activePointerIdRef.current = null;
    if (!reducedMotionRef.current) {
      startLoop();
    }
  }, [startLoop]);

  useEffect(() => {
    const handlePointerMove = (e) => {
      if (
        !stateRef.current.isDragging ||
        (activePointerIdRef.current !== null &&
          e.pointerId !== activePointerIdRef.current)
      ) {
        return;
      }
      updateDragPosition(e.clientX, e.clientY);
    };

    const handlePointerEnd = (e) => {
      if (
        activePointerIdRef.current !== null &&
        e.pointerId !== activePointerIdRef.current
      ) {
        return;
      }
      endDrag();
    };

    const handleTouchMove = (e) => {
      if (!stateRef.current.isDragging || !e.touches?.[0]) return;
      updateDragPosition(e.touches[0].clientX, e.touches[0].clientY);
    };

    const handleTouchEnd = () => {
      endDrag();
    };

    window.addEventListener("pointermove", handlePointerMove);
    window.addEventListener("pointerup", handlePointerEnd);
    window.addEventListener("pointercancel", handlePointerEnd);
    window.addEventListener("touchmove", handleTouchMove, { passive: true });
    window.addEventListener("touchend", handleTouchEnd);
    window.addEventListener("touchcancel", handleTouchEnd);

    return () => {
      window.removeEventListener("pointermove", handlePointerMove);
      window.removeEventListener("pointerup", handlePointerEnd);
      window.removeEventListener("pointercancel", handlePointerEnd);
      window.removeEventListener("touchmove", handleTouchMove);
      window.removeEventListener("touchend", handleTouchEnd);
      window.removeEventListener("touchcancel", handleTouchEnd);
    };
  }, [endDrag, updateDragPosition]);

  const handlePointerDown = (e) => {
    if (reducedMotionRef.current) return;
    activePointerIdRef.current = e.pointerId ?? null;
    try {
      e.currentTarget.setPointerCapture?.(e.pointerId);
    } catch {
      // Ignore synthetic PointerEvent environments without active pointer capture
    }
    dragOriginRef.current = {
      clientX: e.clientX,
      clientY: e.clientY,
      startX: stateRef.current.x,
      startY: stateRef.current.y,
    };
    stateRef.current.isDragging = true;
    stateRef.current.settled = false;
    playPluck(0.95);
    startLoop();
  };

  const handleTouchStart = (e) => {
    if (reducedMotionRef.current || stateRef.current.isDragging) return;
    const touch = e.touches?.[0];
    if (!touch) return;
    dragOriginRef.current = {
      clientX: touch.clientX,
      clientY: touch.clientY,
      startX: stateRef.current.x,
      startY: stateRef.current.y,
    };
    stateRef.current.isDragging = true;
    stateRef.current.settled = false;
    playPluck(0.95);
    startLoop();
  };

  const handleKeyDown = (e) => {
    const impulses = {
      ArrowLeft: [-240, -20],
      ArrowRight: [240, -20],
      ArrowUp: [0, -240],
      ArrowDown: [0, 240],
      Enter: [220, -60],
      " ": [220, -60],
    };

    const vector = impulses[e.key];
    if (!vector) return;

    e.preventDefault();
    if (reducedMotionRef.current) {
      setStatusMessage("Phone resting on charger cable (reduced motion active).");
      return;
    }

    applyImpulse(stateRef.current, vector[0], vector[1]);
    playPluck(1.1);
    startLoop();
  };

  const initialPort = computePhonePortPosition(
    anchorX,
    anchorY,
    stateRef.current,
    PHONE_HEIGHT
  );
  const initialCablePath = computeCablePath(
    anchorX,
    anchorY,
    initialPort.portX,
    initialPort.portY,
    restLength
  );

  const baseLeft = anchorX - PHONE_WIDTH / 2;
  const baseTop = anchorY + restLength - PHONE_HEIGHT / 2;

  return (
    <div
      ref={wrapperRef}
      data-testid="phone-on-cable-wrapper"
      className={`relative select-none ${className}`.trim()}
      style={{ width: `${width}px`, height: `${height}px` }}
    >
      <svg
        width={width}
        height={height}
        viewBox={`0 0 ${width} ${height}`}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 overflow-visible"
      >
        <circle
          cx={anchorX}
          cy={anchorY}
          r={4}
          fill="var(--color-accent)"
        />
        <path
          ref={cablePathRef}
          data-testid="phone-cable-path"
          d={initialCablePath}
          fill="none"
          stroke="var(--color-accent)"
          strokeWidth={2.75}
          strokeLinecap="round"
        />
      </svg>

      <button
        ref={phoneButtonRef}
        type="button"
        data-testid="phone-hit-target"
        aria-label={`Interactive hanging phone showing ${screenText}. Drag or use arrow keys to swing.`}
        onPointerDown={handlePointerDown}
        onTouchStart={handleTouchStart}
        onKeyDown={handleKeyDown}
        className="absolute cursor-grab rounded-xl p-0 active:cursor-grabbing focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--color-accent)]"
        style={{
          left: `${baseLeft}px`,
          top: `${baseTop}px`,
          width: `${PHONE_WIDTH}px`,
          height: `${PHONE_HEIGHT}px`,
          minWidth: "44px",
          minHeight: "44px",
          touchAction: "none",
          transform: "translate3d(0px, 0px, 0) rotate(0deg)",
          transformOrigin: "center center",
          background: "transparent",
          border: "none",
        }}
      >
        <svg
          width={PHONE_WIDTH}
          height={PHONE_HEIGHT}
          viewBox={`0 0 ${PHONE_WIDTH} ${PHONE_HEIGHT}`}
          aria-hidden="true"
          className="block h-full w-full overflow-visible"
        >
          {/* USB-C connector collar */}
          <rect
            x={PHONE_WIDTH / 2 - 4}
            y={-4}
            width={8}
            height={6}
            rx={2}
            fill="var(--color-accent)"
          />
          {/* Phone chassis */}
          <rect
            x={1.5}
            y={1.5}
            width={PHONE_WIDTH - 3}
            height={PHONE_HEIGHT - 3}
            rx={9}
            fill="var(--color-secondary)"
            stroke="var(--color-accent)"
            strokeWidth={2}
          />
          {/* Phone display */}
          <rect
            x={5}
            y={7}
            width={PHONE_WIDTH - 10}
            height={PHONE_HEIGHT - 16}
            rx={5}
            fill="var(--color-main)"
            stroke="var(--color-border, var(--color-accent))"
            strokeWidth={1}
          />
          {/* Top speaker notch */}
          <rect
            x={PHONE_WIDTH / 2 - 7}
            y={3.5}
            width={14}
            height={2}
            rx={1}
            fill="var(--color-text-muted, var(--color-accent))"
          />
          {/* Screen label (owner initials or </>) */}
          <text
            x={PHONE_WIDTH / 2}
            y={PHONE_HEIGHT / 2 + 2}
            textAnchor="middle"
            dominantBaseline="middle"
            fill="var(--color-accent)"
            fontSize={screenText.length > 2 ? 12 : 14}
            fontWeight="700"
            fontFamily="var(--font-body, system-ui, sans-serif)"
          >
            {screenText}
          </text>
          {/* Home indicator */}
          <rect
            x={PHONE_WIDTH / 2 - 8}
            y={PHONE_HEIGHT - 6}
            width={16}
            height={2}
            rx={1}
            fill="var(--color-text-muted, var(--color-accent))"
          />
        </svg>
      </button>

      <span className="sr-only" aria-live="polite" role="status">
        {statusMessage}
      </span>
    </div>
  );
}

export default PhoneOnCable;
