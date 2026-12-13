/**
 * Frontend stack layer (`#about`): component DOM tree brackets, wireframe layout
 * planes, and UI state connectors.
 */
export function FrontendLayer() {
  return (
    <>
      <svg
        aria-hidden="true"
        className="h-full w-full opacity-30"
        viewBox="0 0 1200 800"
        preserveAspectRatio="xMidYMid slice"
        fill="none"
      >
        {/* Wireframe layout plane */}
        <rect
          x="64"
          y="88"
          width="1072"
          height="624"
          rx="20"
          stroke="var(--color-border)"
          strokeWidth="1.2"
          strokeDasharray="8 8"
        />
        {/* Component angle brackets */}
        <path
          d="M 130 220 L 90 260 L 130 300"
          stroke="var(--color-accent)"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeOpacity="0.65"
        />
        <path
          d="M 1070 500 L 1110 540 L 1070 580"
          stroke="var(--color-accent)"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeOpacity="0.65"
        />
        <line
          x1="158"
          y1="210"
          x2="142"
          y2="310"
          stroke="var(--color-accent-secondary, var(--color-accent))"
          strokeWidth="2"
          strokeLinecap="round"
          strokeOpacity="0.5"
        />
      </svg>

      {/* Desktop-only DOM tree branch hierarchy */}
      <svg
        aria-hidden="true"
        className="hidden md:block absolute inset-0 h-full w-full opacity-30"
        viewBox="0 0 1200 800"
        preserveAspectRatio="xMidYMid slice"
        fill="none"
      >
        <path
          d="M 900 130 V 260 H 1020 M 900 200 H 810 V 320"
          stroke="var(--color-accent)"
          strokeWidth="1.5"
          strokeLinecap="round"
        />
        <rect
          x="852"
          y="102"
          width="96"
          height="28"
          rx="8"
          fill="var(--color-secondary)"
          stroke="var(--color-border)"
          strokeWidth="1.2"
        />
        <rect
          x="972"
          y="246"
          width="96"
          height="28"
          rx="8"
          fill="var(--color-secondary)"
          stroke="var(--color-accent)"
          strokeWidth="1.2"
        />
        <rect
          x="762"
          y="320"
          width="96"
          height="28"
          rx="8"
          fill="var(--color-secondary)"
          stroke="var(--color-border)"
          strokeWidth="1.2"
        />
      </svg>
    </>
  );
}

export default FrontendLayer;
