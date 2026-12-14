import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import IntroCurtain from "../components/portfolio/IntroCurtain";
import {
  RUNNER_BEST_SCORE_KEY,
  CharacterRunner,
  PhoneOnCable,
  PHONE_PHYSICS_DEFAULTS,
  applyImpulse,
  clampToCableReach,
  computeCablePath,
  createRunnerState,
  createSpringState,
  duckRunner,
  jumpRunner,
  startRunner,
  stepRunnerEngine,
  stepSpringPhysics,
} from "../interactions";

function mockMatchMedia(reducedMotion = false) {
  window.matchMedia = vi.fn().mockImplementation((query) => ({
    matches:
      query === "(prefers-reduced-motion: reduce)" ? reducedMotion : false,
    media: query,
    onchange: null,
    addListener: vi.fn(),
    removeListener: vi.fn(),
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    dispatchEvent: vi.fn(),
  }));
}

function createCanvasContextMock() {
  return {
    clearRect: vi.fn(),
    fillRect: vi.fn(),
    strokeRect: vi.fn(),
    rect: vi.fn(),
    drawImage: vi.fn(),
    beginPath: vi.fn(),
    closePath: vi.fn(),
    moveTo: vi.fn(),
    lineTo: vi.fn(),
    quadraticCurveTo: vi.fn(),
    arc: vi.fn(),
    fill: vi.fn(),
    stroke: vi.fn(),
    save: vi.fn(),
    restore: vi.fn(),
    translate: vi.fn(),
    rotate: vi.fn(),
    setTransform: vi.fn(),
    fillText: vi.fn(),
    roundRect: vi.fn(),
    fillStyle: "",
    strokeStyle: "",
    lineWidth: 1,
    font: "",
    textAlign: "left",
    globalAlpha: 1,
  };
}

describe("runnerEngine", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it("initializes in idle state and loads persisted best score from localStorage", () => {
    localStorage.setItem(RUNNER_BEST_SCORE_KEY, "42");
    const state = createRunnerState({ width: 920, height: 240 });
    expect(state.status).toBe("idle");
    expect(state.score).toBe(0);
    expect(state.bestScore).toBe(42);
  });

  it("advances runner distance score and persists bestScore on steps", () => {
    const state = createRunnerState({ width: 920, height: 240 });
    startRunner(state);
    expect(state.status).toBe("playing");

    state.obstacles = [];
    for (let i = 0; i < 12; i += 1) {
      stepRunnerEngine(state, 0.032);
    }

    expect(state.status).toBe("playing");
    expect(state.score).toBeGreaterThan(0);
    expect(Number(localStorage.getItem(RUNNER_BEST_SCORE_KEY))).toBe(state.score);
  });

  it("handles localStorage errors gracefully without throwing", () => {
    const spy = vi
      .spyOn(Storage.prototype, "getItem")
      .mockImplementation(() => {
        throw new Error("Storage blocked");
      });
    const setSpy = vi
      .spyOn(Storage.prototype, "setItem")
      .mockImplementation(() => {
        throw new Error("Quota exceeded");
      });

    const state = createRunnerState();
    expect(state.bestScore).toBe(0);
    startRunner(state);
    expect(() => stepRunnerEngine(state, 0.03)).not.toThrow();

    spy.mockRestore();
    setSpy.mockRestore();
  });

  it("ends run on obstacle collision and ignores collisions while ducking under high drones", () => {
    const state = createRunnerState();
    startRunner(state);
    state.obstacles = [
      {
        kind: "stack",
        label: "404",
        x: state.player.x - 10,
        yBottom: state.groundY,
        width: 30,
        height: 44,
        passed: false,
      },
    ];

    stepRunnerEngine(state, 0.016);
    expect(state.status).toBe("gameover");

    const duckState = createRunnerState();
    startRunner(duckState);
    duckRunner(duckState, true);
    duckState.obstacles = [
      {
        kind: "drone",
        label: "BUG",
        x: duckState.player.x - 10,
        yBottom: duckState.groundY - 54,
        width: 48,
        height: 28,
        passed: false,
        wingPhase: 0,
      },
    ];
    stepRunnerEngine(duckState, 0.016);
    expect(duckState.status).toBe("playing");
  });

  it("jumps only when grounded, fast-falls on duck, and clamps dt spikes", () => {
    const state = createRunnerState();
    expect(jumpRunner(state)).toBe(false);

    startRunner(state);
    expect(jumpRunner(state)).toBe(true);
    expect(jumpRunner(state)).toBe(false);
    expect(state.player.vy).toBeLessThan(0);

    const startY = state.player.y;
    stepRunnerEngine(state, 5); // clamped to 0.032s
    expect(Math.abs(state.player.y - startY)).toBeLessThan(40);
  });
});

