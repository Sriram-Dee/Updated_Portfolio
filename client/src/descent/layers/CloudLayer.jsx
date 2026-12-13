/**
 * Cloud & Deployment stack layer (`#education`, `#honors`): atmospheric cloud
 * strata, container/pod outlines, and altitude deployment markers.
 */
export function CloudLayer({ sectionId = "cloud" }) {
  const gradId = `cloud-band-${sectionId}`;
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
          <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="var(--color-secondary)" stopOpacity="0.4" />
            <stop offset="100%" stopColor="var(--color-main)" stopOpacity="0" />
          </linearGradient>
        </defs>
        <rect width="1200" height="320" fill={`url(#${gradId})`} />

        {/* Atmospheric cloud silhouette */}
        <path
          d="M 160 250 C 160 210 205 186 245 198 C 268 162 328 162 350 198 C 390 192 426 218 426 250 Z"
          fill="var(--color-secondary)"
          fillOpacity="0.45"
          stroke="var(--color-border)"
          strokeWidth="1.4"
        />

        {/* Altitude marker line */}
        <line
          x1="48"
          y1="520"
          x2="1152"
          y2="520"
          stroke="var(--color-accent)"
          strokeWidth="1"
          strokeDasharray="3 9"
          strokeOpacity="0.55"
        />
      </svg>

      {/* Desktop-only container / pod cluster outlines */}
      <svg
        aria-hidden="true"
        className="hidden md:block absolute inset-0 h-full w-full opacity-30"
        viewBox="0 0 1200 800"
        preserveAspectRatio="xMidYMid slice"
        fill="none"
      >
        <rect
          x="860"
          y="150"
          width="210"
          height="110"
          rx="16"
          stroke="var(--color-accent)"
          strokeWidth="1.4"
          strokeDasharray="6 6"
        />
        <rect
          x="882"
          y="174"
          width="74"
          height="62"
          rx="10"
          fill="var(--color-secondary)"
          stroke="var(--color-border)"
          strokeWidth="1.2"
        />
        <rect
          x="972"
          y="174"
          width="74"
          height="62"
          rx="10"
          fill="var(--color-secondary)"
          stroke="var(--color-border)"
          strokeWidth="1.2"
        />
      </svg>
    </>
  );
}

export default CloudLayer;
