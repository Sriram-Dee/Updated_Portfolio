/**
 * Browser stack layer (`#hero`): browser window chrome frame, address bar,
 * and subtle viewport grid behind the seated character.
 */
export function BrowserLayer({ sectionId = "hero" }) {
  const gridId = `browser-grid-${sectionId}`;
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
          <pattern
            id={gridId}
            width="48"
            height="48"
            patternUnits="userSpaceOnUse"
          >
            <path
              d="M 48 0 L 0 0 0 48"
              stroke="var(--color-border)"
              strokeWidth="0.8"
              strokeOpacity="0.45"
            />
          </pattern>
        </defs>
        <rect width="1200" height="800" fill={`url(#${gridId})`} />

        {/* Browser chrome frame */}
        <rect
          x="36"
          y="28"
          width="1128"
          height="744"
          rx="18"
          fill="var(--color-secondary)"
          fillOpacity="0.22"
          stroke="var(--color-border)"
          strokeWidth="1.5"
        />
        {/* Top toolbar divider */}
        <line
          x1="36"
          y1="82"
          x2="1164"
          y2="82"
          stroke="var(--color-border)"
          strokeWidth="1.2"
        />
        {/* Window controls */}
        <circle cx="68" cy="55" r="6" fill="var(--color-accent)" fillOpacity="0.7" />
        <circle cx="90" cy="55" r="6" fill="var(--color-border)" />
        <circle cx="112" cy="55" r="6" fill="var(--color-border)" />
        {/* Address bar pill */}
        <rect
          x="148"
          y="42"
          width="420"
          height="26"
          rx="13"
          fill="var(--color-main)"
          fillOpacity="0.65"
          stroke="var(--color-border)"
          strokeWidth="1"
        />
        <line
          x1="170"
          y1="55"
          x2="310"
          y2="55"
          stroke="var(--color-accent)"
          strokeWidth="2"
          strokeLinecap="round"
          strokeOpacity="0.55"
        />
      </svg>

      {/* Secondary desktop-only inspector guidelines */}
      <svg
        aria-hidden="true"
        className="hidden md:block absolute inset-0 h-full w-full opacity-30"
        viewBox="0 0 1200 800"
        preserveAspectRatio="none"
        fill="none"
      >
        <line
          x1="760"
          y1="82"
          x2="760"
          y2="772"
          stroke="var(--color-accent)"
          strokeWidth="1"
          strokeDasharray="6 8"
        />
        <rect
          x="800"
          y="120"
          width="320"
          height="580"
          rx="14"
          stroke="var(--color-accent)"
          strokeOpacity="0.35"
          strokeWidth="1"
          strokeDasharray="4 6"
        />
      </svg>
    </>
  );
}

export default BrowserLayer;
