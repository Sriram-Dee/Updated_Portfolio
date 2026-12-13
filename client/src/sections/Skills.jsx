import {
  getSkillIcon,
  resolveCategoryIconComponent,
} from "./shared/skillIcons";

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
    const aIdx = CANONICAL_CATEGORY_ORDER.indexOf(a.category.toLowerCase().trim());
    const bIdx = CANONICAL_CATEGORY_ORDER.indexOf(b.category.toLowerCase().trim());

    if (aIdx !== -1 && bIdx !== -1) return aIdx - bIdx;
    if (aIdx !== -1) return -1;
    if (bIdx !== -1) return 1;
    return 0;
  });
}

/**
 * Skills section (`#skills`) rendered inside PortfolioShell's `<section id="skills">`.
 * Displays grouped skill chips per category without progress bars or wildcard icon imports.
 */
export default function Skills({
  skills,
  data,
  headingId = "skills-heading",
}) {
  const resolvedSkills = skills ?? data?.skills;
  const groups = getOrderedSkillCategories(resolvedSkills);

  return (
    <div className="container py-16 md:py-24">
      <div className="mb-10">
        <p
          className="mb-3 inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs font-semibold uppercase tracking-wider"
          style={{
            backgroundColor:
              "color-mix(in srgb, var(--color-accent) 10%, var(--color-surface))",
            borderColor:
              "color-mix(in srgb, var(--color-accent) 30%, var(--color-border))",
            color: "var(--color-text-secondary)",
          }}
        >
          <span
            className="h-1.5 w-1.5 rounded-full"
            style={{ backgroundColor: "var(--color-accent)" }}
            aria-hidden="true"
          />
          Tooling &amp; Frameworks
        </p>
        <h2 id={headingId} className="text-h2 text-primary">
          Skills &amp; Tech Stack
        </h2>
      </div>

      {groups.length === 0 ? (
        <div
          className="rounded-2xl border p-6 text-body"
          style={{
            backgroundColor: "var(--color-surface)",
            borderColor: "var(--color-border)",
          }}
        >
          No skills configured yet.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {groups.map(({ category, items }) => {
            const CategoryIcon = resolveCategoryIconComponent(category);
            return (
              <div
                key={category}
                className="flex flex-col rounded-2xl border p-6 transition-colors"
                style={{
                  backgroundColor: "var(--color-surface)",
                  borderColor: "var(--color-border)",
                  boxShadow: "var(--shadow-sm)",
                }}
              >
                <div className="mb-5 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <span
                      className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border"
                      style={{
                        backgroundColor: "var(--color-surface-elevated)",
                        borderColor: "var(--color-border)",
                        color: "var(--color-accent)",
                      }}
                    >
                      <CategoryIcon className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <h3 className="text-h3 text-primary">{category}</h3>
                  </div>
                  <span
                    className="rounded-full px-2.5 py-0.5 text-xs font-semibold"
                    style={{
                      backgroundColor: "var(--color-surface-elevated)",
                      color: "var(--color-text-muted)",
                    }}
                  >
                    {items.length}
                  </span>
                </div>

                <ul
                  className="flex flex-wrap gap-2"
                  aria-label={`${category} skills`}
                >
                  {items.map(({ name }) => (
                    <li
                      key={name}
                      className="inline-flex items-center gap-2 rounded-xl border px-3 py-2 text-sm font-medium"
                      style={{
                        backgroundColor: "var(--color-surface-elevated)",
                        borderColor: "var(--color-border)",
                        color: "var(--color-text-primary)",
                      }}
                    >
                      <span style={{ color: "var(--color-accent)" }}>
                        {getSkillIcon(name, "h-4 w-4 shrink-0")}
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
