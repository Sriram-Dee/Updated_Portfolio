import { useEffect, useRef } from "react";
import {
  CHARACTER_DIMENSIONS,
  CHARACTER_PHONE_ANCHOR,
  CHARACTER_POSES,
} from "./characterContract";
import { registerHeroCharacterSlot } from "./descentRegistry";

/**
 * Reusable Hero character slot rendering the empty chair layer beneath the
 * foreground seated character and exposing `[data-phone-anchor="true"]` at
 * Sriram's outstretched right fingertips so `PhoneOnCable` attaches accurately.
 */
export function HeroCharacterSlot({
  children,
  className = "",
  isFallback = false,
}) {
  const chairRef = useRef(null);
  const seatedWrapperRef = useRef(null);
  const phoneAnchorRef = useRef(null);

  useEffect(() => {
    if (isFallback) return undefined;
    return registerHeroCharacterSlot({
      chairEl: chairRef.current,
      seatedWrapperEl: seatedWrapperRef.current,
      phoneAnchorEl: phoneAnchorRef.current,
    });
  }, [isFallback]);

  return (
    <div
      className={`relative aspect-[3/4] w-full mx-auto select-none ${className}`.trim()}
      data-hero-character-slot="true"
    >
      {/* Empty swivel chair revealed cleanly the moment Sriram leaps into descent */}
      <img
        ref={chairRef}
        src={CHARACTER_POSES.chairEmpty}
        alt=""
        width={CHARACTER_DIMENSIONS.width}
        height={CHARACTER_DIMENSIONS.height}
        loading="lazy"
        fetchPriority="low"
        decoding="async"
        data-hero-chair="true"
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 h-full w-full object-contain"
        style={{ opacity: 0 }}
      />

      {/* Foreground seated likeness + outstretched hand anchor */}
      <div
        ref={seatedWrapperRef}
        data-hero-seated="true"
        data-seated-visible="true"
        className="relative h-full w-full"
        style={{ opacity: 1 }}
      >
        <img
          src={CHARACTER_POSES.seated}
          srcSet="/images/character/seated-mobile.webp 450w, /images/character/seated.webp 1200w"
          sizes="(max-width: 767px) 280px, 430px"
          alt=""
          width={CHARACTER_DIMENSIONS.width}
          height={CHARACTER_DIMENSIONS.height}
          fetchPriority="high"
          decoding="sync"
          className="pointer-events-none h-full w-full object-contain"
        />

        <div
          ref={phoneAnchorRef}
          data-phone-anchor="true"
          data-seated-visible="true"
          className="absolute z-30"
          style={{
            left: `${CHARACTER_PHONE_ANCHOR.xPct}%`,
            top: `${CHARACTER_PHONE_ANCHOR.yPct}%`,
            opacity: 1,
          }}
        >
          {children}
        </div>
      </div>
    </div>
  );
}

export default HeroCharacterSlot;
