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

/**
 * Renders the decorative CSS + inline SVG developer stack background layer
 * behind a portfolio section (`aria-hidden="true"`, `pointer-events-none`).
 */
export function StackLayer({ sectionId = "", layer = "", className = "" }) {
  const resolvedLayer =
    (layer && LAYER_COMPONENTS[layer] ? layer : SECTION_LAYER_MAP[sectionId]) ||
    "browser";
  const LayerComponent = LAYER_COMPONENTS[resolvedLayer];

  return (
    <div
      aria-hidden="true"
      data-layer={resolvedLayer}
      data-section-layer={sectionId || resolvedLayer}
      className={`pointer-events-none absolute inset-0 z-0 overflow-hidden select-none ${className}`.trim()}
    >
      <LayerComponent sectionId={sectionId || resolvedLayer} />
    </div>
  );
}

export default StackLayer;
