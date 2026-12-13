/**
 * Launchpad stack layer (`#contact`, `#footer`): grounded landing pad geometry,
 * gantry rails, and rocket pad markings.
 */
export function LaunchpadLayer({ sectionId = "launchpad" }) {
  const padGradId = `pad-glow-${sectionId}`;
  return (
    <>
      <svg
        aria-hidden="true"
        className="h-full w-full opacity-35"
        viewBox="0 0 1200 800"
        preserveAspectRatio="xMidYMid slice"
        fill="none"
      >
        <defs>
          <linearGradient id={padGradId} x1="0" y1="1" x2="0" y2="0">
            <stop offset="0%" stopColor="var(--color-accent)" stopOpacity="0.18" />
            <stop offset="100%" stopColor="var(--color-main)" stopOpacity="0" />
          </linearGradient>
        </defs>
        <rect y="560" width="1200" height="240" fill={`url(#${padGradId})`} />

        {/* Grounded launchpad platform */}
        <path
          d="M 180 730 L 250 680 H 950 L 1020 730 Z"
          fill="var(--color-secondary)"
          fillOpacity="0.55"
          stroke="var(--color-accent)"
          strokeWidth="1.6"
        />
        <line
          x1="80"
          y1="732"
          x2="1120"
          y2="732"
          stroke="var(--color-border)"
          strokeWidth="2"
        />
        {/* Pad chevron markings */}
        <line x1="420" y1="705" x2="480" y2="705" stroke="var(--color-accent)" strokeWidth="3" strokeLinecap="round" />
        <line x1="570" y1="705" x2="630" y2="705" stroke="var(--color-accent)" strokeWidth="3" strokeLinecap="round" />
        <line x1="720" y1="705" x2="780" y2="705" stroke="var(--color-accent)" strokeWidth="3" strokeLinecap="round" />
      </svg>

      {/* Desktop-only gantry tower rails */}
      <svg
        aria-hidden="true"
        className="hidden md:block absolute inset-0 h-full w-full opacity-30"
        viewBox="0 0 1200 800"
        preserveAspectRatio="xMidYMid slice"
        fill="none"
      >
        <path
          d="M 220 680 V 180 M 268 680 V 180 M 220 260 L 268 320 M 220 380 L 268 440 M 220 500 L 268 560"
          stroke="var(--color-border)"
          strokeWidth="1.4"
        />
        <path
          d="M 932 680 V 240 M 980 680 V 240 M 932 320 L 980 380 M 932 440 L 980 500 M 932 560 L 980 620"
          stroke="var(--color-border)"
          strokeWidth="1.4"
        />
      </svg>
    </>
  );
}

export default LaunchpadLayer;
