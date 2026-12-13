import ApiLayer from "./layers/ApiLayer";
import BrowserLayer from "./layers/BrowserLayer";
import CloudLayer from "./layers/CloudLayer";
import DatabaseLayer from "./layers/DatabaseLayer";
import FrontendLayer from "./layers/FrontendLayer";
import LaunchpadLayer from "./layers/LaunchpadLayer";
import ToolingLayer from "./layers/ToolingLayer";

export const STACK_LAYERS = Object.freeze([
  "browser",
  "frontend",
  "tooling",
  "api",
  "database",
  "cloud",
  "launchpad",
]);

const SECTION_LAYER_MAP = Object.freeze({
  hero: "browser",
  about: "frontend",
  skills: "tooling",
  work: "api",
  experience: "database",
  education: "cloud",
  honors: "cloud",
  contact: "launchpad",
  footer: "launchpad",
});

const LAYER_COMPONENTS = Object.freeze({
  browser: BrowserLayer,
  frontend: FrontendLayer,
  tooling: ToolingLayer,
  api: ApiLayer,
  database: DatabaseLayer,
  cloud: CloudLayer,
  launchpad: LaunchpadLayer,
});

const LAYER_SPEED = Object.freeze({
  browser: -0.05,
  frontend: 0.04,
  tooling: -0.04,
  api: 0.04,
  database: -0.04,
  cloud: 0.03,
  launchpad: -0.03,
});

/**
 * Renders the decorative CSS + inline SVG developer stack background layer
 * behind a portfolio section (`aria-hidden="true"`, `pointer-events-none`)
 * driven cleanly via CSS `--sy` parallax with zero forced layout reads.
 */
export function StackLayer({ sectionId = "", layer = "", className = "" }) {
  const resolvedLayer =
    (layer && LAYER_COMPONENTS[layer] ? layer : SECTION_LAYER_MAP[sectionId]) ||
    "browser";
  const LayerComponent = LAYER_COMPONENTS[resolvedLayer];
  const speed = LAYER_SPEED[resolvedLayer] ?? 0.04;

  return (
    <div
      aria-hidden="true"
      data-layer={resolvedLayer}
      data-section-layer={sectionId || resolvedLayer}
      className={`pointer-events-none absolute inset-0 z-0 overflow-hidden select-none ${className}`.trim()}
    >
      <div
        className="h-full w-full will-change-transform"
        style={{
          transform: `translate3d(0, calc(var(--sy, 0px) * ${speed}), 0)`,
        }}
      >
        <LayerComponent sectionId={sectionId || resolvedLayer} />
      </div>
    </div>
  );
}

export default StackLayer;
