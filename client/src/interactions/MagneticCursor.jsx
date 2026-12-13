import { useEffect, useRef, useState } from "react";

/**
 * Desktop fine-pointer magnetic targeting reticle + bento radial border spotlight
 * controller. Uses direct transform3d inside RAF with zero React state updates per frame.
 */
export function MagneticCursor() {
  const [enabled, setEnabled] = useState(false);
  const ringRef = useRef(null);
  const dotRef = useRef(null);
  const labelRef = useRef(null);

  useEffect(() => {
    if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
      return undefined;
    }

    const pointerQuery = window.matchMedia("(hover: hover) and (pointer: fine)");
    const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");

    const updateSupport = () => {
      setEnabled(Boolean(pointerQuery.matches && !motionQuery.matches));
    };

    updateSupport();
    pointerQuery.addEventListener?.("change", updateSupport);
    motionQuery.addEventListener?.("change", updateSupport);

    return () => {
      pointerQuery.removeEventListener?.("change", updateSupport);
      motionQuery.removeEventListener?.("change", updateSupport);
    };
  }, []);

  useEffect(() => {
    if (!enabled || typeof window === "undefined") return undefined;

    let targetX = -200;
    let targetY = -200;
    let ringX = -200;
    let ringY = -200;
    let visible = false;
    let rafId = 0;
    let currentLabel = "";

    const renderFrame = () => {
      ringX += (targetX - ringX) * 0.22;
      ringY += (targetY - ringY) * 0.22;

      const opacity = visible ? "1" : "0";
      if (ringRef.current) {
        ringRef.current.style.opacity = opacity;
        ringRef.current.style.transform = `translate3d(${ringX}px, ${ringY}px, 0) translate(-50%, -50%)`;
      }
      if (dotRef.current) {
        dotRef.current.style.opacity = opacity;
        dotRef.current.style.transform = `translate3d(${targetX}px, ${targetY}px, 0) translate(-50%, -50%)`;
      }

      if (visible) {
        rafId = window.requestAnimationFrame(renderFrame);
      } else {
        rafId = 0;
      }
    };

    const scheduleFrame = () => {
      if (!rafId) {
        rafId = window.requestAnimationFrame(renderFrame);
      }
    };

    const handleMove = (e) => {
      targetX = e.clientX;
      targetY = e.clientY;
      visible = true;

      const targetEl = e.target instanceof Element ? e.target : null;
      const glowHost = targetEl?.closest?.(".bento-glow");
      if (glowHost instanceof HTMLElement) {
        const rect = glowHost.getBoundingClientRect();
        glowHost.style.setProperty("--mx", `${e.clientX - rect.left}px`);
        glowHost.style.setProperty("--my", `${e.clientY - rect.top}px`);
      }

      const cursorEl = targetEl?.closest?.("[data-cursor]");
      const nextLabel = cursorEl?.getAttribute("data-cursor") || "";
      if (nextLabel !== currentLabel) {
        currentLabel = nextLabel;
        if (labelRef.current) {
          labelRef.current.textContent = nextLabel;
        }
        if (ringRef.current) {
          ringRef.current.dataset.active = nextLabel ? "true" : "false";
        }
      }

      scheduleFrame();
    };

    const handleLeave = () => {
      visible = false;
      currentLabel = "";
      if (ringRef.current) {
        ringRef.current.style.opacity = "0";
        ringRef.current.dataset.active = "false";
      }
      if (dotRef.current) {
        dotRef.current.style.opacity = "0";
      }
    };

    window.addEventListener("pointermove", handleMove, { passive: true });
    document.addEventListener("pointerleave", handleLeave);

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener("pointermove", handleMove);
      document.removeEventListener("pointerleave", handleLeave);
    };
  }, [enabled]);

  if (!enabled) return null;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-[70] hidden md:block"
    >
      <div
        ref={ringRef}
        data-active="false"
        className="magnetic-cursor-ring fixed top-0 left-0 flex items-center justify-center rounded-full border transition-[width,height,background-color,border-color] duration-200"
        style={{
          opacity: 0,
          borderColor: "var(--color-accent)",
        }}
      >
        <span
          ref={labelRef}
          className="text-[9px] font-bold tracking-[0.16em] uppercase"
          style={{ color: "var(--color-on-accent)" }}
        />
      </div>
      <div
        ref={dotRef}
        className="fixed top-0 left-0 h-1.5 w-1.5 rounded-full"
        style={{
          opacity: 0,
          backgroundColor: "var(--color-accent)",
        }}
      />
    </div>
  );
}

export default MagneticCursor;
