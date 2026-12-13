import { useEffect } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import {
  getExternalHeroSlotRefs,
  getHeroSeatedVisibility,
  notifyHeroSeatedVisibility,
  registerHeroCharacterSlot,
  subscribeHeroSeatedVisibility,
} from "./descentRegistry";
import { playChime } from "@/interactions/soundEngine";

export {
  getHeroSeatedVisibility,
  registerHeroCharacterSlot,
  subscribeHeroSeatedVisibility,
};

if (typeof window !== "undefined") {
  gsap.registerPlugin(ScrollTrigger);
}

const DEFAULT_FALLBACK_ORDER = [
  "hero",
  "about",
  "skills",
  "work",
  "experience",
  "education",
  "honors",
  "contact",
];

function showOnlyPose(poseRefs, activeKey, blend = 1) {
  const map = poseRefs.current;
  if (!map) return;
  Object.keys(map).forEach((key) => {
    const el = map[key];
    if (!el) return;
    el.style.opacity = key === activeKey ? String(blend) : "0";
  });
}

function resolveHeroRefs(rootEl) {
  const external = getExternalHeroSlotRefs();
  if (external && external.seatedWrapperEl) {
    return external;
  }
  if (!rootEl) return {};
  return {
    chairEl: rootEl.querySelector('[data-hero-chair="true"]'),
    seatedWrapperEl: rootEl.querySelector('[data-hero-seated="true"]'),
    phoneAnchorEl: rootEl.querySelector('[data-phone-anchor="true"]'),
  };
}

function prepareExperiencePath(expEl) {
  if (!expEl) return null;
  const pathEl = expEl.querySelector('[data-experience-path="true"]');
  if (!pathEl) return null;
  let length = 300;
  try {
    if (typeof pathEl.getTotalLength === "function") {
      length = pathEl.getTotalLength() || 300;
    }
  } catch {
    length = 300;
  }
  pathEl.style.strokeDasharray = String(length);
  pathEl.style.strokeDashoffset = String(length);
  return { pathEl, length };
}

function setWillChange(el, active) {
  if (!el) return;
  el.style.willChange = active ? "transform, opacity" : "auto";
}

function setShockwaveActive(shockwaveEl, active) {
  if (!shockwaveEl) return;
  shockwaveEl.style.opacity = active ? "1" : "0";
  if (active) {
    shockwaveEl.classList.add("landing-shockwave-active");
  } else {
    shockwaveEl.classList.remove("landing-shockwave-active");
  }
}

function revealAllStaggerItemsImmediate() {
  if (typeof document === "undefined") return;
  document.querySelectorAll("[data-stagger-item]").forEach((node) => {
    node.style.opacity = "1";
    node.style.transform = "none";
  });
}

function setupSectionStaggersAndParallax(isDesktop) {
  if (typeof document === "undefined") return;

  const groups = Array.from(document.querySelectorAll("[data-stagger-group]"));
  groups.forEach((group) => {
    const items = Array.from(group.querySelectorAll("[data-stagger-item]"));
    if (!items.length) return;

    const tl = gsap.timeline({
      scrollTrigger: {
        trigger: group,
        start: isDesktop ? "top 82%" : "top 88%",
        toggleActions: "play complete none reverse",
      },
    });

    tl.fromTo(
      items,
      {
        opacity: 0,
        y: isDesktop ? 84 : 40,
        scale: isDesktop ? 0.9 : 0.95,
      },
      {
        opacity: 1,
        y: 0,
        scale: 1,
        duration: isDesktop ? 0.85 : 0.56,
        stagger: isDesktop ? 0.2 : 0.11,
        ease: "power3.out",
      }
    );
  });

  if (!isDesktop) return;

  const parallaxNodes = Array.from(
    document.querySelectorAll("[data-parallax-depth]")
  );
  parallaxNodes.forEach((node) => {
    const depth = Number.parseFloat(
      node.getAttribute("data-parallax-depth") || "0"
    );
    if (!Number.isFinite(depth) || depth === 0) return;
    const parentSection = node.closest("section, footer") || node;
    gsap.fromTo(
      node,
      { yPercent: depth * 18 },
      {
        yPercent: depth * -22,
        ease: "none",
        scrollTrigger: {
          trigger: parentSection,
          start: "top bottom",
          end: "bottom top",
          scrub: 0.6,
        },
      }
    );
  });
}

