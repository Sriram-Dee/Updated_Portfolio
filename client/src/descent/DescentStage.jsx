/* eslint-disable react-refresh/only-export-components */
import { useEffect, useRef, useState } from "react";
import {
  CHARACTER_DIMENSIONS,
  CHARACTER_POSES,
} from "./characterContract";
import { HeroCharacterSlot } from "./HeroCharacterSlot";
import {
  getHeroSeatedVisibility,
  subscribeHeroSeatedVisibility,
  subscribeHeroSlotPresence,
} from "./descentRegistry";
import { useDescentChoreography } from "./useDescentChoreography";

export { HeroCharacterSlot, getHeroSeatedVisibility, subscribeHeroSeatedVisibility };

const DESCENT_POSE_KEYS = [
  "fall1",
  "fall2",
  "fall3",
  "fall4",
  "fall5",
  "fall6",
  "fall7",
  "fall8",
  "fall9",
  "fall10",
  "landed",
  "idle",
];

/**
 * Full-page fixed character descent overlay + reduced-motion static landing badge.
 * Cross-fades `fall-1..10` across parabolic section ledges, slams down with a
 * 3-point Superhero Landing (`landed.webp` + shockwave ring), and transforms cleanly
 * into Sriram's calm standing `idle.webp` pose at the footer launchpad.
 */
export function DescentStage({
  visibleSections = [],
  data = {},
  sectionsReady = true,
}) {
  const rootRef = useRef(null);
  const characterStageRef = useRef(null);
  const staticLandedRef = useRef(null);
  const shockwaveRef = useRef(null);
  const poseRefs = useRef({
    fall1: null,
    fall2: null,
    fall3: null,
    fall4: null,
    fall5: null,
    fall6: null,
    fall7: null,
    fall8: null,
    fall9: null,
    fall10: null,
    landed: null,
    idle: null,
  });

  const [hasExternalHeroSlot, setHasExternalHeroSlot] = useState(false);

  useEffect(() => subscribeHeroSlotPresence(setHasExternalHeroSlot), []);

  useDescentChoreography({
    rootRef,
    characterStageRef,
    staticLandedRef,
    shockwaveRef,
    poseRefs,
    visibleSections,
    sectionsReady,
    experienceCount: Array.isArray(data?.experience) ? data.experience.length : 0,
  });

  return (
    <div
      ref={rootRef}
      data-testid="descent-stage"
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-30 overflow-x-clip"
    >
      {/* Fallback Hero slot for standalone DescentStage harnesses/tests */}
      {!hasExternalHeroSlot && (
        <div className="sr-only">
          <HeroCharacterSlot isFallback />
        </div>
      )}

      {/* Animated scroll-driven character container with zero React re-renders per frame */}
      <div
        ref={characterStageRef}
        data-testid="descent-character-stage"
        className="pointer-events-none fixed left-1/2 top-[52%] z-30 w-28 sm:w-36 md:w-52 lg:w-64 aspect-[3/4] -translate-x-1/2 -translate-y-1/2"
        style={{ opacity: 0 }}
      >
        {/* Dynamic airborne speed lines & slipstream halo around character while descending */}
        <div
          data-falling-fx="true"
          className="pointer-events-none absolute -inset-x-6 -inset-y-8 overflow-visible"
          style={{
            opacity: 1,
            background:
              "radial-gradient(closest-side, color-mix(in srgb, var(--color-accent) 16%, transparent) 0%, transparent 72%)",
          }}
        >
          <span
            className="falling-wind-streak absolute left-[8%] top-[18%] h-14 w-[2px] rounded-full"
            style={{
              background:
                "linear-gradient(180deg, var(--color-accent), transparent)",
              animationDelay: "0s",
            }}
          />
          <span
            className="falling-wind-streak-alt absolute left-[22%] top-[52%] h-11 w-[2px] rounded-full"
            style={{
              background:
                "linear-gradient(180deg, var(--color-accent-secondary), transparent)",
              animationDelay: "0.18s",
            }}
          />
          <span
            className="falling-wind-streak absolute right-[10%] top-[24%] h-16 w-[2px] rounded-full"
            style={{
              background:
                "linear-gradient(180deg, var(--color-accent), transparent)",
              animationDelay: "0.1s",
            }}
          />
          <span
            className="falling-wind-streak-alt absolute right-[24%] top-[58%] h-12 w-[2px] rounded-full"
            style={{
              background:
                "linear-gradient(180deg, var(--color-accent-tertiary), transparent)",
              animationDelay: "0.31s",
            }}
          />
          <span
            className="falling-wind-streak absolute left-[48%] top-[8%] h-10 w-[1.5px] rounded-full"
            style={{
              background:
                "linear-gradient(180deg, var(--color-accent), transparent)",
              animationDelay: "0.24s",
            }}
          />
        </div>

        {/* Superhero landing shockwave ring at ground contact */}
        <div
          ref={shockwaveRef}
          data-landing-shockwave="true"
          className="landing-shockwave-ring pointer-events-none absolute inset-x-4 bottom-2 h-8"
          style={{ opacity: 0 }}
        />

        {DESCENT_POSE_KEYS.map((key) => (
          <img
            key={key}
            ref={(el) => {
              poseRefs.current[key] = el;
            }}
            src={CHARACTER_POSES[key]}
            alt=""
            width={CHARACTER_DIMENSIONS.width}
            height={CHARACTER_DIMENSIONS.height}
            loading="lazy"
            decoding="async"
            data-descent-pose={key}
            className="pointer-events-none absolute inset-0 h-full w-full object-contain drop-shadow-[0_18px_28px_rgba(11,18,32,0.34)]"
            style={{ opacity: 0 }}
          />
        ))}
      </div>

      {/* Reduced-motion fallback landing pose anchored near launchpad bottom */}
      <div
        ref={staticLandedRef}
        data-testid="descent-static-landed"
        className="pointer-events-none fixed bottom-4 right-4 sm:right-8 z-20 w-24 md:w-36 aspect-[3/4]"
        style={{ opacity: 0 }}
      >
        <img
          src={CHARACTER_POSES.idle}
          alt=""
          width={CHARACTER_DIMENSIONS.width}
          height={CHARACTER_DIMENSIONS.height}
          loading="lazy"
          decoding="async"
          className="h-full w-full object-contain drop-shadow-[0_14px_24px_rgba(11,18,32,0.28)]"
        />
      </div>
    </div>
  );
}

export default DescentStage;
