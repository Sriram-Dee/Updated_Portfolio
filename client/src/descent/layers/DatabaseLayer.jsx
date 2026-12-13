/**
 * Database stack layer (`#experience`): database cylinder strata and table
 * schema outlines behind the GSAP experience data path.
 */
export function DatabaseLayer() {
  return (
    <>
      <svg
        aria-hidden="true"
        className="h-full w-full opacity-30"
        viewBox="0 0 1200 800"
        preserveAspectRatio="xMidYMid slice"
        fill="none"
      >
        {/* Horizontal table strata */}
        <line x1="60" y1="160" x2="1140" y2="160" stroke="var(--color-border)" strokeWidth="1" />
        <line x1="60" y1="400" x2="1140" y2="400" stroke="var(--color-border)" strokeWidth="1" strokeDasharray="6 6" />
        <line x1="60" y1="640" x2="1140" y2="640" stroke="var(--color-border)" strokeWidth="1" />

        {/* Central subtle storage cylinder */}
        <ellipse
          cx="180"
          cy="240"
          rx="72"
          ry="22"
          fill="var(--color-secondary)"
          fillOpacity="0.35"
          stroke="var(--color-accent)"
          strokeWidth="1.4"
        />
        <path
          d="M 108 240 V 340 C 108 352 252 352 252 340 V 240"
          stroke="var(--color-accent)"
          strokeWidth="1.4"
        />
      </svg>

      {/* Desktop-only secondary schema relation nodes */}
      <svg
        aria-hidden="true"
        className="hidden md:block absolute inset-0 h-full w-full opacity-25"
        viewBox="0 0 1200 800"
        preserveAspectRatio="xMidYMid slice"
        fill="none"
      >
        <rect
          x="930"
          y="210"
          width="170"
          height="130"
          rx="12"
          fill="var(--color-secondary)"
          fillOpacity="0.3"
          stroke="var(--color-border)"
          strokeWidth="1.2"
        />
        <line x1="930" y1="248" x2="1100" y2="248" stroke="var(--color-border)" strokeWidth="1" />
        <line x1="950" y1="274" x2="1050" y2="274" stroke="var(--color-accent)" strokeWidth="2" strokeOpacity="0.55" />
        <line x1="950" y1="302" x2="1075" y2="302" stroke="var(--color-border)" strokeWidth="2" />
      </svg>
    </>
  );
}

export default DatabaseLayer;