/**
 * Coordinates ScrollTrigger choreography:
 * - Pinned Hero exit swaps cleanly at chair seat: `seated` + `PhoneOnCable` hide,
 *   empty leather chair (`chair-empty.webp`) stays behind, and `fall1` vaults out
 *   from the exact chair coordinates (never above the headline).
 * - Non-overlapping chained section trajectories (`immediateRender: false`) guide the
 *   character diagonally onto section ledges through `#about` -> `#contact`.
 * - Fixed `DescentStage` cleanly hides when `#footer` enters viewport so Footer's
 *   self-contained `[data-footer-landing-pad="true"]` always catches the 3-point
 *   Superhero Landing -> Standing Idle cleanly even on rapid scrollbar flings.
 */
export function useDescentChoreography({
  rootRef,
  characterStageRef,
  staticLandedRef,
  shockwaveRef,
  poseRefs,
  visibleSections = DEFAULT_FALLBACK_ORDER,
  sectionsReady = true,
  experienceCount = 0,
}) {
  const sectionsKey = Array.isArray(visibleSections)
    ? visibleSections.join(",")
    : DEFAULT_FALLBACK_ORDER.join(",");

  useEffect(() => {
    if (typeof window === "undefined") return undefined;

    const activeIds =
      Array.isArray(visibleSections) && visibleSections.length > 0
        ? visibleSections
        : DEFAULT_FALLBACK_ORDER;

    let heroDepartureSoundPlayed = false;

    const mm = gsap.matchMedia();

    const applyHeroProgress = (p) => {
      const heroRefs = resolveHeroRefs(rootRef.current);
      const stageEl = characterStageRef.current;

      // 3-phase smooth chair exit:
      // 0.00..0.08 -> subtle lean forward in chair
      // 0.08..0.24 -> smooth crossfade from seated -> upright step-off pose (`fall3`) in front of empty chair
      // 0.24..1.00 -> morph seamlessly into dynamic leap (`fall1`) toward `#about`
      const isSeatedVisible = p <= 0.16;
      const seatedFade =
        p <= 0.08 ? 1 : p >= 0.22 ? 0 : Math.max(0, 1 - (p - 0.08) / 0.14);
      const chairOpacity =
        p <= 0.08 ? 0 : p >= 0.2 ? 1 : Math.min(1, (p - 0.08) / 0.12);
      const stageOpacity =
        p <= 0.08 ? 0 : p >= 0.2 ? 1 : Math.min(1, (p - 0.08) / 0.12);

      if (heroRefs.seatedWrapperEl) {
        heroRefs.seatedWrapperEl.style.opacity = seatedFade.toFixed(3);
        heroRefs.seatedWrapperEl.style.transform =
          seatedFade > 0
            ? `translate3d(0, ${(-p * 18).toFixed(1)}px, 0) scale(${(1 + p * 0.04).toFixed(3)})`
            : "none";
        heroRefs.seatedWrapperEl.setAttribute(
          "data-seated-visible",
          String(isSeatedVisible)
        );
      }
      if (heroRefs.phoneAnchorEl) {
        heroRefs.phoneAnchorEl.style.opacity = seatedFade.toFixed(3);
        heroRefs.phoneAnchorEl.setAttribute(
          "data-seated-visible",
          String(isSeatedVisible)
        );
      }
      if (heroRefs.chairEl) {
        heroRefs.chairEl.style.opacity = chairOpacity.toFixed(3);
      }

      const heroEl = document.getElementById("hero");
      if (heroEl) {
        const uiOp = p <= 0.04 ? 1 : Math.max(0, 1 - (p - 0.04) / 0.28);
        heroEl.querySelectorAll('[data-hero-ui="true"]').forEach((node) => {
          node.style.opacity = uiOp.toFixed(3);
        });
      }

      notifyHeroSeatedVisibility(isSeatedVisible, seatedFade);

      if (p > 0.18 && !heroDepartureSoundPlayed) {
        heroDepartureSoundPlayed = true;
        playChime(0);
      } else if (p <= 0.06) {
        heroDepartureSoundPlayed = false;
      }

      if (stageEl) {
        stageEl.style.opacity = stageOpacity.toFixed(3);
        if (p < 0.22) {
          showOnlyPose(poseRefs, "fall3");
        } else if (p < 0.38) {
          const blend = (p - 0.22) / 0.16;
          if (poseRefs.current?.fall3)
            poseRefs.current.fall3.style.opacity = (1 - blend).toFixed(3);
          if (poseRefs.current?.fall1)
            poseRefs.current.fall1.style.opacity = blend.toFixed(3);
        } else {
          showOnlyPose(poseRefs, "fall1");
        }
        setShockwaveActive(shockwaveRef.current, false);
      }
    };

    const buildHeroAndDescent = (isDesktop) => {
      const stageEl = characterStageRef.current;
      const shockEl = shockwaveRef.current;
      const staticEl = staticLandedRef.current;
      if (staticEl) staticEl.style.opacity = "0";
      setShockwaveActive(shockEl, false);

      // Measure actual chair center vs viewport 52vh so vault starts directly AT the chair!
      const heroRefs = resolveHeroRefs(rootRef.current);
      let heroSeatOffsetY = isDesktop ? 58 : 34;
      let heroSeatScale = isDesktop ? 1.38 : 1.04;
      if (heroRefs.chairEl && stageEl?.offsetWidth) {
        const chairRect = heroRefs.chairEl.getBoundingClientRect();
        if (chairRect.height > 0) {
          heroSeatOffsetY =
            chairRect.top + chairRect.height * 0.48 - window.innerHeight * 0.52;
          heroSeatScale = Number(
            Math.max(0.85, Math.min(1.65, chairRect.width / stageEl.offsetWidth)).toFixed(2)
          );
        }
      }

      const W = isDesktop
        ? {
            heroMidX: "14vw",
            heroMidY: Math.max(-4, heroSeatOffsetY * 0.52),
            heroEndX: "34vw",
            heroEndY: "2vh",
            aboutLandX: "38vw",
            aboutLandY: "4vh",
            aboutExitX: "-38vw",
            aboutExitY: "6vh",
            skillsDockX: "-41vw",
            skillsDockY: "10vh",
            skillsExitX: "36vw",
            skillsExitY: "2vh",
            workDockX: "40vw",
            workDockY: "6vh",
            workExitX: "-36vw",
            workExitY: "4vh",
            expLeftX: "-38vw",
            expRightX: "38vw",
            eduX: "39vw",
            eduY: "2vh",
            honorsX: "40vw",
            honorsY: "6vh",
            contactX: "40vw",
            contactY: "10vh",
          }
        : {
            heroMidX: "6vw",
            heroMidY: Math.max(0, heroSeatOffsetY * 0.65),
            heroEndX: "12vw",
            heroEndY: "4vh",
            aboutLandX: "12vw",
            aboutLandY: "6vh",
            aboutExitX: "-11vw",
            aboutExitY: "4vh",
            skillsDockX: "-13vw",
            skillsDockY: "8vh",
            skillsExitX: "11vw",
            skillsExitY: "4vh",
            workDockX: "13vw",
            workDockY: "8vh",
            workExitX: "-10vw",
            workExitY: "4vh",
            expLeftX: "-11vw",
            expRightX: "10vw",
            eduX: "11vw",
            eduY: "6vh",
            honorsX: "12vw",
            honorsY: "8vh",
            contactX: "14vw",
            contactY: "10vh",
          };

      if (activeIds.includes("hero")) {
        const heroEl = document.getElementById("hero");
        if (heroEl && stageEl) {
          const heroTl = gsap.timeline({
            scrollTrigger: {
              trigger: heroEl,
              start: "top top",
              end: isDesktop ? "+=44%" : "bottom 48%",
              pin: isDesktop,
              pinSpacing: false,
              scrub: 0.45,
              onEnter: () => setWillChange(stageEl, true),
              onEnterBack: () => setWillChange(stageEl, true),
              onLeave: () => setWillChange(stageEl, false),
              onLeaveBack: () => setWillChange(stageEl, false),
              onUpdate: (self) => applyHeroProgress(self.progress),
            },
          });

          // Smooth 3-beat chair exit: stand upright right beside chair (`0..0.3`) -> push off forward-right -> vault outward
          heroTl
            .fromTo(
              stageEl,
              {
                x: "0vw",
                y: heroSeatOffsetY,
                scale: heroSeatScale,
                rotation: 0,
              },
              {
                x: "2vw",
                y: heroSeatOffsetY - 8,
                scale: Math.max(0.95, heroSeatScale * 0.92),
                rotation: 2,
                ease: "power1.out",
                duration: 0.25,
              }
            )
            .to(stageEl, {
              x: W.heroMidX,
              y: W.heroMidY,
              scale: isDesktop ? 1.02 : 0.9,
              rotation: 8,
              ease: "power2.out",
              duration: 0.35,
            })
            .to(stageEl, {
              x: W.heroEndX,
              y: W.heroEndY,
              scale: isDesktop ? 0.88 : 0.82,
              rotation: 6,
              ease: "power1.inOut",
              duration: 0.4,
            });
        }
      }

      if (activeIds.includes("about")) {
        const aboutEl = document.getElementById("about");
        if (aboutEl && stageEl) {
          const tl = gsap.timeline({
            scrollTrigger: {
              trigger: aboutEl,
              start: "top 65%",
              end: "bottom 50%",
              scrub: 0.5,
              onEnter: () => {
                setWillChange(stageEl, true);
                playChime(1);
              },
              onEnterBack: () => setWillChange(stageEl, true),
              onLeave: () => setWillChange(stageEl, false),
              onLeaveBack: () => setWillChange(stageEl, false),
              onUpdate: (self) => {
                stageEl.style.opacity = "1";
                setShockwaveActive(shockEl, false);
                showOnlyPose(
                  poseRefs,
                  self.progress > 0.35 && self.progress < 0.72
                    ? "fall3"
                    : self.progress >= 0.72
                      ? "fall2"
                      : "fall1"
                );
              },
            },
          });
          tl.to(stageEl, {
            x: W.aboutLandX,
            y: W.aboutLandY,
            scale: isDesktop ? 0.84 : 0.78,
            rotation: 0,
            ease: "power2.out",
            immediateRender: false,
            duration: 0.5,
          }).to(stageEl, {
            x: W.aboutExitX,
            y: W.aboutExitY,
            scale: isDesktop ? 0.82 : 0.76,
            rotation: -8,
            ease: "power2.inOut",
            duration: 0.5,
          });
        }
      }

      if (activeIds.includes("skills")) {
        const skillsEl = document.getElementById("skills");
        if (skillsEl && stageEl) {
          const tl = gsap.timeline({
            scrollTrigger: {
              trigger: skillsEl,
              start: "top 50%",
              end: "bottom 50%",
              scrub: 0.5,
              onEnter: () => {
                setWillChange(stageEl, true);
                playChime(2);
              },
              onEnterBack: () => setWillChange(stageEl, true),
              onLeave: () => setWillChange(stageEl, false),
              onLeaveBack: () => setWillChange(stageEl, false),
              onUpdate: (self) => {
                stageEl.style.opacity = "1";
                setShockwaveActive(shockEl, false);
                showOnlyPose(
                  poseRefs,
                  self.progress < 0.35
                    ? "fall2"
                    : self.progress < 0.72
                      ? "fall3"
                      : "fall1"
                );
              },
            },
          });
          tl.to(stageEl, {
            x: W.skillsDockX,
            y: W.skillsDockY,
            scale: isDesktop ? 0.78 : 0.72,
            rotation: 0,
            ease: "power2.out",
            immediateRender: false,
            duration: 0.52,
          }).to(stageEl, {
            x: W.skillsExitX,
            y: W.skillsExitY,
            scale: isDesktop ? 0.8 : 0.74,
            rotation: 8,
            ease: "power2.inOut",
            duration: 0.48,
          });
        }
      }

      if (activeIds.includes("work")) {
        const workEl = document.getElementById("work");
        if (workEl && stageEl) {
          const tl = gsap.timeline({
            scrollTrigger: {
              trigger: workEl,
              start: "top 50%",
              end: "bottom 50%",
              scrub: 0.5,
              onEnter: () => {
                setWillChange(stageEl, true);
                playChime(3);
              },
              onEnterBack: () => setWillChange(stageEl, true),
              onLeave: () => setWillChange(stageEl, false),
              onLeaveBack: () => setWillChange(stageEl, false),
              onUpdate: (self) => {
                stageEl.style.opacity = "1";
                setShockwaveActive(shockEl, false);
                showOnlyPose(
                  poseRefs,
                  self.progress < 0.35
                    ? "fall1"
                    : self.progress < 0.72
                      ? "fall3"
                      : "fall2"
                );
              },
            },
          });
          tl.to(stageEl, {
            x: W.workDockX,
            y: W.workDockY,
            scale: isDesktop ? 0.78 : 0.72,
            rotation: 0,
            ease: "power2.out",
            immediateRender: false,
            duration: 0.52,
          }).to(stageEl, {
            x: W.workExitX,
            y: W.workExitY,
            scale: isDesktop ? 0.82 : 0.76,
            rotation: -6,
            ease: "power2.inOut",
            duration: 0.48,
          });
        }
      }

      if (activeIds.includes("experience")) {
        const expEl = document.getElementById("experience");
        if (expEl && stageEl) {
          const pathInfo = prepareExperiencePath(expEl);
          const stopEls = Array.from(expEl.querySelectorAll("[data-experience-stop]"));
          stopEls.forEach((stop) => {
            stop.style.opacity = isDesktop ? "0.45" : "1";
          });

          const tl = gsap.timeline({
            scrollTrigger: {
              trigger: expEl,
              start: "top 50%",
              end: "bottom 50%",
              scrub: 0.5,
              onEnter: () => {
                setWillChange(stageEl, true);
                playChime(4);
              },
              onEnterBack: () => setWillChange(stageEl, true),
              onLeave: () => setWillChange(stageEl, false),
              onLeaveBack: () => setWillChange(stageEl, false),
              onUpdate: (self) => {
                stageEl.style.opacity = "1";
                setShockwaveActive(shockEl, false);
                showOnlyPose(poseRefs, self.progress > 0.55 ? "fall3" : "fall2");
                if (pathInfo) {
                  const drawLen = pathInfo.length * (1 - self.progress);
                  pathInfo.pathEl.style.strokeDashoffset = String(Math.max(0, drawLen));
                }
                const total = Math.max(stopEls.length, experienceCount, 1);
                stopEls.forEach((stop, idx) => {
                  const threshold = (idx + 0.1) / (total + 0.35);
                  const visible = !isDesktop || self.progress >= threshold;
                  stop.style.opacity = visible ? "1" : "0.45";
                });
              },
            },
          });

          tl.to(stageEl, {
            x: W.expLeftX,
            y: "4vh",
            scale: isDesktop ? 0.82 : 0.76,
            rotation: -5,
            ease: "sine.inOut",
            immediateRender: false,
            duration: 0.45,
          }).to(stageEl, {
            x: W.expRightX,
            y: "4vh",
            scale: isDesktop ? 0.84 : 0.78,
            rotation: 4,
            ease: "sine.inOut",
            duration: 0.55,
          });
        }
      }

      if (activeIds.includes("education")) {
        const eduEl = document.getElementById("education");
        if (eduEl && stageEl) {
          const tl = gsap.timeline({
            scrollTrigger: {
              trigger: eduEl,
              start: "top 50%",
              end: "bottom 50%",
              scrub: 0.45,
              onEnter: () => setWillChange(stageEl, true),
              onEnterBack: () => setWillChange(stageEl, true),
              onLeave: () => setWillChange(stageEl, false),
              onLeaveBack: () => setWillChange(stageEl, false),
              onUpdate: () => {
                stageEl.style.opacity = "1";
                setShockwaveActive(shockEl, false);
                showOnlyPose(poseRefs, "fall3");
              },
            },
          });
          tl.to(stageEl, {
            x: W.eduX,
            y: W.eduY,
            scale: isDesktop ? 0.84 : 0.78,
            rotation: 2,
            ease: "power1.inOut",
            immediateRender: false,
          });
        }
      }

      if (activeIds.includes("honors")) {
        const honorsEl = document.getElementById("honors");
        if (honorsEl && stageEl) {
          const tl = gsap.timeline({
            scrollTrigger: {
              trigger: honorsEl,
              start: "top 50%",
              end: "bottom 50%",
              scrub: 0.45,
              onEnter: () => setWillChange(stageEl, true),
              onEnterBack: () => setWillChange(stageEl, true),
              onLeave: () => setWillChange(stageEl, false),
              onLeaveBack: () => setWillChange(stageEl, false),
              onUpdate: (self) => {
                stageEl.style.opacity = "1";
                setShockwaveActive(shockEl, false);
                showOnlyPose(poseRefs, self.progress > 0.45 ? "fall4" : "fall3");
              },
            },
          });
          tl.to(stageEl, {
            x: W.honorsX,
            y: W.honorsY,
            scale: isDesktop ? 0.86 : 0.78,
            rotation: 0,
            ease: "power2.in",
            immediateRender: false,
          });
        }
      }

      if (activeIds.includes("contact")) {
        const contactEl = document.getElementById("contact");
        if (contactEl && stageEl) {
          const tl = gsap.timeline({
            scrollTrigger: {
              trigger: contactEl,
              start: "top 50%",
              end: "bottom 75%",
              scrub: 0.45,
              onEnter: () => setWillChange(stageEl, true),
              onEnterBack: () => setWillChange(stageEl, true),
              onLeave: () => setWillChange(stageEl, false),
              onLeaveBack: () => setWillChange(stageEl, false),
              onUpdate: () => {
                stageEl.style.opacity = "1";
                setShockwaveActive(shockEl, false);
                showOnlyPose(poseRefs, "fall4");
              },
            },
          });
          tl.to(stageEl, {
            x: W.contactX,
            y: W.contactY,
            scale: isDesktop ? 0.8 : 0.74,
            rotation: 0,
            ease: "power2.in",
            immediateRender: false,
          });
        }
      }

      // Frame-synchronized final dive (`fall4`) straight into `[data-footer-landing-pad="true"]`
      const footerEl = document.getElementById("footer");
      if (footerEl && stageEl) {
        let handedOff = false;
        const dispatchPadEvent = (name) => {
          window.dispatchEvent(new CustomEvent(name));
        };

        ScrollTrigger.create({
          trigger: footerEl,
          start: "top 95%",
          end: "top 42%",
          scrub: true,
          onEnter: () => setWillChange(stageEl, true),
          onLeaveBack: () => {
            handedOff = false;
            stageEl.style.opacity = "1";
            showOnlyPose(poseRefs, "fall4");
            dispatchPadEvent("portfolio:footer-air");
          },
          onUpdate: (self) => {
            const padEl = footerEl.querySelector('[data-footer-landing-pad="true"]');
            const vh = window.innerHeight || 800;
            const padRect = padEl?.getBoundingClientRect();
            const padReady = padRect
              ? padRect.top <= vh * 0.68
              : self.progress >= 0.75;

            if (!padReady) {
              if (handedOff) {
                handedOff = false;
                dispatchPadEvent("portfolio:footer-air");
              }
              stageEl.style.opacity = "1";
              showOnlyPose(poseRefs, "fall4");

              if (padRect && isDesktop) {
                const targetX = padRect.left + padRect.width / 2 - window.innerWidth / 2;
                const targetY =
                  padRect.top + padRect.height * 0.42 - vh * 0.52;
                const easeP = Math.min(1, self.progress / 0.78);
                const curX = gsap.utils.interpolate(window.innerWidth * 0.41, targetX, easeP);
                const curY = gsap.utils.interpolate(vh * 0.12, targetY, easeP);
                stageEl.style.transform = `translate3d(calc(-50% + ${curX.toFixed(1)}px), calc(-50% + ${curY.toFixed(1)}px), 0) scale(${(0.84 - easeP * 0.08).toFixed(2)})`;
              }
            } else {
              stageEl.style.opacity = "0";
              setWillChange(stageEl, false);
              if (!handedOff) {
                handedOff = true;
                dispatchPadEvent("portfolio:footer-land");
              }
            }
          },
        });
      }

      setupSectionStaggersAndParallax(isDesktop);
    };

    mm.add(
      "(min-width: 768px) and (prefers-reduced-motion: no-preference)",
      () => buildHeroAndDescent(true)
    );

    mm.add(
      "(max-width: 767px) and (prefers-reduced-motion: no-preference)",
      () => buildHeroAndDescent(false)
    );

    mm.add("(prefers-reduced-motion: reduce)", () => {
      revealAllStaggerItemsImmediate();
      const heroRefs = resolveHeroRefs(rootRef.current);
      if (heroRefs.seatedWrapperEl) {
        heroRefs.seatedWrapperEl.style.opacity = "1";
        heroRefs.seatedWrapperEl.setAttribute("data-seated-visible", "true");
      }
      if (heroRefs.phoneAnchorEl) {
        heroRefs.phoneAnchorEl.style.opacity = "1";
        heroRefs.phoneAnchorEl.setAttribute("data-seated-visible", "true");
      }
      if (heroRefs.chairEl) {
        heroRefs.chairEl.style.opacity = "0";
      }
      if (characterStageRef.current) {
        characterStageRef.current.style.opacity = "0";
      }
      if (staticLandedRef.current) {
        staticLandedRef.current.style.opacity = "1";
      }
      document.querySelectorAll('#hero [data-hero-ui="true"]').forEach((node) => {
        node.style.opacity = "1";
      });
      setShockwaveActive(shockwaveRef.current, false);
      notifyHeroSeatedVisibility(true, 1, true);

      const expEl = document.getElementById("experience");
      if (expEl) {
        const pathInfo = prepareExperiencePath(expEl);
        if (pathInfo) {
          pathInfo.pathEl.style.strokeDashoffset = "0";
        }
        expEl.querySelectorAll("[data-experience-stop]").forEach((stop) => {
          stop.style.opacity = "1";
          stop.style.transform = "scale(1)";
        });
      }
    });

    const rafRefresh = window.requestAnimationFrame(() => {
      ScrollTrigger.refresh();
    });

    return () => {
      window.cancelAnimationFrame(rafRefresh);
      mm.revert();
    };
  }, [
    rootRef,
    characterStageRef,
    staticLandedRef,
    shockwaveRef,
    poseRefs,
    sectionsKey,
    sectionsReady,
    experienceCount,
    visibleSections,
  ]);
}
