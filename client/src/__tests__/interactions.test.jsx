import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  BEST_SCORE_STORAGE_KEY,
  FlappyRocket,
  PhoneOnCable,
  PHONE_PHYSICS_DEFAULTS,
  applyImpulse,
  applyRocketThrust,
  clampToCableReach,
  computeCablePath,
  createFlappyState,
  createSpringState,
  startFlappyRun,
  stepFlappyEngine,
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

describe("flappyEngine", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it("initializes in idle state and loads persisted best score from localStorage", () => {
    localStorage.setItem(BEST_SCORE_STORAGE_KEY, "7");
    const state = createFlappyState({ width: 360, height: 240 });
    expect(state.status).toBe("idle");
    expect(state.score).toBe(0);
    expect(state.bestScore).toBe(7);
  });

  it("increments score by 1 when rocket passes gap midpoint and persists best score", () => {
    const state = createFlappyState({ width: 360, height: 240 });
    startFlappyRun(state);
    expect(state.status).toBe("playing");

    // Place an obstacle just ahead of rocket center, safe vertically
    state.rocket.vy = 0;
    state.obstacles = [
      {
        x: state.rocket.x - 10,
        width: 44,
        gapY: state.rocket.y,
        gapHeight: 110,
        passed: false,
      },
    ];

    // Advance enough for obstacle midpoint to pass rocket.x (115 px/s * 0.128s = 14.72px > 12px)
    stepFlappyEngine(state, 0.032);
    stepFlappyEngine(state, 0.032);
    stepFlappyEngine(state, 0.032);
    stepFlappyEngine(state, 0.032);

    expect(state.status).toBe("playing");
    expect(state.score).toBe(1);
    expect(state.bestScore).toBe(1);
    expect(localStorage.getItem(BEST_SCORE_STORAGE_KEY)).toBe("1");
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

    const state = createFlappyState({ width: 360, height: 240 });
    expect(state.bestScore).toBe(0);
    startFlappyRun(state);
    state.obstacles = [
      {
        x: state.rocket.x - 24,
        width: 44,
        gapY: state.rocket.y,
        gapHeight: 120,
        passed: false,
      },
    ];
    expect(() => stepFlappyEngine(state, 0.02)).not.toThrow();

    spy.mockRestore();
    setSpy.mockRestore();
  });

  it("ends run on obstacle collision and floor/ceiling collision", () => {
    const state = createFlappyState({ width: 360, height: 240 });
    startFlappyRun(state);
    state.obstacles = [
      {
        x: state.rocket.x - 10,
        width: 44,
        gapY: 220, // rocket at ~120 hits top pipe
        gapHeight: 60,
        passed: false,
      },
    ];

    stepFlappyEngine(state, 0.016);
    expect(state.status).toBe("gameover");

    const floorState = createFlappyState({ width: 360, height: 240 });
    startFlappyRun(floorState);
    floorState.rocket.y = 240;
    stepFlappyEngine(floorState, 0.016);
    expect(floorState.status).toBe("gameover");
  });

  it("applies upward thrust only when playing and clamps dt spikes", () => {
    const state = createFlappyState({ width: 360, height: 240 });
    expect(applyRocketThrust(state)).toBe(false);

    startFlappyRun(state);
    const startY = state.rocket.y;
    expect(applyRocketThrust(state)).toBe(true);
    expect(state.rocket.vy).toBeLessThan(0);

    // Passing a huge dt (e.g. 5 seconds) should be clamped so rocket doesn't teleport off screen
    stepFlappyEngine(state, 5);
    expect(Math.abs(state.rocket.y - startY)).toBeLessThan(40);
  });
});

