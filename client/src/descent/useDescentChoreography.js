import { useEffect } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import {
  getExternalHeroSlotRefs,
  getHeroSeatedVisibility,
  notifyHeroSeatedVisibility,
  registerHeroCharacterSlot,
  subscribeHeroSeatedVisibility,
  subscribeHeroSlotPresence,
} from "./descentRegistry";
import { playChime } from "../interactions/soundEngine";

if (typeof window !== "undefined") {
  gsap.registerPlugin(ScrollTrigger);
}

const DESKTOP_QUERY =
  "(min-width: 768px) and (prefers-reduced-motion: no-preference)";
const MOBILE_QUERY =
  "(max-width: 767px) and (prefers-reduced-motion: no-preference)";
const REDUCED_MOTION_QUERY = "(prefers-reduced-motion: reduce)";

const POSE_KEYS = ["fall1", "fall2", "fall3", "fall4", "landed"];

export {
  subscribeHeroSeatedVisibility,
  getHeroSeatedVisibility,
  registerHeroCharacterSlot,
  subscribeHeroSlotPresence,
};

function notifyVisibilityListeners(visible, opacity, force = false) {
  notifyHeroSeatedVisibility(visible, opacity, force);
}

function getActiveHeroRefs(fallbackHeroRefs) {
  const externalRefs = getExternalHeroSlotRefs();
  if (externalRefs?.seatedRef?.current) {
    return externalRefs;
  }
  return fallbackHeroRefs;
}

function applyExperienceStaticState() {
  if (typeof document === "undefined") return;
  const expSection = document.getElementById("experience");
  if (!expSection) return;

  const pathEl = expSection.querySelector('[data-experience-path="true"]');
  if (pathEl) {
    const length =
      typeof pathEl.getTotalLength === "function"
        ? pathEl.getTotalLength() || 600
        : 600;
    pathEl.style.strokeDasharray = String(length);
    pathEl.style.strokeDashoffset = "0";
  }

  expSection.querySelectorAll("[data-experience-stop]").forEach((stopEl) => {
    stopEl.style.opacity = "1";
    stopEl.style.transform = "none";
  });
}

/**
 * Drives GSAP `ScrollTrigger` descent choreography inside `gsap.matchMedia()`
 * using DOM refs only (zero per-frame React state updates).
 */
