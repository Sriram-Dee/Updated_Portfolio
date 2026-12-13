import fs from "node:fs";
import path from "node:path";
import { act, render, screen } from "@testing-library/react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import StackLayer, { STACK_LAYERS } from "../descent/StackLayer";
import DescentStage, {
  HeroCharacterSlot,
  getHeroSeatedVisibility,
  subscribeHeroSeatedVisibility,
} from "../descent/DescentStage";
import {
  CHARACTER_DIMENSIONS,
  CHARACTER_PHONE_ANCHOR,
  CHARACTER_POSES,
} from "../descent/characterContract";

const ALL_SECTIONS = [
  "hero",
  "about",
  "skills",
  "work",
  "experience",
  "education",
  "honors",
  "contact",
];

function mockMatchMedia({ width = 1280, reducedMotion = false } = {}) {
  const isDesktop = width >= 768;
  window.matchMedia = vi.fn().mockImplementation((query) => {
    let matches = false;
    if (query.includes("prefers-reduced-motion: reduce")) {
      matches = reducedMotion;
    } else if (query.includes("min-width: 768px")) {
      matches =
        isDesktop &&
        (!query.includes("prefers-reduced-motion: no-preference") ||
          !reducedMotion);
    } else if (query.includes("max-width: 767px")) {
      matches =
        !isDesktop &&
        (!query.includes("prefers-reduced-motion: no-preference") ||
          !reducedMotion);
    }

    return {
      matches,
      media: query,
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    };
  });
}

function mountSectionFixtures(sections = ALL_SECTIONS, includeExperiencePath = true) {
  const container = document.createElement("div");
  container.id = "test-sections-root";

  sections.forEach((id) => {
    const section = document.createElement("section");
    section.id = id;
    if (id === "experience" && includeExperiencePath) {
      const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
      const pathEl = document.createElementNS(
        "http://www.w3.org/2000/svg",
        "path"
      );
      pathEl.setAttribute("data-experience-path", "true");
      pathEl.setAttribute("d", "M 10 10 L 10 300");
      pathEl.getTotalLength = () => 300;
      svg.appendChild(pathEl);
      section.appendChild(svg);

      const stop1 = document.createElement("div");
      stop1.setAttribute("data-experience-stop", "0");
      const stop2 = document.createElement("div");
      stop2.setAttribute("data-experience-stop", "1");
      section.appendChild(stop1);
      section.appendChild(stop2);
    }
    container.appendChild(section);
  });

  const footer = document.createElement("footer");
  footer.id = "footer";
  container.appendChild(footer);

  document.body.appendChild(container);
  return container;
}

