import { useState } from "react";
import {
  getSkillIcon,
  resolveCategoryIconComponent,
} from "./shared/skillIcons";
import { playTick } from "@/interactions/soundEngine";

const CANONICAL_CATEGORY_ORDER = [
  "frontend",
  "backend",
  "devops",
  "ai engineering",
  "tools",
];

function extractEnabledSkills(entries) {
  if (!Array.isArray(entries)) return [];

  const result = [];
  const seen = new Set();

  for (const item of entries) {
    if (typeof item === "string") {
      const name = item.trim();
      if (name && !seen.has(name.toLowerCase())) {
        seen.add(name.toLowerCase());
        result.push({ name });
      }
      continue;
    }

    if (item && typeof item === "object" && item.enabled !== false) {
      const name = typeof item.name === "string" ? item.name.trim() : "";
      if (name && !seen.has(name.toLowerCase())) {
        seen.add(name.toLowerCase());
        result.push({ name });
      }
    }
  }

  return result;
}

function getOrderedSkillCategories(skillsMap) {
  if (!skillsMap || typeof skillsMap !== "object" || Array.isArray(skillsMap)) {
    return [];
  }

  const entries = Object.entries(skillsMap)
    .map(([category, items]) => ({
      category,
      items: extractEnabledSkills(items),
    }))
    .filter((group) => group.items.length > 0);

  return entries.sort((a, b) => {
    const aIdx = CANONICAL_CATEGORY_ORDER.indexOf(
      a.category.toLowerCase().trim(),
    );
    const bIdx = CANONICAL_CATEGORY_ORDER.indexOf(
      b.category.toLowerCase().trim(),
    );

    if (aIdx !== -1 && bIdx !== -1) return aIdx - bIdx;
    if (aIdx !== -1) return -1;
    if (bIdx !== -1) return 1;
    return 0;
  });
}

/**
 * Skills section (`#skills`) rendered inside PortfolioShell's `<section id="skills">`.
 * Architectural stack matrix with numbered category cards, accent hairlines, and grouped chips.
 */
export default function Skills({
  skills,
  data,
  headingId = "skills-heading",
}) {
  const resolvedSkills = skills ?? data?.skills;
  const groups = getOrderedSkillCategories(resolvedSkills);
  const [selectedDomain, setSelectedDomain] = useState("ALL");

  const visibleGroups =
    selectedDomain === "ALL"
      ? groups
      : groups.filter((group) => group.category === selectedDomain);

  return (
    <div className="container py-20 md:py-28 lg:pr-44 xl:pr-52">
      <div
        className="mb-8 flex flex-wrap items-end justify-between gap-4 border-b pb-8"
        style={{ borderColor: "var(--color-border)" }}
      >
        <div>
          <p className="editorial-index mb-3">02 / Tooling &amp; Frameworks</p>
          <h2 id={headingId} className="editorial-h2 text-primary">
            Skills &amp; Tech Stack
          </h2>
        </div>
        {groups.length > 0 && (
          <p
            className="font-mono text-xs font-semibold uppercase tracking-wider"
            style={{ color: "var(--color-text-secondary)" }}
          >
            {groups.length} active domains
          </p>
        )}
      </div>

      {groups.length > 1 && (
        <div
          role="group"
          aria-label="Filter skills by domain"
          className="mb-8 flex flex-wrap gap-2"
        >
          {["ALL", ...groups.map((g) => g.category)].map((domain) => {
            const active = selectedDomain === domain;
            return (
              <button
                key={domain}
                type="button"
                aria-pressed={active}
                onMouseEnter={() => playTick(1080)}
                onClick={() => {
                  playTick(880);
                  setSelectedDomain(domain);
                }}
                className="inline-flex min-h-[44px] items-center rounded-full border px-4 py-2 font-mono text-xs font-semibold tracking-wider uppercase transition-all"
                style={{
                  backgroundColor: active
                    ? "var(--color-accent)"
                    : "var(--color-secondary)",
                  borderColor: active
                    ? "var(--color-accent)"
                    : "var(--color-border)",
                  color: active
                    ? "var(--color-on-accent)"
                    : "var(--color-text-primary)",
                }}
              >
                {domain === "ALL" ? "All Domains" : domain}
              </button>
            );
          })}
        </div>
      )}

      {groups.length === 0 ? (
        <div className="studio-card rounded-2xl p-6 text-body">
          No skills configured yet.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-x-8 gap-y-10 md:grid-cols-2 lg:grid-cols-3">
          {visibleGroups.map(({ category, items }, groupIndex) => {
            const CategoryIcon = resolveCategoryIconComponent(category);
            return (
              <div
                key={category}
                className="bento-glow relative flex flex-col border-t-2 pt-5"
                style={{ borderColor: "var(--color-accent)" }}
              >

                <div className="mb-5 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <span
                      className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border"
                      style={{
                        backgroundColor: "var(--color-surface-elevated)",
                        borderColor: "var(--color-border)",
                        color: "var(--color-accent)",
                      }}
                    >
                      <CategoryIcon className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <div>
                      <span className="editorial-index block text-[10px]">
                        {String(groupIndex + 1).padStart(2, "0")}
                      </span>
                      <h3 className="text-h3 text-primary">{category}</h3>
                    </div>
                  </div>
                  <span
                    className="rounded-full border px-2.5 py-0.5 text-xs font-semibold tabular-nums"
                    style={{
                      backgroundColor: "var(--color-surface-elevated)",
                      borderColor: "var(--color-border)",
                      color: "var(--color-text-secondary)",
                    }}
                  >
                    {items.length}
                  </span>
                </div>

                <ul
                  className="flex flex-wrap gap-2"
                  aria-label={`${category} skills`}
                >
                  {items.map(({ name }, itemIdx) => (
                    <li
                      key={name}
                      onMouseEnter={() => playTick(880 + (itemIdx % 6) * 60)}
                      className="inline-flex items-center gap-2 rounded-xl border px-3 py-2 text-sm font-medium transition-transform duration-200 hover:-translate-y-0.5"
                      style={{
                        backgroundColor: "var(--color-surface-elevated)",
                        borderColor: "var(--color-border)",
                        color: "var(--color-text-primary)",
                      }}
                    >
                      <span
                        className="inline-flex shrink-0 items-center"
                        style={{ color: "var(--color-accent)" }}
                        aria-hidden="true"
                      >
                        {getSkillIcon(name)}
                      </span>
                      <span>{name}</span>
                    </li>
                  ))}
                </ul>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