export function useDescentChoreography({
  visibleSections = [],
  data,
  characterStageRef,
  staticLandedRef,
  poseRefs,
  fallbackHeroRefs,
  hasExternalHeroSlot = false,
}) {
  const sectionsKey = Array.isArray(visibleSections)
    ? visibleSections.join(",")
    : "";
  const experienceCount = Array.isArray(data?.experience)
    ? data.experience.length
    : 0;

  useEffect(() => {
    if (typeof window === "undefined" || typeof document === "undefined") {
      return undefined;
    }

    const sectionList = sectionsKey ? sectionsKey.split(",") : [];

    const setActivePose = (activeKey) => {
      const refs = poseRefs?.current;
      if (!refs) return;
      POSE_KEYS.forEach((key) => {
        const el = refs[key];
        if (el) {
          el.style.opacity = key === activeKey ? "1" : "0";
        }
      });
    };

    const setWillChange = (isActive) => {
      const stageEl = characterStageRef?.current;
      if (stageEl) {
        stageEl.style.willChange = isActive ? "transform, opacity" : "auto";
      }
    };

    const applyHeroDeskProgress = (progress, forceNotify = false) => {
      const clamped = Math.max(0, Math.min(1, progress));
      const seatedOpacity = Math.max(0, Math.min(1, 1 - clamped * 1.5));
      const chairOpacity = Math.max(0, Math.min(1, clamped * 1.5));
      const seatedVisible = seatedOpacity > 0.15;

      const heroRefs = getActiveHeroRefs(fallbackHeroRefs);
      const seatedEl = heroRefs?.seatedRef?.current;
      const chairEl = heroRefs?.chairRef?.current;
      const anchorEl = heroRefs?.phoneAnchorRef?.current;

      if (chairEl) {
        chairEl.style.opacity = String(Number(chairOpacity.toFixed(3)));
      }
      if (seatedEl) {
        seatedEl.style.opacity = String(Number(seatedOpacity.toFixed(3)));
        seatedEl.dataset.seatedVisible = seatedVisible ? "true" : "false";
      }
      if (anchorEl) {
        anchorEl.style.opacity = String(Number(seatedOpacity.toFixed(3)));
        anchorEl.dataset.seatedVisible = seatedVisible ? "true" : "false";
        anchorEl.style.pointerEvents = seatedVisible ? "auto" : "none";
      }

      if (clamped > 0.25) {
        setActivePose("fall1");
      }

      notifyVisibilityListeners(seatedVisible, seatedOpacity, forceNotify);
    };

    const setupScrollScene = ({ isMobile }) => {
      const stageEl = characterStageRef?.current;
      if (staticLandedRef?.current) {
        staticLandedRef.current.style.opacity = "0";
      }
      applyHeroDeskProgress(0, true);
      setActivePose("fall1");

      const dockScale = isMobile ? 0.72 : 0.78;
      const dockX = isMobile ? 0 : 8;
      const dockY = isMobile ? 6 : -12;
      const activeScale = isMobile ? 0.8 : 1.02;

      sectionList.forEach((sectionId) => {
        const sectionEl = document.getElementById(sectionId);
        if (!sectionEl) return;

        if (sectionId === "hero") {
          const tl = gsap.timeline({
            scrollTrigger: {
              trigger: sectionEl,
              start: "top top",
              end: isMobile ? "bottom top" : "+=45%",
              scrub: true,
              pin: !isMobile,
              pinSpacing: false,
              onEnter: () => setWillChange(true),
              onEnterBack: () => setWillChange(true),
              onLeave: () => setWillChange(false),
              onLeaveBack: () => {
                setWillChange(false);
                applyHeroDeskProgress(0, true);
              },
              onUpdate: (self) => {
                applyHeroDeskProgress(self.progress);
              },
            },
          });

          if (stageEl) {
            tl.fromTo(
              stageEl,
              { opacity: 0, y: -36, scale: activeScale * 0.9 },
              {
                opacity: 1,
                y: isMobile ? 0 : -48,
                scale: activeScale,
                ease: "none",
                immediateRender: false,
              },
              0.25
            );
            if (typeof window !== "undefined" && window.scrollY > 120) {
              stageEl.style.opacity = "1";
            }
          }
          return;
        }

        if (sectionId === "about") {
          const tl = gsap.timeline({
            scrollTrigger: {
              trigger: sectionEl,
              start: "top center",
              end: "bottom center",
              scrub: true,
              pin: false,
              onEnter: () => {
                setWillChange(true);
                setActivePose("fall2");
                if (stageEl) stageEl.style.opacity = "1";
                playChime(0);
              },
              onEnterBack: () => {
                setWillChange(true);
                setActivePose("fall2");
                if (stageEl) stageEl.style.opacity = "1";
              },
              onLeave: () => setWillChange(false),
              onLeaveBack: () => setWillChange(false),
            },
          });
          if (stageEl) {
            tl.to(stageEl, {
              x: isMobile ? 0 : -14,
              y: isMobile ? 0 : -64,
              rotation: isMobile ? -2 : -5,
              scale: activeScale,
              opacity: 1,
              ease: "none",
            });
          }
          return;
        }

        if (sectionId === "skills" || sectionId === "work") {
          const tl = gsap.timeline({
            scrollTrigger: {
              trigger: sectionEl,
              start: "top 65%",
              end: "bottom 35%",
              scrub: true,
              pin: false,
              onEnter: () => {
                setWillChange(true);
                if (stageEl) stageEl.style.opacity = "1";
              },
              onEnterBack: () => {
                setWillChange(true);
                if (stageEl) stageEl.style.opacity = "1";
              },
              onLeave: () => setWillChange(false),
              onLeaveBack: () => setWillChange(false),
              onUpdate: (self) => {
                if (stageEl) stageEl.style.opacity = "1";
                const pose =
                  sectionId === "skills"
                    ? self.progress < 0.5
                      ? "fall2"
                      : "fall3"
                    : self.progress < 0.5
                      ? "fall3"
                      : "fall2";
                setActivePose(pose);
              },
            },
          });
          if (stageEl) {
            tl.to(stageEl, {
              x: dockX,
              y: dockY,
              scale: dockScale,
              rotation: sectionId === "skills" ? 3 : -3,
              opacity: 1,
              ease: "none",
            });
          }
          return;
        }

        if (sectionId === "experience") {
          const pathEl = sectionEl.querySelector(
            '[data-experience-path="true"]'
          );
          const stopEls = Array.from(
            sectionEl.querySelectorAll("[data-experience-stop]")
          );

          const tl = gsap.timeline({
            scrollTrigger: {
              trigger: sectionEl,
              start: "top 70%",
              end: "bottom 35%",
              scrub: true,
              pin: false,
              onEnter: () => {
                setWillChange(true);
                setActivePose("fall3");
                if (stageEl) stageEl.style.opacity = "1";
              },
              onEnterBack: () => {
                setWillChange(true);
                setActivePose("fall3");
                if (stageEl) stageEl.style.opacity = "1";
              },
              onLeave: () => setWillChange(false),
              onLeaveBack: () => setWillChange(false),
              onUpdate: (self) => {
                if (stageEl) stageEl.style.opacity = "1";
                setActivePose(self.progress < 0.65 ? "fall3" : "fall4");
              },
            },
          });

          if (pathEl) {
            const pathLength =
              typeof pathEl.getTotalLength === "function"
                ? pathEl.getTotalLength() || 600
                : 600;
            pathEl.style.strokeDasharray = String(pathLength);
            pathEl.style.strokeDashoffset = String(pathLength);
            tl.to(pathEl, { strokeDashoffset: 0, ease: "none" }, 0);
          }

          if (stopEls.length > 0) {
            tl.fromTo(
              stopEls,
              { opacity: 0.92, y: 18, scale: 0.98 },
              { opacity: 1, y: 0, scale: 1, stagger: 0.12, ease: "none" },
              0.08
            );
          }

          if (stageEl) {
            tl.to(
              stageEl,
              {
                x: isMobile ? 0 : -12,
                y: 8,
                scale: isMobile ? 0.74 : 0.88,
                rotation: 2,
                opacity: 1,
                ease: "none",
              },
              0
            );
          }
          return;
        }

        if (sectionId === "education") {
          const tl = gsap.timeline({
            scrollTrigger: {
              trigger: sectionEl,
              start: "top 70%",
              end: "bottom 40%",
              scrub: true,
              pin: false,
              onEnter: () => {
                setWillChange(true);
                setActivePose("fall4");
                if (stageEl) stageEl.style.opacity = "1";
              },
              onEnterBack: () => {
                setWillChange(true);
                setActivePose("fall4");
                if (stageEl) stageEl.style.opacity = "1";
              },
              onLeave: () => setWillChange(false),
              onLeaveBack: () => setWillChange(false),
            },
          });
          if (stageEl) {
            tl.to(stageEl, {
              x: isMobile ? 0 : -16,
              y: 10,
              scale: isMobile ? 0.74 : 0.86,
              rotation: 2,
              opacity: 1,
              ease: "none",
            });
          }
          return;
        }

        if (sectionId === "honors") {
          const tl = gsap.timeline({
            scrollTrigger: {
              trigger: sectionEl,
              start: "top 65%",
              end: "bottom 35%",
              scrub: true,
              pin: false,
              onEnter: () => {
                setWillChange(true);
                if (stageEl) stageEl.style.opacity = "1";
              },
              onEnterBack: () => {
                setWillChange(true);
                if (stageEl) stageEl.style.opacity = "1";
              },
              onLeave: () => setWillChange(false),
              onLeaveBack: () => setWillChange(false),
              onUpdate: (self) => {
                if (stageEl) stageEl.style.opacity = "1";
                setActivePose(self.progress < 0.6 ? "fall3" : "fall4");
              },
            },
          });
          if (stageEl) {
            tl.to(stageEl, {
              x: dockX,
              y: dockY,
              scale: dockScale,
              rotation: -2,
              opacity: 1,
              ease: "none",
            });
          }
          return;
        }

        if (sectionId === "contact") {
          const tl = gsap.timeline({
            scrollTrigger: {
              trigger: sectionEl,
              start: "top 75%",
              end: "bottom 80%",
              scrub: true,
              pin: false,
              onEnter: () => {
                setWillChange(true);
                setActivePose("fall4");
                if (stageEl) stageEl.style.opacity = "1";
              },
              onEnterBack: () => {
                setWillChange(true);
                setActivePose("landed");
                if (stageEl) stageEl.style.opacity = "1";
              },
              onLeave: () => setWillChange(false),
              onLeaveBack: () => setWillChange(false),
              onUpdate: (self) => {
                if (stageEl) stageEl.style.opacity = "1";
                setActivePose(self.progress >= 0.45 ? "landed" : "fall4");
              },
            },
          });
          if (stageEl) {
            tl.to(stageEl, {
              x: 0,
              y: 0,
              scale: isMobile ? 0.8 : 0.96,
              rotation: 0,
              opacity: 1,
              ease: "none",
            });
          }
        }
      });
    };

    const mm = gsap.matchMedia();

    mm.add(DESKTOP_QUERY, () => {
      setupScrollScene({ isMobile: false });
      return () => setWillChange(false);
    });

    mm.add(MOBILE_QUERY, () => {
      setupScrollScene({ isMobile: true });
      return () => setWillChange(false);
    });

    mm.add(REDUCED_MOTION_QUERY, () => {
      applyHeroDeskProgress(0, true);
      if (characterStageRef?.current) {
        characterStageRef.current.style.opacity = "0";
        characterStageRef.current.style.willChange = "auto";
      }
      if (staticLandedRef?.current) {
        staticLandedRef.current.style.opacity = "1";
      }
      applyExperienceStaticState();
    });

    return () => {
      setWillChange(false);
      mm.revert();
    };
  }, [
    sectionsKey,
    experienceCount,
    hasExternalHeroSlot,
    characterStageRef,
    staticLandedRef,
    poseRefs,
    fallbackHeroRefs,
  ]);
}