describe("DS-02: StackLayer & developer stack CSS/SVG layers", () => {
  it("exports all 7 canonical stack layer identifiers", () => {
    expect(STACK_LAYERS).toEqual([
      "browser",
      "frontend",
      "tooling",
      "api",
      "database",
      "cloud",
      "launchpad",
    ]);
  });

  it.each([
    ["hero", "browser"],
    ["about", "frontend"],
    ["skills", "tooling"],
    ["work", "api"],
    ["experience", "database"],
    ["education", "cloud"],
    ["honors", "cloud"],
    ["contact", "launchpad"],
    ["footer", "launchpad"],
  ])(
    "renders CSS + inline SVG for section '%s' (%s layer) with aria-hidden, pointer-events-none, and theme tokens",
    (sectionId, layer) => {
      const { container } = render(
        <StackLayer sectionId={sectionId} layer={layer} />
      );

      const root = container.firstElementChild;
      expect(root).toBeInTheDocument();
      expect(root).toHaveAttribute("aria-hidden", "true");
      expect(root).toHaveAttribute("data-layer", layer);
      expect(root).toHaveAttribute("data-section-layer", sectionId);
      expect(root.className).toContain("pointer-events-none");
      expect(root.className).toContain("overflow-hidden");

      // Must use inline SVG/CSS only, zero raster background images
      expect(root.querySelectorAll("img")).toHaveLength(0);
      const svgs = root.querySelectorAll("svg");
      expect(svgs.length).toBeGreaterThanOrEqual(1);

      // Must reference active theme CSS variables dynamically
      const markup = root.innerHTML;
      expect(markup).toMatch(/var\(--color-(accent|border|secondary|main)/);

      // Must include mobile simplification for dense/secondary motifs
      expect(markup).toContain("hidden md:block");
    }
  );
});

describe("DS-03 & DS-04: DescentStage, choreography, and phone anchor", () => {
  let fixturesEl = null;

  beforeEach(() => {
    fixturesEl = null;
    ScrollTrigger.getAll().forEach((st) => st.kill());
    mockMatchMedia({ width: 1280, reducedMotion: false });
  });

  afterEach(() => {
    ScrollTrigger.getAll().forEach((st) => st.kill());
    vi.restoreAllMocks();
    if (fixturesEl && fixturesEl.parentNode) {
      fixturesEl.parentNode.removeChild(fixturesEl);
    }
  });

  it("preloads ONLY seated.webp in client/index.html (AC-2.2)", () => {
    const htmlPath = path.resolve(process.cwd(), "index.html");
    const html = fs.readFileSync(htmlPath, "utf8");

    expect(html).toMatch(
      /<link[^>]*rel=["']preload["'][^>]*href=["']\/images\/character\/seated\.webp["'][^>]*>/i
    );

    const forbidden = [
      "chair-empty.webp",
      "fall-1.webp",
      "fall-2.webp",
      "fall-3.webp",
      "fall-4.webp",
      "landed.webp",
      "idle.webp",
    ];
    forbidden.forEach((file) => {
      expect(html).not.toContain(file);
    });
  });

  it("renders all character pose images with 1200x1600 dimensions, empty alt, and lazy loading below the fold", () => {
    fixturesEl = mountSectionFixtures();
    const { container } = render(
      <DescentStage visibleSections={ALL_SECTIONS} data={{ experience: [] }} />
    );

    const poseImages = Array.from(container.querySelectorAll("img"));
    const srcs = poseImages.map((img) => img.getAttribute("src"));

    Object.values(CHARACTER_POSES).forEach((poseSrc) => {
      expect(srcs).toContain(poseSrc);
    });

    poseImages.forEach((img) => {
      expect(img).toHaveAttribute("width", String(CHARACTER_DIMENSIONS.width));
      expect(img).toHaveAttribute(
        "height",
        String(CHARACTER_DIMENSIONS.height)
      );
      expect(img).toHaveAttribute("alt", "");
    });

    const seatedImg = container.querySelector(
      `img[src="${CHARACTER_POSES.seated}"]`
    );
    expect(seatedImg).not.toHaveAttribute("loading", "lazy");

    ["fall1", "fall2", "fall3", "fall4", "landed", "idle"].forEach((key) => {
      const img = container.querySelector(
        `img[src="${CHARACTER_POSES[key]}"]`
      );
      expect(img).toHaveAttribute("loading", "lazy");
      expect(img).toHaveAttribute("decoding", "async");
    });
  });

  it("creates per-section ScrollTrigger timelines via gsap.matchMedia on desktop with pinned hero, corner dock, and experience path scrub, and cleans up on unmount", () => {
    fixturesEl = mountSectionFixtures();
    const mmSpy = vi.spyOn(gsap, "matchMedia");
    let renderCount = 0;

    function TrackedStage({ visibleSections }) {
      renderCount += 1;
      return (
        <DescentStage
          visibleSections={visibleSections}
          data={{ experience: [{ id: "1" }, { id: "2" }] }}
        />
      );
    }

    const { unmount, rerender } = render(
      <TrackedStage visibleSections={ALL_SECTIONS} />
    );

    expect(mmSpy).toHaveBeenCalledTimes(1);
    const triggers = ScrollTrigger.getAll();
    expect(triggers.length).toBeGreaterThanOrEqual(ALL_SECTIONS.length);

    const heroTrigger = triggers.find((st) => st.trigger?.id === "hero");
    expect(heroTrigger).toBeDefined();
    expect(heroTrigger.pin).toBeTruthy();

    // Experience SVG path should have strokeDasharray initialized
    const expPath = document.querySelector('[data-experience-path="true"]');
    expect(expPath.style.strokeDasharray).toBe("300");

    // Simulate active scene callbacks & progress updates — zero React re-renders
    const initialRenders = renderCount;
    const skillsTrigger = triggers.find((st) => st.trigger?.id === "skills");
    expect(skillsTrigger).toBeDefined();

    act(() => {
      heroTrigger.vars.onUpdate?.({ progress: 0.85 });
      skillsTrigger.vars.onEnter?.();
    });

    expect(renderCount).toBe(initialRenders);

    const stageChar = screen.getByTestId("descent-character-stage");
    expect(stageChar.style.willChange).toBe("transform, opacity");

    act(() => {
      skillsTrigger.vars.onLeave?.();
    });
    expect(stageChar.style.willChange).toBe("auto");

    // Re-rendering with changed visibleSections reverts old triggers and rebuilds cleanly
    rerender(
      <TrackedStage
        visibleSections={ALL_SECTIONS.filter((id) => id !== "education")}
      />
    );
    const updatedTriggers = ScrollTrigger.getAll();
    expect(
      updatedTriggers.find((st) => st.trigger?.id === "education")
    ).toBeUndefined();

    // Unmount reverts gsap.matchMedia and leaves zero leaked ScrollTriggers
    unmount();
    expect(ScrollTrigger.getAll()).toHaveLength(0);
  });

  it("disables pinning (pin: false) and uses compact mobile sizing on mobile viewports (<768px)", () => {
    mockMatchMedia({ width: 390, reducedMotion: false });
    fixturesEl = mountSectionFixtures();

    render(
      <DescentStage visibleSections={ALL_SECTIONS} data={{ experience: [] }} />
    );

    const triggers = ScrollTrigger.getAll();
    expect(triggers.length).toBeGreaterThanOrEqual(ALL_SECTIONS.length);
    triggers.forEach((st) => {
      expect(st.pin).toBeFalsy();
    });

    const stageChar = screen.getByTestId("descent-character-stage");
    expect(stageChar.className).toContain("w-28");
    const root = screen.getByTestId("descent-stage");
    expect(root.className).toContain("overflow-x-clip");
  });

  it("skips scroll animations and shows static seated + landed poses under prefers-reduced-motion: reduce", () => {
    mockMatchMedia({ width: 1280, reducedMotion: true });
    fixturesEl = mountSectionFixtures();

    const { container } = render(
      <DescentStage visibleSections={ALL_SECTIONS} data={{ experience: [] }} />
    );

    // No active ScrollTrigger timelines created under reduced motion
    expect(ScrollTrigger.getAll()).toHaveLength(0);

    const seatedWrapper = container.querySelector('[data-hero-seated="true"]');
    expect(seatedWrapper).toHaveAttribute("data-seated-visible", "true");
    expect(seatedWrapper.style.opacity).toBe("1");

    const staticLanded = screen.getByTestId("descent-static-landed");
    expect(staticLanded.style.opacity).toBe("1");

    const expPath = document.querySelector('[data-experience-path="true"]');
    expect(expPath.style.strokeDashoffset).toBe("0");
    document.querySelectorAll("[data-experience-stop]").forEach((stop) => {
      expect(stop.style.opacity).toBe("1");
    });
  });

  it("positions [data-phone-anchor='true'] at (72%, 54%) inside aspect-[3/4] seated box and notifies subscribers on desk departure", () => {
    fixturesEl = mountSectionFixtures();
    const events = [];
    const unsubscribe = subscribeHeroSeatedVisibility((state) => {
      events.push(state);
    });

    const { container } = render(
      <DescentStage visibleSections={ALL_SECTIONS} data={{ experience: [] }} />
    );

    const seatedBox = container.querySelector('[data-hero-seated="true"]');
    expect(seatedBox).toBeInTheDocument();
    expect(seatedBox.closest(".aspect-\\[3\\/4\\]")).toBeInTheDocument();

    const phoneAnchor = container.querySelector('[data-phone-anchor="true"]');
    expect(phoneAnchor).toBeInTheDocument();
    expect(phoneAnchor.style.left).toBe(`${CHARACTER_PHONE_ANCHOR.xPct}%`);
    expect(phoneAnchor.style.top).toBe(`${CHARACTER_PHONE_ANCHOR.yPct}%`);
    expect(phoneAnchor).toHaveAttribute("data-seated-visible", "true");

    const heroTrigger = ScrollTrigger.getAll().find(
      (st) => st.trigger?.id === "hero"
    );
    expect(heroTrigger).toBeDefined();

    // Simulate scrolling away from the desk
    act(() => {
      heroTrigger.vars.onUpdate?.({ progress: 0.9 });
    });

    expect(getHeroSeatedVisibility().visible).toBe(false);
    expect(phoneAnchor).toHaveAttribute("data-seated-visible", "false");
    expect(Number(phoneAnchor.style.opacity)).toBeLessThan(0.2);
    expect(events.some((e) => e.visible === false)).toBe(true);

    // Simulate scrolling back to top of hero
    act(() => {
      heroTrigger.vars.onUpdate?.({ progress: 0 });
    });

    expect(getHeroSeatedVisibility().visible).toBe(true);
    expect(phoneAnchor).toHaveAttribute("data-seated-visible", "true");
    expect(phoneAnchor.style.opacity).toBe("1");

    unsubscribe();
  });

  it("allows Hero (SC-02) to mount a reusable HeroCharacterSlot with PhoneOnCable inside [data-phone-anchor='true'] without duplicate seated images", () => {
    fixturesEl = mountSectionFixtures();

    const { container } = render(
      <>
        <DescentStage
          visibleSections={ALL_SECTIONS}
          data={{ experience: [] }}
        />
        <HeroCharacterSlot>
          <div data-testid="mounted-phone-child">Phone</div>
        </HeroCharacterSlot>
      </>
    );

    expect(container.querySelectorAll('[data-phone-anchor="true"]')).toHaveLength(
      1
    );
    const anchor = container.querySelector('[data-phone-anchor="true"]');
    expect(anchor).toContainElement(screen.getByTestId("mounted-phone-child"));
    expect(
      container.querySelectorAll('[data-hero-chair="true"]')
    ).toHaveLength(1);
  });
});
