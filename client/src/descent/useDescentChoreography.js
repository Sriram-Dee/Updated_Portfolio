import { useEffect } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { MotionPathPlugin } from "gsap/MotionPathPlugin";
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
  gsap.registerPlugin(ScrollTrigger, MotionPathPlugin);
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

const HERO_LAUNCH_STEPS = ["fall5", "fall6", "fall1", "fall9"];
const FIRST_LEFT_STEPS = ["fall9", "fall3", "fall2", "fall7"];
const GLIDE_LEFT_STEPS = ["fall3", "fall2", "fall7", "fall3"];
const GLIDE_RIGHT_STEPS = ["fall5", "fall6", "fall1", "fall9", "fall3"];
const CONTACT_LEFT_STEPS = ["fall3", "fall2", "fall7", "fall4"];
const CONTACT_RIGHT_STEPS = ["fall5", "fall6", "fall9", "fall4"];

function pickSequencePose(sequence, progress) {
  if (!Array.isArray(sequence) || sequence.length === 0) return "fall1";
  const clamped = Math.max(0, Math.min(0.999, progress));
  const idx = Math.floor(clamped * sequence.length);
  return sequence[Math.min(sequence.length - 1, Math.max(0, idx))];
}

function showOnlyPoseImmediate(poseRefs, activeKey) {
  const map = poseRefs.current;
  if (!map) return;
  Object.keys(map).forEach((key) => {
    const el = map[key];
    if (!el) return;
    gsap.killTweensOf(el);
    el.style.opacity = key === activeKey ? "1" : "0";
  });
}

/**
 * Time-based overlapping sprite crossfade driven by GSAP (independent of scroll pause):
 * When the target sprite changes, the previous sprite immediately begins fading out
 * while the next sprite fades in after a brief 50ms overlap delay, finishing cleanly
 * even if the user stops scrolling mid-transition.
 */
