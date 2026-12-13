import { useEffect, useRef } from "react";
import {
  CHARACTER_DIMENSIONS,
  CHARACTER_PHONE_ANCHOR,
  CHARACTER_POSES,
} from "./characterContract";
import { registerHeroCharacterSlot } from "./descentRegistry";

/**
 * Reusable `#hero` desk character frame (`aspect-[3/4]`) holding `chair-empty.webp`,
 * `seated.webp`, and the `[data-phone-anchor="true"]` hand attachment slot at
 * `(72%, 54%)`. Can be mounted directly inside `Hero` (`SC-02`) with
 * `PhoneOnCable` as `children`, or rendered as a fallback by `DescentStage`.
 */
export function HeroCharacterSlot({
  className = "",
  children = null,
  registerWithDescent = true,
  refsOverride = null,
}) {
  const internalChairRef = useRef(null);
  const internalSeatedRef = useRef(null);
  const internalPhoneAnchorRef = useRef(null);

  const chairRef = refsOverride?.chairRef ?? internalChairRef;
  const seatedRef = refsOverride?.seatedRef ?? internalSeatedRef;
  const phoneAnchorRef = refsOverride?.phoneAnchorRef ?? internalPhoneAnchorRef;

  useEffect(() => {
    if (!registerWithDescent) {
      return undefined;
    }
    return registerHeroCharacterSlot({
      chairRef,
      seatedRef,
      phoneAnchorRef,
    });
  }, [registerWithDescent, chairRef, seatedRef, phoneAnchorRef]);

  return (
    <div
      data-testid="hero-character-slot"
      className={`relative mx-auto aspect-[3/4] w-full max-w-[220px] sm:max-w-[260px] md:max-w-[340px] select-none ${className}`.trim()}
    >
      {/* Empty chair remains behind when character departs the desk */}
      <div
        ref={chairRef}
        data-hero-chair="true"
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{ opacity: 0 }}
      >
        <img
          src={CHARACTER_POSES.chairEmpty}
          width={CHARACTER_DIMENSIONS.width}
          height={CHARACTER_DIMENSIONS.height}
          alt=""
          loading="lazy"
          decoding="async"
          className="h-full w-full object-contain"
        />
      </div>

      {/* Seated character frame */}
      <div
        ref={seatedRef}
        data-hero-seated="true"
        data-seated-visible="true"
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{ opacity: 1 }}
      >
        <img
          src={CHARACTER_POSES.seated}
          srcSet="/images/character/seated-mobile.webp 450w, /images/character/seated.webp 1200w"
          sizes="(max-width: 767px) 260px, 420px"
          width={CHARACTER_DIMENSIONS.width}
          height={CHARACTER_DIMENSIONS.height}
          alt=""
          loading="eager"
          fetchPriority="high"
          decoding="sync"
          className="h-full w-full object-contain"
        />
      </div>

      {/* Interactive phone attachment anchor (NOT aria-hidden so PhoneOnCable stays focusable) */}
      <div
        ref={phoneAnchorRef}
        data-phone-anchor="true"
        data-seated-visible="true"
        className="pointer-events-auto absolute z-20"
        style={{
          left: `${CHARACTER_PHONE_ANCHOR.xPct}%`,
          top: `${CHARACTER_PHONE_ANCHOR.yPct}%`,
          opacity: 1,
        }}
      >
        {children}
      </div>
    </div>
  );
}

export default HeroCharacterSlot;
