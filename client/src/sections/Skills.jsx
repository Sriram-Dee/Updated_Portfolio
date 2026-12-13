import { useMemo, useState } from "react";
import { Cpu } from "lucide-react";
import { getSkillIcon } from "./shared/skillIcons";
import { playTick } from "@/interactions/soundEngine";

const CANONICAL_CATEGORY_ORDER = [
  "Frontend",
  "Backend",
  "DevOps",
  "AI Engineering",
  "Tools",
];

function getEnabledSkills(entries) {
  if (!Array.isArray(entries)) return [];
  const seen = new Set();
  const result = [];

  for (const entry of entries) {
    if (typeof entry === "string") {
      const name = entry.trim();
      if (name && !seen.has(name.toLowerCase())) {
        seen.add(name.toLowerCase());
        result.push({ name, enabled: true });
      }
      continue;
    }

    if (entry && typeof entry === "object" && entry.enabled !== false) {
      const name = typeof entry.name === "string" ? entry.name.trim() : "";
      if (name && !seen.has(name.toLowerCase())) {
        seen.add(name.toLowerCase());
        result.push({ name, enabled: true });
      }
    }
  }

  return result;
}

export default function Skills({ skills = {}, headingId = "skills-heading" }) {
  const [activeCategory, setActiveCategory] = useState("All");

  const safeCategories = useMemo(() => {
    if (!skills || typeof skills !== "object") return [];
    const keys = Object.keys(skills);
    const orderedKeys = [
      ...CANONICAL_CATEGORY_ORDER.filter((key) => keys.includes(key)),
      ...keys.filter((key) => !CANONICAL_CATEGORY_ORDER.includes(key)),
    ];
    return orderedKeys
      .map((category) => ({
        category,
        items: getEnabledSkills(skills[category]),
      }))
      .filter((group) => group.items.length > 0);
  }, [skills]);

  const filteredCategories = useMemo(() => {
    if (activeCategory === "All") return safeCategories;
    return safeCategories.filter((g) => g.category === activeCategory);
  }, [safeCategories, activeCategory]);

  if (safeCategories.length === 0) return null;

  return (
    <div className="container relative mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-20 md:pl-28 lg:pl-36">
      {/* Parallax Watermark */}
      <div
        aria-hidden="true"
        data-parallax-depth="0.4"
        className="pointer-events-none select-none absolute -top-2 right-4 sm:right-10 font-display text-[5rem] sm:text-[9rem] leading-none opacity-[0.06]"
        style={{ color: "var(--color-text-primary)" }}
      >
        02
      </div>

      <div
        aria-hidden="true"
        data-landing-ledge="skills"
        className="section-ledge-line mb-10 h-[2px] w-full rounded-full"
      />

      <div data-stagger-group="skills" className="space-y-8">
        <div data-stagger-item className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div className="space-y-2 max-w-2xl">
            <span
              className="inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs font-semibold uppercase tracking-[0.18em]"
              style={{
                backgroundColor: "var(--color-secondary)",
                borderColor: "var(--color-border)",
                color: "var(--color-accent)",
              }}
            >
              <Cpu size={13} aria-hidden="true" />
              Skills · Stratum 02
            </span>
            <h2
              id={headingId}
              className="font-display text-3xl sm:text-5xl tracking-tight"
              style={{ color: "var(--color-text-primary)" }}
            >
              Technologies &amp; frameworks
            </h2>
          </div>

          <div className="flex flex-wrap gap-2" role="group" aria-label="Filter skills by domain">
            {["All", ...safeCategories.map((c) => c.category)].map((tab) => {
              const selected = activeCategory === tab;
              return (
                <button
                  key={tab}
                  type="button"
                  onClick={() => {
                    playTick(980);
                    setActiveCategory(tab);
                  }}
                  aria-pressed={selected}
                  className="inline-flex min-h-[44px] items-center rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-all"
                  style={
                    selected
                      ? {
                          backgroundColor: "var(--color-accent)",
                          borderColor: "var(--color-accent)",
                          color: "var(--color-on-accent)",
                        }
                      : {
                          backgroundColor: "var(--color-secondary)",
                          borderColor: "var(--color-border)",
                          color: "var(--color-text-secondary)",
                        }
                  }
                >
                  {tab}
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          {filteredCategories.map(({ category, items }, idx) => (
            <div
              key={category}
              role="region"
              aria-labelledby={`skills-cat-${category.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`}
              data-stagger-item={activeCategory === "All" ? "" : undefined}
              className="bento-glow rounded-3xl border p-5 sm:p-6 transition-transform hover:-translate-y-1"
              style={{
                backgroundColor: "var(--color-secondary)",
                borderColor: "var(--color-border)",
              }}
            >
              <div className="mb-4 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <span
                    aria-hidden="true"
                    className="font-mono text-xs rounded-md px-2 py-0.5"
                    style={{
                      backgroundColor: "color-mix(in srgb, var(--color-accent) 16%, transparent)",
                      color: "var(--color-accent)",
                    }}
                  >
                    0{idx + 1}
                  </span>
                  <h3
                    id={`skills-cat-${category.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`}
                    className="font-display text-lg sm:text-xl"
                    style={{ color: "var(--color-text-primary)" }}
                  >
                    {category}
                  </h3>
                </div>
                <span
                  className="text-xs font-mono"
                  style={{ color: "var(--color-text-muted)" }}
                >
                  {items.length} tools
                </span>
              </div>

              <ul className="flex flex-wrap gap-2.5">
                {items.map((skill) => (
                  <li key={skill.name}>
                    <span
                      onMouseEnter={() => playTick(1220)}
                      className="inline-flex min-h-[44px] items-center gap-2 rounded-2xl border px-3.5 py-2 text-sm font-medium transition-all hover:-translate-y-0.5"
                      style={{
                        backgroundColor: "var(--color-main)",
                        borderColor: "var(--color-border)",
                        color: "var(--color-text-primary)",
                      }}
                    >
                      <span
                        className="inline-flex shrink-0"
                        style={{ color: "var(--color-accent)" }}
                        aria-hidden="true"
                      >
                        {getSkillIcon(skill.name)}
                      </span>
                      <span>{skill.name}</span>
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
