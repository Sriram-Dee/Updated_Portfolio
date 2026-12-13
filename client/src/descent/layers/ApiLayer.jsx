/**
 * API stack layer (`#work`): request/response gateway arcs, route endpoint
 * nodes, and JSON packet flow lines.
 */
export function ApiLayer() {
  return (
    <>
      <svg
        aria-hidden="true"
        className="h-full w-full opacity-30"
        viewBox="0 0 1200 800"
        preserveAspectRatio="xMidYMid slice"
        fill="none"
      >
        {/* Request/Response gateway arcs */}
        <path
          d="M 100 220 C 340 90, 860 90, 1100 220"
          stroke="var(--color-accent)"
          strokeWidth="1.8"
          strokeOpacity="0.65"
        />
        <path
          d="M 1100 580 C 860 710, 340 710, 100 580"
          stroke="var(--color-border)"
          strokeWidth="1.5"
          strokeDasharray="8 6"
        />
        <circle cx="100" cy="220" r="6" fill="var(--color-accent)" />
        <circle cx="1100" cy="220" r="6" fill="var(--color-accent)" />
      </svg>

      {/* Desktop-only endpoint badges & packet flow lines */}
      <svg
        aria-hidden="true"
        className="hidden md:block absolute inset-0 h-full w-full opacity-30"
        viewBox="0 0 1200 800"
        preserveAspectRatio="xMidYMid slice"
        fill="none"
      >
        <rect
          x="84"
          y="340"
          width="112"
          height="32"
          rx="10"
          fill="var(--color-secondary)"
          stroke="var(--color-accent)"
          strokeWidth="1.2"
        />
        <rect
          x="1004"
          y="340"
          width="112"
          height="32"
          rx="10"
          fill="var(--color-secondary)"
          stroke="var(--color-border)"
          strokeWidth="1.2"
        />
        <line
          x1="196"
          y1="356"
          x2="1004"
          y2="356"
          stroke="var(--color-border)"
          strokeWidth="1.2"
          strokeDasharray="4 8"
        />
        <rect x="470" y="348" width="22" height="16" rx="4" fill="var(--color-accent)" fillOpacity="0.55" />
        <rect x="710" y="348" width="22" height="16" rx="4" fill="var(--color-accent-secondary, var(--color-accent))" fillOpacity="0.45" />
      </svg>
    </>
  );
}

export default ApiLayer;
