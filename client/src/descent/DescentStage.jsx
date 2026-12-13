import { useEffect, useMemo, useRef, useState } from "react";
import { CHARACTER_DIMENSIONS, CHARACTER_POSES } from "./characterContract";
import HeroCharacterSlot from "./HeroCharacterSlot";
import {
  getHeroSeatedVisibility,
  subscribeHeroSeatedVisibility,
  subscribeHeroSlotPresence,
  useDescentChoreography,
} from "./useDescentChoreography";

const DESCENT_POSE_LIST = [
  { key: "fall1", src: CHARACTER_POSES.fall1 },
  { key: "fall2", src: CHARACTER_POSES.fall2 },
  { key: "fall3", src: CHARACTER_POSES.fall3 },
  { key: "fall4", src: CHARACTER_POSES.fall4 },
  { key: "landed", src: CHARACTER_POSES.landed },
];

/**
 * Coordinates the scroll-linked character descent across visible sections.
 * Renders the falling/landed character stage and a fallback `#hero` character
 * slot whenever `Hero` (`SC-02`) has not mounted an external `HeroCharacterSlot`.
 */
export function DescentStage({ visibleSections = [], data = null }) {
  const characterStageRef = useRef(null);
  const staticLandedRef = useRef(null);
  const poseRefs = useRef({});

  const fallbackChairRef = useRef(null);
  const fallbackSeatedRef = useRef(null);
  const fallbackPhoneAnchorRef = useRef(null);

  const fallbackHeroRefs = useMemo(
    () => ({
      chairRef: fallbackChairRef,
      seatedRef: fallbackSeatedRef,
      phoneAnchorRef: fallbackPhoneAnchorRef,
    }),
    []
  );

  const [hasExternalHeroSlot, setHasExternalHeroSlot] = useState(false);

  useEffect(() => {
    return subscribeHeroSlotPresence(setHasExternalHeroSlot);
  }, []);

  useDescentChoreography({
    visibleSections,
    data,
    characterStageRef,
    staticLandedRef,
    poseRefs,
    fallbackHeroRefs,
    hasExternalHeroSlot,
  });

  return (
    <div
      data-testid="descent-stage"
      data-descent-stage="true"
      className="pointer-events-none absolute inset-0 z-20 overflow-x-clip select-none"
    >
      {/* Fallback hero character slot when Hero (SC-02) has not mounted its own slot */}
      {!hasExternalHeroSlot && visibleSections.includes("hero") && (
        <div
          data-testid="descent-hero-slot"
          className="pointer-events-none absolute top-16 right-4 left-4 flex justify-end md:top-20 md:right-12 md:left-auto"
        >
          <HeroCharacterSlot
            registerWithDescent={false}
            refsOverride={fallbackHeroRefs}
          />
        </div>
      )}

      {/* Fixed falling/landed character stage driven by GSAP ScrollTrigger via refs */}
      <div
        ref={characterStageRef}
        data-testid="descent-character-stage"
        aria-hidden="true"
        className="pointer-events-none fixed right-3 bottom-6 z-30 aspect-[3/4] w-28 sm:w-32 md:right-8 md:bottom-8 md:w-56 lg:right-10 lg:w-64 xl:right-14 xl:w-72"
        style={{ opacity: 0, transform: "translate3d(0px, 0px, 0)" }}
      >
        {/* Atmospheric orbital ring & slipstream aura behind falling character */}
        <svg
          viewBox="0 0 240 320"
          aria-hidden="true"
          className="descent-slipstream pointer-events-none absolute inset-0 h-full w-full opacity-55"
        >
          <circle
            cx="120"
            cy="155"
            r="84"
            fill="none"
            stroke="var(--color-accent)"
            strokeWidth="1"
            strokeDasharray="6 8"
            opacity="0.45"
          />
          <circle
            cx="120"
            cy="155"
            r="104"
            fill="none"
            stroke="var(--color-border)"
            strokeWidth="1"
            strokeDasharray="2 10"
            opacity="0.55"
          />
          <line x1="56" y1="24" x2="56" y2="86" stroke="var(--color-accent)" strokeWidth="1.2" opacity="0.35" strokeLinecap="round" />
          <line x1="186" y1="36" x2="186" y2="104" stroke="var(--color-accent)" strokeWidth="1.2" opacity="0.35" strokeLinecap="round" />
          <line x1="120" y1="8" x2="120" y2="52" stroke="var(--color-accent)" strokeWidth="1" opacity="0.25" strokeLinecap="round" />
        </svg>

        {DESCENT_POSE_LIST.map(({ key, src }) => (
          <img
            key={key}
            ref={(el) => {
              poseRefs.current[key] = el;
            }}
            src={src}
            width={CHARACTER_DIMENSIONS.width}
            height={CHARACTER_DIMENSIONS.height}
            alt=""
            loading="lazy"
            decoding="async"
            data-descent-pose={key}
            className="pointer-events-none absolute inset-0 h-full w-full object-contain"
            style={{ opacity: 0 }}
          />
        ))}
      </div>

      {/* Reduced-motion static landed pose anchored at launchpad (#contact / #footer) */}
      <div
        ref={staticLandedRef}
        data-testid="descent-static-landed"
        aria-hidden="true"
        className="pointer-events-none absolute right-4 bottom-6 z-20 aspect-[3/4] w-28 sm:w-32 md:right-10 md:bottom-8 md:w-48"
        style={{ opacity: 0 }}
      >
        <img
          src={CHARACTER_POSES.landed}
          width={CHARACTER_DIMENSIONS.width}
          height={CHARACTER_DIMENSIONS.height}
          alt=""
          loading="lazy"
          decoding="async"
          className="h-full w-full object-contain"
        />
      </div>
    </div>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export { HeroCharacterSlot, getHeroSeatedVisibility, subscribeHeroSeatedVisibility };
export default DescentStage;