describe("FlappyRocket component", () => {
  let observers;
  let rafQueue;
  let originalGetContext;
  let hiddenValue;

  beforeEach(() => {
    localStorage.clear();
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

    originalGetContext = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = vi.fn(() =>
      createCanvasContextMock()
    );
  });

  afterEach(() => {
    HTMLCanvasElement.prototype.getContext = originalGetContext;
    vi.restoreAllMocks();
  });

  it("renders Start button, accessible description, and aria-live status region", () => {
    render(<FlappyRocket />);

    const startBtn = screen.getByRole("button", { name: /start/i });
    expect(startBtn).toBeInTheDocument();

    const canvas = screen.getByLabelText(/flappy rocket game/i);
    expect(canvas).toHaveAttribute("aria-describedby");
    const descId = canvas.getAttribute("aria-describedby");
    expect(document.getElementById(descId)).toHaveTextContent(/space/i);

    const liveRegion = screen.getByRole("status");
    expect(liveRegion).toHaveAttribute("aria-live", "polite");
    expect(liveRegion).toHaveTextContent(/ready/i);
  });

  it("starts run, handles Space and ArrowUp thrust with preventDefault, and restarts after gameover", () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch");
    render(<FlappyRocket />);

    fireEvent.click(screen.getByRole("button", { name: /start/i }));
    expect(screen.getByRole("status")).toHaveTextContent(/playing/i);

    const canvas = screen.getByLabelText(/flappy rocket game/i);

    const spaceEvent = new KeyboardEvent("keydown", {
      key: " ",
      code: "Space",
      bubbles: true,
      cancelable: true,
    });
    act(() => {
      canvas.dispatchEvent(spaceEvent);
    });
    expect(spaceEvent.defaultPrevented).toBe(true);

    const upEvent = new KeyboardEvent("keydown", {
      key: "ArrowUp",
      code: "ArrowUp",
      bubbles: true,
      cancelable: true,
    });
    act(() => {
      canvas.dispatchEvent(upEvent);
    });
    expect(upEvent.defaultPrevented).toBe(true);

    // Step animation frames until gravity drops rocket to floor (gameover)
    act(() => {
      for (let i = 0; i < 60 && rafQueue.length > 0; i += 1) {
        const next = rafQueue.shift();
        next.cb(1000 + i * 30);
      }
    });

    expect(screen.getByRole("button", { name: /restart/i })).toBeInTheDocument();
    expect(screen.getByRole("status")).toHaveTextContent(/game over/i);
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it("auto-pauses when document.hidden becomes true and offers Resume", () => {
    render(<FlappyRocket />);
    fireEvent.click(screen.getByRole("button", { name: /start/i }));
    expect(rafQueue.length).toBeGreaterThan(0);

    act(() => {
      hiddenValue = true;
      document.dispatchEvent(new Event("visibilitychange"));
    });

    expect(rafQueue.length).toBe(0);
    expect(screen.getByRole("status")).toHaveTextContent(/paused/i);
    const resumeBtn = screen.getByRole("button", { name: /resume/i });
    expect(resumeBtn).toBeInTheDocument();

    act(() => {
      hiddenValue = false;
      fireEvent.click(resumeBtn);
    });
    expect(screen.getByRole("status")).toHaveTextContent(/playing/i);
    expect(rafQueue.length).toBeGreaterThan(0);
  });

  it("auto-pauses when IntersectionObserver reports off-screen", () => {
    render(<FlappyRocket />);
    fireEvent.click(screen.getByRole("button", { name: /start/i }));
    expect(rafQueue.length).toBeGreaterThan(0);

    act(() => {
      observers.forEach((obs) => obs.trigger(false));
    });

    expect(rafQueue.length).toBe(0);
    expect(screen.getByRole("status")).toHaveTextContent(/paused/i);
    expect(screen.getByRole("button", { name: /resume/i })).toBeInTheDocument();
  });

  it("respects prefers-reduced-motion: reduce (manual start, remains playable)", () => {
    mockMatchMedia(true);
    render(<FlappyRocket />);

    // Does not auto-start
    expect(rafQueue.length).toBe(0);
    expect(screen.getByRole("button", { name: /start/i })).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /start/i }));
    expect(screen.getByRole("status")).toHaveTextContent(/playing/i);
    expect(rafQueue.length).toBeGreaterThan(0);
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