describe("CharacterRunner component", () => {
  let observers;
  let rafQueue;
  let originalGetContext;

  beforeEach(() => {
    localStorage.clear();
    mockMatchMedia(false);
    observers = [];
    rafQueue = [];

    globalThis.IntersectionObserver = class MockIntersectionObserver {
      constructor(callback) {
        this.callback = callback;
        this.observed = [];
        observers.push(this);
      }
      observe(el) {
        this.observed.push(el);
      }
      unobserve() {}
      disconnect() {}
      trigger(isIntersecting) {
        this.callback([{ isIntersecting, target: this.observed[0] }], this);
      }
    };

    let nextId = 1;
    vi.spyOn(window, "requestAnimationFrame").mockImplementation((cb) => {
      const id = nextId++;
      rafQueue.push({ id, cb });
      return id;
    });
    vi.spyOn(window, "cancelAnimationFrame").mockImplementation((id) => {
      rafQueue = rafQueue.filter((item) => item.id !== id);
    });

    originalGetContext = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = vi.fn(() =>
      createCanvasContextMock()
    );
  });

  afterEach(() => {
    HTMLCanvasElement.prototype.getContext = originalGetContext;
    vi.restoreAllMocks();
  });

  it("renders Start Run, Duck controls >= 44px, score display, and runner canvas", () => {
    render(<CharacterRunner />);

    const slot = screen.getByTestId("character-runner-slot");
    expect(slot).toHaveAttribute("data-status", "idle");
    const startBtn = screen.getByRole("button", { name: /start run/i });
    const duckBtn = screen.getByRole("button", { name: /duck/i });
    expect(startBtn.className).toContain("min-h-[44px]");
    expect(duckBtn.className).toContain("min-h-[44px]");
    expect(screen.getByTestId("runner-score-display")).toHaveTextContent("00000");
  });

  it("starts run on Space / click, handles ArrowDown duck with preventDefault, and pauses off-screen", () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch");
    render(<CharacterRunner />);

    const slot = screen.getByTestId("character-runner-slot");
    const spaceEvent = new KeyboardEvent("keydown", {
      key: " ",
      code: "Space",
      bubbles: true,
      cancelable: true,
    });
    act(() => {
      slot.dispatchEvent(spaceEvent);
    });
    expect(spaceEvent.defaultPrevented).toBe(true);
    expect(slot).toHaveAttribute("data-status", "playing");
    expect(rafQueue.length).toBeGreaterThan(0);

    const downEvent = new KeyboardEvent("keydown", {
      key: "ArrowDown",
      code: "ArrowDown",
      bubbles: true,
      cancelable: true,
    });
    act(() => {
      slot.dispatchEvent(downEvent);
    });
    expect(downEvent.defaultPrevented).toBe(true);

    act(() => {
      observers.forEach((obs) => obs.trigger(false));
    });
    expect(rafQueue.length).toBe(0);
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it("respects prefers-reduced-motion: reduce (manual start, remains playable)", () => {
    mockMatchMedia(true);
    render(<CharacterRunner />);

    expect(rafQueue.length).toBe(0);
    fireEvent.click(screen.getByRole("button", { name: /start run/i }));
    expect(screen.getByTestId("character-runner-slot")).toHaveAttribute(
      "data-status",
      "playing"
    );
    expect(rafQueue.length).toBeGreaterThan(0);
  });

  it("places Jump left and Duck right and reveals Play Again after a 1.6s gameover cooldown", () => {
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "performance", "Date"] });
    render(<CharacterRunner />);

    const jumpBtn = screen.getByTestId("runner-jump-btn");
    const duckBtn = screen.getByTestId("runner-duck-btn");
    expect(jumpBtn.parentElement?.className).toContain("justify-between");
    expect(jumpBtn.compareDocumentPosition(duckBtn) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();

    fireEvent.click(jumpBtn);
    const slot = screen.getByTestId("character-runner-slot");
    expect(slot).toHaveAttribute("data-status", "playing");

    // Advance real physics ticks via queued rAF until the runner collides with an obstacle
    let nowMs = 16;
    for (let frame = 0; frame < 450 && slot.getAttribute("data-status") === "playing"; frame += 1) {
      const nextFrame = rafQueue.shift();
      if (!nextFrame) break;
      act(() => {
        nextFrame.cb(nowMs);
      });
      nowMs += 20;
    }

    expect(slot).toHaveAttribute("data-status", "gameover");
    expect(screen.queryByTestId("runner-play-again-btn")).not.toBeInTheDocument();

    act(() => {
      vi.advanceTimersByTime(1650);
    });
    expect(screen.getByTestId("runner-play-again-btn")).toBeInTheDocument();

    vi.useRealTimers();
  });

  it("renders IntroCurtain kinetic lockup and dismisses on Skip click", () => {
    render(<IntroCurtain ownerName="Sriram R" />);
    const curtain = screen.getByTestId("gsap-intro-curtain");
    expect(curtain).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /skip/i }));
    expect(screen.queryByTestId("gsap-intro-curtain")).not.toBeInTheDocument();
  });
});