function createPoseTransitionController(poseRefs) {
  let activeKey = null;

  const setTarget = (nextKey, { immediate = false } = {}) => {
    if (!nextKey || nextKey === activeKey) return;
    const prevKey = activeKey;
    activeKey = nextKey;

    if (immediate) {
      showOnlyPoseImmediate(poseRefs, nextKey);
      return;
    }

    const map = poseRefs.current;
    if (!map) return;

    Object.keys(map).forEach((key) => {
      const el = map[key];
      if (!el) return;

      if (key === nextKey) {
        gsap.killTweensOf(el);
        gsap.to(el, {
          opacity: 1,
          duration: 0.28,
          delay: prevKey ? 0.03 : 0,
          ease: "power2.out",
          overwrite: "auto",
        });
      } else if (key === prevKey) {
        gsap.killTweensOf(el);
        gsap.to(el, {
          opacity: 0,
          duration: 0.24,
          ease: "power2.inOut",
          overwrite: "auto",
        });
      } else if (Number.parseFloat(el.style.opacity || "0") > 0.01) {
        gsap.killTweensOf(el);
        gsap.to(el, {
          opacity: 0,
          duration: 0.16,
          ease: "power2.out",
          overwrite: "auto",
        });
      }
    });
  };

  const reset = () => {
    activeKey = null;
  };

  return { setTarget, reset };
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
        y: isDesktop ? 64 : 16,
        scale: isDesktop ? 0.92 : 0.98,
      },
      {
        opacity: 1,
        y: 0,
        scale: 1,
        duration: isDesktop ? 0.72 : 0.36,
        stagger: isDesktop ? 0.16 : 0.07,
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
    const poseCtrl = createPoseTransitionController(poseRefs);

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
        const launchT = p <= 0.08 ? 0 : Math.min(1, (p - 0.08) / 0.92);
        poseCtrl.setTarget(pickSequencePose(HERO_LAUNCH_STEPS, launchT), {
          immediate: p <= 0.08,
        });
        setShockwaveActive(shockwaveRef.current, false);
      }
    };

    const buildHeroAndDescent = (isDesktop) => {
      const stageEl = characterStageRef.current;
      const shockEl = shockwaveRef.current;
      const staticEl = staticLandedRef.current;
      if (staticEl) staticEl.style.opacity = "0";
      setShockwaveActive(shockEl, false);

      const vw = window.innerWidth || (isDesktop ? 1280 : 390);
      const vh = window.innerHeight || 800;
      const baseStageW = stageEl?.offsetWidth || (isDesktop ? 240 : 112);
      const descentScale = isDesktop ? 0.82 : 0.78;
      const scaledHalfW = (baseStageW * descentScale) / 2;
      const edgePadding = isDesktop
        ? Math.max(24, Math.round(vw * 0.025))
        : Math.max(14, Math.round(vw * 0.04));
      // Keep safe breathing room from left/right viewport edges on mobile & desktop
      const safeEdgeX = Math.round(
        Math.max(vw * 0.16, vw / 2 - scaledHalfW - edgePadding)
      );
      const safeLowY = Math.round(vh * 0.08);

      // Measure actual chair center vs viewport 52vh so vault starts directly AT the chair!
      const heroRefs = resolveHeroRefs(rootRef.current);
      const heroContainerEl = document.getElementById("hero");
      let heroSeatOffsetY = isDesktop ? 58 : 34;
      let heroSeatScale = isDesktop ? 1.38 : 1.04;
      if (heroRefs.chairEl && stageEl?.offsetWidth) {
        const heroTop = heroContainerEl
          ? heroContainerEl.getBoundingClientRect().top
          : 0;
        const chairRect = heroRefs.chairEl.getBoundingClientRect();
        if (chairRect.height > 0) {
          heroSeatOffsetY =
            chairRect.top - heroTop + chairRect.height * 0.48 - vh * 0.52;
          heroSeatScale = Number(
            Math.max(0.85, Math.min(1.65, chairRect.width / stageEl.offsetWidth)).toFixed(2)
          );
        }
      }

      const heroExitPoint = {
        x: Math.round(safeEdgeX * 0.92),
        y: Math.round(Math.max(vh * 0.02, heroSeatOffsetY - 8)),
      };
      const bodySections = [
        "about",
        "skills",
        "work",
        "experience",
        "education",
        "honors",
        "contact",
      ]
        .filter((id) => activeIds.includes(id))
        .map((id) => ({ id, el: document.getElementById(id) }))
        .filter((item) => Boolean(item.el));
      const firstBodyEl = bodySections[0]?.el || null;
      const lastBodyEl = bodySections[bodySections.length - 1]?.el || null;

      if (activeIds.includes("hero")) {
        const heroEl = document.getElementById("hero");
        if (heroEl && stageEl) {
          const heroTl = gsap.timeline({
            scrollTrigger: {
              trigger: heroEl,
              start: "top top",
              end: isDesktop ? "+=34%" : "bottom 66%",
              pin: isDesktop,
              pinSpacing: false,
              scrub: true,
              onEnter: () => setWillChange(stageEl, true),
              onEnterBack: () => setWillChange(stageEl, true),
              onLeave: () => setWillChange(stageEl, false),
              onLeaveBack: () => setWillChange(stageEl, false),
              onUpdate: (self) => applyHeroProgress(self.progress),
            },
          });

          // Smooth curved MotionPath chair step-off -> vault to padded right edge (no overlap with body path)
          heroTl.fromTo(
            stageEl,
            {
              x: 0,
              y: heroSeatOffsetY,
              scale: heroSeatScale,
              rotation: 0,
            },
            {
              motionPath: {
                path: [
                  {
                    x: Math.round(safeEdgeX * 0.16),
                    y: Math.round(heroSeatOffsetY + (heroExitPoint.y - heroSeatOffsetY) * 0.25),
                  },
                  {
                    x: Math.round(safeEdgeX * 0.56),
                    y: Math.round(heroSeatOffsetY + (heroExitPoint.y - heroSeatOffsetY) * 0.65),
                  },
                  heroExitPoint,
                ],
                curviness: 0.65,
                autoRotate: false,
              },
              scale: descentScale,
              rotation: 5,
              ease: "power1.inOut",
            }
          );
        }
      }

      // Dense C1-smooth cosine glide in X paired with strictly monotonic downward drift in Y
      // so MotionPathPlugin cubic handles never bow upward or circulate the viewport.
      const minGlideY = heroExitPoint.y;
      const maxGlideY = Math.max(minGlideY + 32, safeLowY);
      const totalBodyStops = Math.max(1, bodySections.length);
      const samplesPerStop = 5;
      const totalSamples = totalBodyStops * samplesPerStop;
      const startX = heroExitPoint.x;
      const endAmplitude = Math.round(safeEdgeX * 0.96);
      const bodyWaypoints = [{ ...heroExitPoint }];
      for (let step = 1; step <= totalSamples; step += 1) {
        const t = step / totalSamples;
        const amp = startX + (endAmplitude - startX) * Math.min(1, t * 3);
        const rawX = Math.cos(t * totalBodyStops * Math.PI) * amp;
        bodyWaypoints.push({
          x: Math.round(rawX),
          y: Math.round(minGlideY + (maxGlideY - minGlideY) * t),
        });
      }
      const lastBodyWaypoint =
        bodyWaypoints[bodyWaypoints.length - 1] || heroExitPoint;

      let footerLocked = false;
      const isFooterPadReached = () => {
        const fEl = document.getElementById("footer");
        const pEl = fEl?.querySelector('[data-footer-landing-pad="true"]');
        const padPhase = pEl?.getAttribute("data-landing-phase");
        if (padPhase && padPhase !== "air") return true;
        const curVh = window.innerHeight || vh;
        const rect = pEl?.getBoundingClientRect();
        if (rect && rect.height > 0) return rect.top <= curVh * 0.46;
        const fRect = fEl?.getBoundingClientRect();
        return Boolean(fRect && fRect.height > 0 && fRect.top <= curVh * 0.36);
      };

      const hideStageForFooter = () => {
        footerLocked = true;
        if (stageEl) {
          stageEl.style.opacity = "0";
          stageEl.style.visibility = "hidden";
          setWillChange(stageEl, false);
        }
      };

      const showStageInAir = (alpha = 1) => {
        if (!stageEl) return;
        stageEl.style.visibility = "visible";
        stageEl.style.opacity = String(alpha);
      };

      const onFooterLock = () => {
        const fEl = document.getElementById("footer");
        const curVh = window.innerHeight || vh;
        const fRect = fEl?.getBoundingClientRect();
        if (fRect && fRect.height > 0 && fRect.top > curVh * 0.92) {
          return;
        }
        hideStageForFooter();
      };
      const onFooterUnlock = () => {
        footerLocked = false;
        if (stageEl) stageEl.style.visibility = "visible";
      };
      window.addEventListener("portfolio:footer-hide-stage", onFooterLock);
      window.addEventListener("portfolio:footer-air", onFooterUnlock);

      const revealStagePoseSequence = (sequence, progress) => {
        if (footerLocked || isFooterPadReached()) {
          hideStageForFooter();
          return;
        }
        showStageInAir(1);
        setShockwaveActive(shockEl, false);
        poseCtrl.setTarget(pickSequencePose(sequence, progress));
      };

      // Hero exits at the right edge (`+safeEdgeX`), so the first body glide moves left (`-1`)
      let travelDir = -1;
      let lastScrollDir = 1;
      let hasHorizontalDelta = false;
      const sectionIndexMap = new Map(bodySections.map((item, i) => [item.id, i]));
      const revealDirectionalPose = (
        progress,
        { sectionId = "", isFinalSection = false } = {}
      ) => {
        const legIdx = sectionIndexMap.get(sectionId) ?? 0;
        if (isFinalSection) {
          const seq = travelDir > 0 ? CONTACT_RIGHT_STEPS : CONTACT_LEFT_STEPS;
          revealStagePoseSequence(seq, progress);
          return;
        }
        if (travelDir > 0) {
          revealStagePoseSequence(GLIDE_RIGHT_STEPS, progress);
          return;
        }
        const leftSeq = legIdx === 0 ? FIRST_LEFT_STEPS : GLIDE_LEFT_STEPS;
        revealStagePoseSequence(leftSeq, progress);
      };

      if (stageEl && bodySections.length > 0 && bodyWaypoints.length >= 2) {
        let lastX = heroExitPoint.x;
        const smoothRotateTo =
          typeof gsap.quickTo === "function"
            ? gsap.quickTo(stageEl, "rotation", { duration: 0.45, ease: "sine.out" })
            : null;
        const bodyPathTl = gsap.timeline({
          scrollTrigger: {
            trigger: firstBodyEl,
            start: isDesktop ? "top 63%" : "top 65%",
            endTrigger: lastBodyEl,
            end: "bottom 78%",
            scrub: true,
            invalidateOnRefresh: true,
            onEnter: () => setWillChange(stageEl, true),
            onEnterBack: () => setWillChange(stageEl, true),
            onLeave: () => setWillChange(stageEl, false),
            onLeaveBack: () => setWillChange(stageEl, false),
            onUpdate: (self) => {
              if (self.direction === 1 || self.direction === -1) {
                lastScrollDir = self.direction;
              }
              const curX = Number(gsap.getProperty(stageEl, "x")) || 0;
              const dx = curX - lastX;
              lastX = curX;
              if (Math.abs(dx) > 0.25) {
                hasHorizontalDelta = true;
                travelDir = dx > 0 ? 1 : -1;
                const targetAngle = Math.max(-4.5, Math.min(4.5, dx * 0.35));
                if (smoothRotateTo) {
                  smoothRotateTo(targetAngle);
                } else {
                  gsap.set(stageEl, { rotation: dx > 0 ? 3 : -3 });
                }
              } else {
                // Keep facing the direction of travel when decelerating to a pause;
                // only use analytic slope (signed by lastScrollDir) before first movement.
                if (!hasHorizontalDelta) {
                  const slopeX =
                    -Math.sin(self.progress * totalBodyStops * Math.PI) *
                    lastScrollDir;
                  if (Math.abs(slopeX) > 0.15) {
                    travelDir = slopeX > 0 ? 1 : -1;
                  }
                }
                if (smoothRotateTo) {
                  smoothRotateTo(0);
                }
              }
            },
          },
        });

        bodyPathTl.fromTo(
          stageEl,
          {
            x: heroExitPoint.x,
            y: heroExitPoint.y,
            scale: descentScale,
          },
          {
            motionPath: {
              path: bodyWaypoints,
              curviness: 0.25,
              autoRotate: false,
            },
            scale: descentScale,
            ease: "none",
            immediateRender: false,
          }
        );
      }

      const registerSectionTrigger = ({ id, start, chime = null }) => {
        if (!activeIds.includes(id)) return;
        const sectionEl = document.getElementById(id);
        if (!sectionEl || !stageEl) return;
        ScrollTrigger.create({
          trigger: sectionEl,
          start,
          end: "bottom 50%",
          onEnter: () => {
            setWillChange(stageEl, true);
            if (chime !== null) playChime(chime);
          },
          onEnterBack: () => setWillChange(stageEl, true),
          onLeave: () => setWillChange(stageEl, false),
          onLeaveBack: () => setWillChange(stageEl, false),
          onUpdate: (self) => {
            revealDirectionalPose(self.progress, { sectionId: id });
          },
        });
      };

      [
        { id: "about", start: "top 65%", chime: 1 },
        { id: "skills", start: "top 50%", chime: 2 },
        { id: "work", start: "top 50%", chime: 3 },
      ].forEach(registerSectionTrigger);

      if (activeIds.includes("experience")) {
        const expEl = document.getElementById("experience");
        if (expEl && stageEl) {
          const pathInfo = prepareExperiencePath(expEl);
          const stopEls = Array.from(expEl.querySelectorAll("[data-experience-stop]"));
          stopEls.forEach((stop) => {
            stop.style.opacity = isDesktop ? "0.45" : "1";
          });

          ScrollTrigger.create({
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
              revealDirectionalPose(self.progress, { sectionId: "experience" });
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
          });
        }
      }

      [
        { id: "education", start: "top 50%" },
        { id: "honors", start: "top 65%" },
      ].forEach(registerSectionTrigger);

      if (activeIds.includes("contact")) {
        const contactEl = document.getElementById("contact");
        if (contactEl && stageEl) {
          ScrollTrigger.create({
            trigger: contactEl,
            start: "top 65%",
            end: "bottom 78%",
            onEnter: () => setWillChange(stageEl, true),
            onEnterBack: () => setWillChange(stageEl, true),
            onLeave: () => setWillChange(stageEl, false),
            onLeaveBack: () => setWillChange(stageEl, false),
            onUpdate: (self) => {
              revealDirectionalPose(self.progress, { sectionId: "contact", isFinalSection: true });
            },
          });
        }
      }

      // Frame-synchronized final dive (`fall4`) straight into & cleanly back out of `[data-footer-landing-pad="true"]`
      const footerEl = document.getElementById("footer");
      if (footerEl && stageEl) {
        let handedOff = false;
        const dispatchPadEvent = (name) => {
          window.dispatchEvent(new CustomEvent(name));
        };

        ScrollTrigger.create({
          trigger: footerEl,
          start: "top 78%",
          end: "top 34%",
          scrub: true,
          onEnter: () => setWillChange(stageEl, true),
          onEnterBack: () => {
            if (!isFooterPadReached()) {
              footerLocked = false;
              if (stageEl) stageEl.style.visibility = "visible";
            }
            setWillChange(stageEl, true);
          },
          onLeave: () => {
            const curVh = window.innerHeight || vh;
            const fRect = footerEl.getBoundingClientRect();
            if (fRect.height <= 0 || fRect.top > curVh * 0.85) {
              return;
            }
            hideStageForFooter();
            if (!handedOff) {
              handedOff = true;
              dispatchPadEvent("portfolio:footer-land");
            }
          },
          onLeaveBack: () => {
            handedOff = false;
            footerLocked = false;
            showStageInAir(1);
            poseCtrl.setTarget("fall4");
            gsap.set(stageEl, {
              x: lastBodyWaypoint.x,
              y: lastBodyWaypoint.y,
              scale: descentScale,
              rotation: 0,
            });
            dispatchPadEvent("portfolio:footer-air");
          },
          onUpdate: (self) => {
            const curVh = window.innerHeight || vh;
            const curVw = window.innerWidth || vw;
            const fRect = footerEl.getBoundingClientRect();
            if (fRect.height <= 0 || fRect.top > curVh * 0.85) {
              footerLocked = false;
              if (handedOff) {
                handedOff = false;
                dispatchPadEvent("portfolio:footer-air");
              }
              return;
            }
            const padEl = footerEl.querySelector('[data-footer-landing-pad="true"]');
            const padPhase = padEl?.getAttribute("data-landing-phase");
            const padRect = padEl?.getBoundingClientRect();
            const handoffAt = 0.78;
            const fadeStart = 0.66;
            const p = self.progress;

            if (p < handoffAt) {
              // If Footer already claimed touchdown (e.g. IO threshold on rapid jump),
              // keep DescentStage hidden until the user scrolls back up cleanly.
              if (padPhase && padPhase !== "air") {
                if (p < 0.64 && (!padRect || padRect.bottom > curVh)) {
                  handedOff = false;
                  footerLocked = false;
                  dispatchPadEvent("portfolio:footer-air");
                } else {
                  hideStageForFooter();
                  return;
                }
              }

              footerLocked = false;
              if (handedOff && p < 0.72) {
                handedOff = false;
                dispatchPadEvent("portfolio:footer-air");
              }

              const stageAlpha =
                p <= fadeStart
                  ? 1
                  : Math.max(0, 1 - (p - fadeStart) / (handoffAt - fadeStart));
              showStageInAir(stageAlpha.toFixed(3));
              poseCtrl.setTarget(p >= 0.34 ? "fall10" : "fall4");

              const rawT = Math.min(1, p / handoffAt);
              const easeP = rawT * rawT * (3 - 2 * rawT);

              if (padRect && padRect.height > 0) {
                const rawTargetX = padRect.left + padRect.width / 2 - curVw / 2;
                const rawTargetY = padRect.top + padRect.height * 0.42 - curVh * 0.52;
                const targetX = Math.max(-safeEdgeX, Math.min(safeEdgeX, rawTargetX));
                const targetY = Math.max(
                  -curVh * 0.36,
                  Math.min(curVh * 0.36, rawTargetY)
                );
                const curX = gsap.utils.interpolate(lastBodyWaypoint.x, targetX, easeP);
                const curY = gsap.utils.interpolate(lastBodyWaypoint.y, targetY, easeP);
                gsap.set(stageEl, {
                  x: curX,
                  y: curY,
                  scale: Number((descentScale - easeP * 0.06).toFixed(2)),
                  rotation: Number(((1 - easeP) * 4).toFixed(2)),
                });
              }
            } else {
              hideStageForFooter();
              if (!handedOff) {
                handedOff = true;
                dispatchPadEvent("portfolio:footer-land");
              }
            }
          },
        });
      }

      setupSectionStaggersAndParallax(isDesktop);
      return () => {
        window.removeEventListener("portfolio:footer-hide-stage", onFooterLock);
        window.removeEventListener("portfolio:footer-air", onFooterUnlock);
      };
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

    // Keep ScrollTrigger coordinates accurate as lazy <Suspense> sections, fonts, and images finish sizing.
    let resizeRaf = 0;
    let layoutObserver = null;
    const smoothContentEl =
      document.getElementById("smooth-content") || document.body;
    const scheduleRefresh = () => {
      if (resizeRaf) window.cancelAnimationFrame(resizeRaf);
      resizeRaf = window.requestAnimationFrame(() => {
        resizeRaf = 0;
        ScrollTrigger.refresh();
      });
    };
    if (typeof ResizeObserver === "function" && smoothContentEl) {
      let lastObservedH = smoothContentEl.getBoundingClientRect().height;
      layoutObserver = new ResizeObserver((entries) => {
        const nextH = entries[0]?.contentRect?.height ?? smoothContentEl.scrollHeight;
        if (Math.abs(nextH - lastObservedH) > 4) {
          lastObservedH = nextH;
          scheduleRefresh();
        }
      });
      layoutObserver.observe(smoothContentEl);
    }
    let fontsCancelled = false;
    document.fonts?.ready
      ?.then(() => {
        if (!fontsCancelled) scheduleRefresh();
      })
      .catch(() => {});

    const poseMap = poseRefs.current;
    return () => {
      fontsCancelled = true;
      window.cancelAnimationFrame(rafRefresh);
      if (resizeRaf) window.cancelAnimationFrame(resizeRaf);
      layoutObserver?.disconnect();
      poseCtrl.reset();
      if (poseMap) {
        Object.values(poseMap).forEach((el) => {
          if (el) gsap.killTweensOf(el);
        });
      }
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
