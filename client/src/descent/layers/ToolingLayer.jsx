/**
 * Tooling & Frameworks stack layer (`#skills`): modular package nodes,
 * pipeline SVG connectors, and structured grid strata.
 */
export function ToolingLayer({ sectionId = "skills" }) {
  const dotId = `tooling-dots-${sectionId}`;
  return (
    <>
      <svg
        aria-hidden="true"
        className="h-full w-full opacity-30"
        viewBox="0 0 1200 800"
        preserveAspectRatio="xMidYMid slice"
        fill="none"
      >
        <defs>
          <pattern
            id={dotId}
            width="36"
            height="36"
            patternUnits="userSpaceOnUse"
          >
            <circle
              cx="2"
              cy="2"
              r="1.4"
              fill="var(--color-border)"
              fillOpacity="0.65"
            />
          </pattern>
        </defs>
        <rect width="1200" height="800" fill={`url(#${dotId})`} />

        {/* Horizontal build pipeline rail */}
        <path
          d="M 80 180 H 460 C 520 180 540 240 600 240 H 1120"
          stroke="var(--color-accent)"
          strokeWidth="1.5"
          strokeDasharray="6 6"
          strokeOpacity="0.65"
        />
        <circle cx="240" cy="180" r="8" fill="var(--color-secondary)" stroke="var(--color-accent)" strokeWidth="2" />
        <circle cx="600" cy="240" r="8" fill="var(--color-secondary)" stroke="var(--color-accent)" strokeWidth="2" />
      </svg>

      {/* Desktop-only modular package hexagons & gears */}
      <svg
        aria-hidden="true"
        className="hidden md:block absolute inset-0 h-full w-full opacity-30"
        viewBox="0 0 1200 800"
        preserveAspectRatio="xMidYMid slice"
        fill="none"
      >
        <polygon
          points="980,140 1030,168 1030,224 980,252 930,224 930,168"
          fill="var(--color-secondary)"
          fillOpacity="0.4"
          stroke="var(--color-border)"
          strokeWidth="1.5"
        />
        <circle
          cx="180"
          cy="620"
          r="54"
          stroke="var(--color-border)"
          strokeWidth="1.5"
          strokeDasharray="10 8"
        />
        <circle
          cx="180"
          cy="620"
          r="24"
          stroke="var(--color-accent)"
          strokeWidth="1.5"
          strokeOpacity="0.7"
        />
      </svg>
    </>
  );
}

export default ToolingLayer;