describe("springPhysics", () => {
  it("converges back to resting equilibrium and marks settled", () => {
    const state = createSpringState();
    expect(state.settled).toBe(true);
    expect(state.x).toBe(0);
    expect(state.y).toBe(PHONE_PHYSICS_DEFAULTS.restLength);

    applyImpulse(state, 180, -60);
    expect(state.settled).toBe(false);

    for (let i = 0; i < 400; i += 1) {
      stepSpringPhysics(state, 0.016);
    }

    expect(state.settled).toBe(true);
    expect(Math.abs(state.x)).toBeLessThan(0.01);
    expect(
      Math.abs(state.y - PHONE_PHYSICS_DEFAULTS.restLength)
    ).toBeLessThan(0.01);
  });

  it("clamps displacement within max cable reach and builds quadratic Bezier cable path", () => {
    const clamped = clampToCableReach(400, 300, 140);
    expect(Math.hypot(clamped.x, clamped.y)).toBeCloseTo(140, 2);

    const path = computeCablePath(120, 24, 132, 80);
    expect(path).toMatch(/^M\s+[\d.-]+\s+[\d.-]+\s+Q\s+[\d.-]+\s+[\d.-]+\s+[\d.-]+\s+[\d.-]+$/);
  });
});

describe("PhoneOnCable component", () => {
  let observers;
  let rafQueue;
  let hiddenValue;

  beforeEach(() => {
    mockMatchMedia(false);
    observers = [];
    rafQueue = [];
    hiddenValue = false;

    Object.defineProperty(document, "hidden", {
      configurable: true,
      get: () => hiddenValue,
    });

    globalThis.IntersectionObserver = class MockIntersectionObserver {
      constructor(callback) {
        this.callback = callback;
        this.observed = [];
        observers.push(this);
      }
      observe(el) {
        this.observed.push(el);
      }
      unobserve() {}
      disconnect() {}
      trigger(isIntersecting) {
        this.callback([{ isIntersecting, target: this.observed[0] }], this);
      }
    };

    let nextId = 1;
    vi.spyOn(window, "requestAnimationFrame").mockImplementation((cb) => {
      const id = nextId++;
      rafQueue.push({ id, cb });
      return id;
    });
    vi.spyOn(window, "cancelAnimationFrame").mockImplementation((id) => {
      rafQueue = rafQueue.filter((item) => item.id !== id);
    });
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("renders inline SVG phone with owner initials or </> fallback and scoped touch-action", () => {
    const { rerender } = render(<PhoneOnCable profileName="Sriram Devaraj" />);
    const hitTarget = screen.getByRole("button", {
      name: /interactive hanging phone/i,
    });
    expect(hitTarget).toBeInTheDocument();
    expect(hitTarget).toHaveTextContent("SD");
    expect(hitTarget.style.touchAction).toBe("none");
    expect(parseFloat(hitTarget.style.minWidth)).toBeGreaterThanOrEqual(44);
    expect(parseFloat(hitTarget.style.minHeight)).toBeGreaterThanOrEqual(44);

    const wrapper = hitTarget.closest("[data-testid='phone-on-cable-wrapper']");
    expect(wrapper.style.touchAction).not.toBe("none");

    rerender(<PhoneOnCable />);
    expect(
      screen.getByRole("button", { name: /interactive hanging phone/i })
    ).toHaveTextContent("</>");
  });

  it("drags via pointer without React re-renders per frame and stops rAF when settled", () => {
    let renderCount = 0;
    function Harness() {
      renderCount += 1;
      return <PhoneOnCable profileName="Sriram" />;
    }

    render(<Harness />);
    const initialRenders = renderCount;

    const hitTarget = screen.getByRole("button", {
      name: /interactive hanging phone/i,
    });
    const cablePath = document.querySelector("[data-testid='phone-cable-path']");
    expect(cablePath).not.toBeNull();
    const initialPath = cablePath.getAttribute("d");

    fireEvent.pointerDown(hitTarget, {
      pointerId: 1,
      pointerType: "mouse",
      clientX: 120,
      clientY: 100,
    });
    fireEvent.pointerMove(window, {
      pointerId: 1,
      pointerType: "mouse",
      clientX: 185,
      clientY: 135,
    });

    // Run rAF ticks during drag/spring
    act(() => {
      for (let i = 0; i < 3 && rafQueue.length > 0; i += 1) {
        const next = rafQueue.shift();
        next.cb(100 + i * 16);
      }
    });

    expect(hitTarget.style.transform).not.toBe("");
    expect(cablePath.getAttribute("d")).not.toBe(initialPath);
    // Zero per-frame React state updates!
    expect(renderCount).toBe(initialRenders);

    fireEvent.pointerUp(window, {
      pointerId: 1,
      pointerType: "mouse",
      clientX: 185,
      clientY: 135,
    });

    // Step spring physics until settled
    act(() => {
      for (let i = 0; i < 400 && rafQueue.length > 0; i += 1) {
        const next = rafQueue.shift();
        next.cb(200 + i * 16);
      }
    });

    expect(rafQueue.length).toBe(0);
    expect(renderCount).toBe(initialRenders);
  });

  it("does not call preventDefault for touch events starting outside the phone hit target", () => {
    render(<PhoneOnCable profileName="Sriram" />);
    const wrapper = screen.getByTestId("phone-on-cable-wrapper");

    const outsideTouch = new Event("touchstart", {
      bubbles: true,
      cancelable: true,
    });
    wrapper.dispatchEvent(outsideTouch);
    expect(outsideTouch.defaultPrevented).toBe(false);
  });

  it("drags on touch interaction starting on the phone hit target and snaps back on release", () => {
    render(<PhoneOnCable profileName="Sriram" />);
    const hitTarget = screen.getByRole("button", {
      name: /interactive hanging phone/i,
    });

    fireEvent.pointerDown(hitTarget, {
      pointerId: 2,
      pointerType: "touch",
      clientX: 120,
      clientY: 100,
    });
    fireEvent.pointerMove(window, {
      pointerId: 2,
      pointerType: "touch",
      clientX: 70,
      clientY: 140,
    });

    act(() => {
      if (rafQueue.length > 0) {
        const next = rafQueue.shift();
        next.cb(50);
      }
    });

    expect(hitTarget.style.transform).toContain("translate3d(");

    fireEvent.pointerUp(window, {
      pointerId: 2,
      pointerType: "touch",
      clientX: 70,
      clientY: 140,
    });
    expect(rafQueue.length).toBeGreaterThan(0);
  });

  it("nudges the phone via keyboard Arrow keys and Enter/Space", () => {
    render(<PhoneOnCable profileName="Sriram" />);
    const hitTarget = screen.getByRole("button", {
      name: /interactive hanging phone/i,
    });
    hitTarget.focus();

    fireEvent.keyDown(hitTarget, { key: "ArrowRight" });
    expect(rafQueue.length).toBeGreaterThan(0);

    act(() => {
      for (let i = 0; i < 4 && rafQueue.length > 0; i += 1) {
        const next = rafQueue.shift();
        next.cb(100 + i * 16);
      }
    });
    expect(hitTarget.style.transform).toContain("translate3d(");

    fireEvent.keyDown(hitTarget, { key: "Enter" });
    expect(rafQueue.length).toBeGreaterThan(0);
  });

  it("stops rAF when document.hidden becomes true or IntersectionObserver reports off-screen", () => {
    render(<PhoneOnCable profileName="Sriram" />);
    const hitTarget = screen.getByRole("button", {
      name: /interactive hanging phone/i,
    });

    fireEvent.keyDown(hitTarget, { key: "ArrowLeft" });
    expect(rafQueue.length).toBeGreaterThan(0);

    act(() => {
      hiddenValue = true;
      document.dispatchEvent(new Event("visibilitychange"));
    });
    expect(rafQueue.length).toBe(0);

    hiddenValue = false;
    fireEvent.keyDown(hitTarget, { key: "ArrowRight" });
    expect(rafQueue.length).toBeGreaterThan(0);

    act(() => {
      observers.forEach((obs) => obs.trigger(false));
    });
    expect(rafQueue.length).toBe(0);
  });

  it("renders static resting pose and runs zero rAF loops under prefers-reduced-motion: reduce", () => {
    mockMatchMedia(true);
    render(<PhoneOnCable profileName="Sriram" />);

    const hitTarget = screen.getByRole("button", {
      name: /interactive hanging phone/i,
    });
    expect(rafQueue.length).toBe(0);

    fireEvent.keyDown(hitTarget, { key: "ArrowRight" });
    fireEvent.pointerDown(hitTarget, {
      pointerId: 1,
      pointerType: "mouse",
      clientX: 120,
      clientY: 100,
    });
    fireEvent.pointerMove(window, {
      pointerId: 1,
      pointerType: "mouse",
      clientX: 180,
      clientY: 120,
    });
    fireEvent.pointerUp(window, {
      pointerId: 1,
      pointerType: "mouse",
      clientX: 180,
      clientY: 120,
    });

    expect(rafQueue.length).toBe(0);
  });
});
