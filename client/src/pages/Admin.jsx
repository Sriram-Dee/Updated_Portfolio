import { useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import toast from "react-hot-toast";
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  Award,
  Briefcase,
  Code2,
  Eye,
  EyeOff,
  FolderKanban,
  GraduationCap,
  GripVertical,
  LogOut,
  Menu,
  Palette,
  Plus,
  Save,
  Settings,
  Trash2,
  Upload,
  User,
  X,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";

import { Badge, Button } from "@/components/ui";
import { PORTFOLIO_CACHE_KEY } from "@/app/PortfolioContext";
import { DEFAULT_THEME_V3, THEME_PRESETS } from "@/theme/presets";
import { evaluatePaletteContrast, normalizeHex } from "@/theme/contrast";
import { computeThemeTokens } from "@/theme/tokens";
import { useTheme } from "@/theme/ThemeProvider";
import { cn, generateId } from "@/utils/helpers";
import { normalizePortfolioData } from "@/utils/normalizePortfolioData";

const NAV_ITEMS = [
  { id: "theme", label: "Theme", icon: Palette },
  { id: "profile", label: "Profile", icon: User },
  { id: "skills", label: "Skills", icon: Code2 },
  { id: "experience", label: "Experience", icon: Briefcase },
  { id: "projects", label: "Projects", icon: FolderKanban },
  { id: "education", label: "Education", icon: GraduationCap },
  { id: "achievements", label: "Achievements", icon: Award },
  { id: "settings", label: "Site Settings", icon: Settings },
];

const DEFAULT_SECTIONS = {
  hero: true,
  about: true,
  skills: true,
  work: true,
  experience: true,
  education: true,
  honors: true,
  contact: true,
};

const SECTION_SETTING_OPTIONS = [
  { id: "hero", label: "Hero" },
  { id: "about", label: "About" },
  { id: "skills", label: "Skills" },
  { id: "work", label: "Work / Projects" },
  { id: "experience", label: "Experience" },
  { id: "education", label: "Education" },
  { id: "honors", label: "Honors & Awards" },
  { id: "contact", label: "Contact" },
];

const MAX_FEATURED_PROJECTS = 3;

const FIELD_INPUT_CLASS =
  "w-full rounded-xl border px-3.5 py-2.5 text-sm transition focus:outline-none focus:ring-2";

const FIELD_STYLE = {
  backgroundColor: "var(--color-main)",
  borderColor: "var(--color-border)",
  color: "var(--color-text-primary)",
};

function FieldInput({ label, id: providedId, className, ...props }) {
  const autoId = useId();
  const fieldId = providedId || autoId;
  return (
    <div className="space-y-1.5">
      {label && (
        <label
          htmlFor={fieldId}
          className="block text-sm font-medium"
          style={{ color: "var(--color-text-secondary)" }}
        >
          {label}
        </label>
      )}
      <input
        id={fieldId}
        className={cn(FIELD_INPUT_CLASS, className)}
        style={FIELD_STYLE}
        {...props}
      />
    </div>
  );
}

function FieldTextarea({
  label,
  id: providedId,
  maxLength,
  value = "",
  className,
  ...props
}) {
  const autoId = useId();
  const fieldId = providedId || autoId;
  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between gap-2">
        {label && (
          <label
            htmlFor={fieldId}
            className="block text-sm font-medium"
            style={{ color: "var(--color-text-secondary)" }}
          >
            {label}
          </label>
        )}
        {typeof maxLength === "number" && (
          <span
            className="text-xs tabular-nums"
            style={{ color: "var(--color-text-muted)" }}
          >
            {String(value).length}/{maxLength}
          </span>
        )}
      </div>
      <textarea
        id={fieldId}
        value={value}
        maxLength={maxLength}
        className={cn(FIELD_INPUT_CLASS, "min-h-[84px] resize-y", className)}
        style={FIELD_STYLE}
        {...props}
      />
    </div>
  );
}

function SectionCard({ title, children, actions }) {
  return (
    <section
      className="mb-6 rounded-2xl border p-5 sm:p-6 shadow-sm"
      style={{
        backgroundColor: "var(--color-secondary)",
        borderColor: "var(--color-border)",
      }}
    >
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <h3 className="text-lg font-semibold">{title}</h3>
        {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
      </div>
      {children}
    </section>
  );
}

function ToggleSwitch({ label, checked, onToggle, className }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={Boolean(checked)}
      aria-label={label}
      onClick={onToggle}
      className={cn(
        "relative inline-flex h-7 w-12 shrink-0 items-center rounded-full border p-0.5 transition-colors focus:outline-none focus-visible:ring-2",
        className,
      )}
      style={{
        backgroundColor: checked ? "var(--color-accent)" : "var(--color-main)",
        borderColor: checked ? "var(--color-accent)" : "var(--color-border)",
      }}
    >
      <span
        className={cn(
          "inline-block h-5 w-5 rounded-full transition-transform",
          checked ? "translate-x-5" : "translate-x-0",
        )}
        style={{
          backgroundColor: checked
            ? "var(--color-on-accent)"
            : "var(--color-text-muted)",
        }}
      />
    </button>
  );
}

function ImageUploader({
  value,
  onChange,
  onFileSelect,
  label,
  ariaLabel,
  onPreview,
}) {
  const inputId = useId();
  const [preview, setPreview] = useState(value);

  useEffect(() => {
    setPreview(value);
  }, [value]);

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const objectUrl = URL.createObjectURL(file);
    setPreview(objectUrl);
    if (onFileSelect) {
      onFileSelect(file, objectUrl);
    }
    onChange(objectUrl);
  };

  const resolvedAriaLabel =
    ariaLabel || (label ? `${label} upload` : "Image upload");

  return (
    <div className="space-y-2">
      {label && (
        <span
          className="block text-sm font-medium"
          style={{ color: "var(--color-text-secondary)" }}
        >
          {label}
        </span>
      )}
      <div className="flex items-center gap-4">
        <div
          className="relative h-20 w-20 overflow-hidden rounded-xl border"
          style={{
            backgroundColor: "var(--color-main)",
            borderColor: "var(--color-border)",
          }}
        >
          {preview ? (
            <img
              src={preview}
              alt={label || "Uploaded preview"}
              className={cn(
                "h-full w-full object-cover",
                onPreview && "cursor-pointer transition hover:opacity-80",
              )}
              onClick={() => onPreview && onPreview(preview)}
            />
          ) : (
            <div
              className="flex h-full w-full items-center justify-center"
              style={{ color: "var(--color-text-muted)" }}
            >
              <Upload size={22} />
            </div>
          )}
        </div>
        <div>
          <input
            id={inputId}
            type="file"
            accept="image/jpeg,image/png,image/webp,image/avif"
            aria-label={resolvedAriaLabel}
            onChange={handleFileChange}
            className="sr-only"
          />
          <label
            htmlFor={inputId}
            className="inline-flex min-h-[44px] cursor-pointer items-center rounded-xl border px-4 py-2 text-sm font-medium transition hover:opacity-90"
            style={{
              backgroundColor: "var(--color-main)",
              borderColor: "var(--color-border)",
              color: "var(--color-text-primary)",
            }}
          >
            {value ? "Change" : "Upload"}
          </label>
        </div>
      </div>
    </div>
  );
}

function TagArrayEditor({
  items = [],
  onChange,
  inputAriaLabel,
  addButtonLabel,
  placeholder,
  removePrefix = "Remove",
}) {
  const [draft, setDraft] = useState("");
  const inputId = useId();

  const addItem = () => {
    const trimmed = draft.trim();
    if (!trimmed) return;
    if (!items.includes(trimmed)) {
      onChange([...items, trimmed]);
    }
    setDraft("");
  };

  const removeItem = (idx) => {
    onChange(items.filter((_, i) => i !== idx));
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2">
        {items.map((item, idx) => (
          <span
            key={`${item}-${idx}`}
            className="inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium"
            style={{
              backgroundColor: "var(--color-main)",
              borderColor: "var(--color-border)",
              color: "var(--color-text-primary)",
            }}
          >
            <span>{item}</span>
            <button
              type="button"
              aria-label={`${removePrefix} ${item}`}
              onClick={() => removeItem(idx)}
              className="rounded-full p-0.5 hover:opacity-75"
              style={{ color: "var(--color-text-muted)" }}
            >
              <X size={12} />
            </button>
          </span>
        ))}
        {items.length === 0 && (
          <span className="text-xs" style={{ color: "var(--color-text-muted)" }}>
            None added yet
          </span>
        )}
      </div>

      <div className="flex gap-2">
        <input
          id={inputId}
          type="text"
          aria-label={inputAriaLabel}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              addItem();
            }
          }}
          placeholder={placeholder}
          className={cn(FIELD_INPUT_CLASS, "flex-1")}
          style={FIELD_STYLE}
        />
        <Button type="button" variant="outline" onClick={addItem}>
          {addButtonLabel}
        </Button>
      </div>
    </div>
  );
}

function EntryCard({
  children,
  onDelete,
  onToggle,
  enabled = true,
  className,
  ...rest
}) {
  return (
    <div
      className={cn(
        "relative rounded-xl border p-4 transition-all",
        !enabled && "opacity-65",
        className,
      )}
      style={{
        backgroundColor: "var(--color-surface-elevated, var(--color-main))",
        borderColor: "var(--color-border)",
      }}
      {...rest}
    >
      <div className="mb-3 flex justify-end gap-2">
        {onToggle && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onToggle();
            }}
            className="inline-flex min-h-[36px] min-w-[36px] items-center justify-center rounded-lg border p-1.5 transition"
            style={{
              backgroundColor: "var(--color-secondary)",
              borderColor: "var(--color-border)",
              color: enabled
                ? "var(--color-text-primary)"
                : "var(--color-text-muted)",
            }}
            aria-label={enabled ? "Hide entry" : "Show entry"}
            title={enabled ? "Hide" : "Show"}
          >
            {enabled ? <Eye size={16} /> : <EyeOff size={16} />}
          </button>
        )}
        <button
          type="button"
          onClick={onDelete}
          className="inline-flex min-h-[36px] min-w-[36px] items-center justify-center rounded-lg border p-1.5 text-red-500 transition hover:bg-red-500/10"
          style={{ borderColor: "var(--color-border)" }}
          aria-label="Delete entry"
          title="Delete"
        >
          <Trash2 size={16} />
        </button>
      </div>
      {children}
    </div>
  );
}

function normalizeThemeV3(rawThemeV3, legacyTheme) {
  if (
    rawThemeV3 &&
    typeof rawThemeV3 === "object" &&
    (rawThemeV3.light || rawThemeV3.dark || typeof rawThemeV3.preset === "string")
  ) {
    return {
      preset: rawThemeV3?.preset || DEFAULT_THEME_V3.preset,
      light: { ...DEFAULT_THEME_V3.light, ...(rawThemeV3?.light || {}) },
      dark: { ...DEFAULT_THEME_V3.dark, ...(rawThemeV3?.dark || {}) },
    };
  }

  if (legacyTheme && typeof legacyTheme === "object") {
    return {
      preset: "custom",
      light: { ...DEFAULT_THEME_V3.light },
      dark: {
        main: normalizeHex(legacyTheme.primary, DEFAULT_THEME_V3.dark.main),
        secondary: normalizeHex(
          legacyTheme.secondary,
          DEFAULT_THEME_V3.dark.secondary,
        ),
        accent: normalizeHex(legacyTheme.accent, DEFAULT_THEME_V3.dark.accent),
        accentSecondary: normalizeHex(
          legacyTheme["accent-secondary"],
          DEFAULT_THEME_V3.dark.accentSecondary,
        ),
        accentTertiary: normalizeHex(
          legacyTheme["accent-tertiary"],
          DEFAULT_THEME_V3.dark.accentTertiary,
        ),
      },
    };
  }

  return {
    preset: DEFAULT_THEME_V3.preset,
    light: { ...DEFAULT_THEME_V3.light },
    dark: { ...DEFAULT_THEME_V3.dark },
  };
}

function useOptionalTheme() {
  try {
    return useTheme();
  } catch {
    return null;
  }
}

function ThemeModePreviewCard({ mode, palette }) {
  const tokens = useMemo(
    () => computeThemeTokens(palette, mode),
    [palette, mode],
  );
  return (
    <div
      data-testid={`theme-preview-${mode}`}
      className="rounded-xl border p-4 space-y-3"
      style={{
        backgroundColor: tokens["--color-main"],
        borderColor: tokens["--color-border"],
        color: tokens["--color-text-primary"],
      }}
    >
      <div className="flex items-center justify-between">
        <span className="text-xs font-semibold uppercase tracking-wider">
          {mode === "light" ? "Light Mode Preview" : "Dark Mode Preview"}
        </span>
        <span
          className="rounded-full px-2.5 py-0.5 text-xs font-semibold"
          style={{
            backgroundColor: tokens["--color-accent"],
            color: tokens["--color-on-accent"],
          }}
        >
          10% Accent
        </span>
      </div>
      <div
        className="rounded-lg border p-3"
        style={{
          backgroundColor: tokens["--color-secondary"],
          borderColor: tokens["--color-border"],
        }}
      >
        <p className="font-semibold text-sm">30% Secondary Card</p>
        <p
          className="mt-1 text-xs"
          style={{ color: tokens["--color-text-secondary"] }}
        >
          Readable secondary body text computed from active surface luminance.
        </p>
        <span
          className="mt-2 inline-block text-xs font-semibold underline"
          style={{ color: tokens["--color-accent"] }}
        >
          Sample link text
        </span>
      </div>
    </div>
  );
}

const COLOR_ROLES = [
  { key: "main", label: "Main (60%)" },
  { key: "secondary", label: "Secondary (30%)" },
  { key: "accent", label: "Accent (10%)" },
  { key: "accentSecondary", label: "Accent Secondary (Optional)" },
  { key: "accentTertiary", label: "Accent Tertiary (Optional)" },
];

const ThemeTab = ({ data, legacyTheme, onChange }) => {
  const themeV3 = useMemo(
    () => normalizeThemeV3(data, legacyTheme),
    [data, legacyTheme],
  );

  const lightContrast = useMemo(
    () => evaluatePaletteContrast(themeV3.light, "light"),
    [themeV3.light],
  );
  const darkContrast = useMemo(
    () => evaluatePaletteContrast(themeV3.dark, "dark"),
    [themeV3.dark],
  );

  const allWarnings = useMemo(
    () => [
      ...lightContrast.warnings.map((w) => ({ ...w, modeLabel: "Light" })),
      ...darkContrast.warnings.map((w) => ({ ...w, modeLabel: "Dark" })),
    ],
    [lightContrast.warnings, darkContrast.warnings],
  );

  const applyPreset = (preset) => {
    onChange({
      preset: preset.id,
      light: { ...preset.light },
      dark: { ...preset.dark },
    });
  };

  const handleColorChange = (mode, key, value) => {
    onChange({
      ...themeV3,
      preset: "custom",
      [mode]: {
        ...themeV3[mode],
        [key]: value,
      },
    });
  };

  return (
    <div className="space-y-6">
      <SectionCard title="Theme Presets (60 / 30 / 10)">
        <div className="flex flex-wrap gap-2">
          {Object.values(THEME_PRESETS).map((preset) => {
            const isSelected = themeV3.preset === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => applyPreset(preset)}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border px-4 py-2 text-sm font-medium transition"
                style={{
                  backgroundColor: isSelected
                    ? "var(--color-accent)"
                    : "var(--color-main)",
                  borderColor: isSelected
                    ? "var(--color-accent)"
                    : "var(--color-border)",
                  color: isSelected
                    ? "var(--color-on-accent)"
                    : "var(--color-text-primary)",
                }}
              >
                <span
                  className="inline-block h-3.5 w-3.5 rounded-full border border-black/20"
                  style={{ backgroundColor: preset.dark.accent }}
                />
                <span>{preset.label}</span>
              </button>
            );
          })}
        </div>
      </SectionCard>

      {allWarnings.length > 0 && (
        <div
          role="alert"
          className="rounded-xl border border-amber-500/60 bg-amber-500/10 p-4 text-sm"
        >
          <div className="mb-1.5 flex items-center gap-2 font-semibold text-amber-400">
            <AlertTriangle size={18} />
            <span>WCAG AA Contrast Warning (minimum 4.5:1 required)</span>
          </div>
          <ul className="list-disc space-y-1 pl-5 text-xs">
            {allWarnings.map((w, idx) => (
              <li key={`${w.modeLabel}-${w.pair}-${idx}`}>
                <strong>{w.modeLabel}</strong> {w.pair}: {w.ratio}:1 (requires{" "}
                {w.required}:1)
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {["light", "dark"].map((mode) => {
          const modeLabel = mode === "light" ? "Light" : "Dark";
          const palette = themeV3[mode];
          return (
            <SectionCard key={mode} title={`${modeLabel} Mode Colors`}>
              <div className="space-y-4">
                {COLOR_ROLES.map(({ key, label }) => {
                  const rawValue = palette[key] || "";
                  const pickerValue = /^#[0-9A-Fa-f]{6}$/.test(rawValue)
                    ? rawValue
                    : "#000000";
                  const hexAriaLabel = `${modeLabel} ${label.replace(/\s*\(.*\)/, "")} Hex`;
                  return (
                    <div key={key} className="flex items-end gap-3">
                      <input
                        type="color"
                        aria-label={`${modeLabel} ${label} Picker`}
                        value={pickerValue}
                        onChange={(e) =>
                          handleColorChange(mode, key, e.target.value)
                        }
                        className="h-11 w-11 shrink-0 cursor-pointer rounded-lg border p-0.5 bg-transparent"
                        style={{ borderColor: "var(--color-border)" }}
                      />
                      <div className="flex-1">
                        <FieldInput
                          label={label}
                          aria-label={hexAriaLabel}
                          value={rawValue}
                          onChange={(e) =>
                            handleColorChange(mode, key, e.target.value)
                          }
                          placeholder="#000000"
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </SectionCard>
          );
        })}
      </div>

      <SectionCard title="Dual-Mode Live Preview">
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <ThemeModePreviewCard mode="light" palette={themeV3.light} />
          <ThemeModePreviewCard mode="dark" palette={themeV3.dark} />
        </div>
      </SectionCard>
    </div>
  );
};

const ProfileTab = ({
  profile,
  about,
  links,
  onProfileChange,
  onAboutChange,
  onLinksChange,
  onPreview,
  onFileSelect,
}) => {
  const safeProfile = profile || {};
  const safeAbout = about || {
    summary: safeProfile.summary || "",
    languages: [],
    professional_skills: [],
  };
  const safeLinks = links || { website_1: "", website_2: "" };

  const handleProfileField = (field, value) => {
    onProfileChange({ ...safeProfile, [field]: value });
  };

  const handleAboutField = (field, value) => {
    onAboutChange({ ...safeAbout, [field]: value });
  };

  const handleLinksField = (field, value) => {
    onLinksChange({ ...safeLinks, [field]: value });
  };

  return (
    <div className="space-y-6">
      <SectionCard title="Profile Image">
        <ImageUploader
          value={safeProfile.avatar || ""}
          onChange={(url) => handleProfileField("avatar", url)}
          onFileSelect={onFileSelect}
          onPreview={onPreview}
          label="Avatar"
          ariaLabel="Avatar upload"
        />
      </SectionCard>

      <SectionCard title="Personal Information">
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <FieldInput
            label="Full Name"
            value={safeProfile.name || ""}
            onChange={(e) => handleProfileField("name", e.target.value)}
          />
          <FieldInput
            label="Title"
            value={safeProfile.title || ""}
            onChange={(e) => handleProfileField("title", e.target.value)}
          />
          <div className="md:col-span-2">
            <FieldInput
              label="Tagline"
              maxLength={160}
              value={safeProfile.tagline || ""}
              onChange={(e) => handleProfileField("tagline", e.target.value)}
              placeholder="I build MERN apps and AI-assisted tools."
            />
          </div>
          <FieldInput
            label="Email"
            type="email"
            value={safeProfile.email || ""}
            onChange={(e) => handleProfileField("email", e.target.value)}
          />
          <FieldInput
            label="Phone (mobile tap-to-call only)"
            type="tel"
            value={safeProfile.phone || ""}
            onChange={(e) => handleProfileField("phone", e.target.value)}
            placeholder="+91 9876543210"
          />
          <FieldInput
            label="Location"
            value={safeProfile.location || ""}
            onChange={(e) => handleProfileField("location", e.target.value)}
          />
        </div>
      </SectionCard>

      <SectionCard title="About Section">
        <div className="space-y-5">
          <FieldTextarea
            label="About Summary"
            maxLength={2000}
            value={safeAbout.summary ?? safeProfile.summary ?? ""}
            onChange={(e) => handleAboutField("summary", e.target.value)}
            rows={4}
          />
          <div>
            <p
              className="mb-2 text-sm font-medium"
              style={{ color: "var(--color-text-secondary)" }}
            >
              Languages
            </p>
            <TagArrayEditor
              items={safeAbout.languages || []}
              onChange={(next) => handleAboutField("languages", next)}
              inputAriaLabel="Add language"
              addButtonLabel="Add language"
              placeholder="e.g., English, Tamil..."
              removePrefix="Remove language"
            />
          </div>
          <div>
            <p
              className="mb-2 text-sm font-medium"
              style={{ color: "var(--color-text-secondary)" }}
            >
              Professional Skills
            </p>
            <TagArrayEditor
              items={safeAbout.professional_skills || []}
              onChange={(next) => handleAboutField("professional_skills", next)}
              inputAriaLabel="Add professional skill"
              addButtonLabel="Add professional skill"
              placeholder="e.g., System Design, Mentorship..."
              removePrefix="Remove skill"
            />
          </div>
        </div>
      </SectionCard>

      <SectionCard title="Social & Live Site Links">
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <FieldInput
            label="GitHub"
            value={safeProfile.github || ""}
            onChange={(e) => handleProfileField("github", e.target.value)}
            placeholder="https://github.com/username"
          />
          <FieldInput
            label="LinkedIn"
            value={safeProfile.linkedin || ""}
            onChange={(e) => handleProfileField("linkedin", e.target.value)}
            placeholder="https://linkedin.com/in/username"
          />
          <FieldInput
            label="Twitter"
            value={safeProfile.twitter || ""}
            onChange={(e) => handleProfileField("twitter", e.target.value)}
            placeholder="https://twitter.com/username"
          />
          <FieldInput
            label="Website"
            value={safeProfile.website || ""}
            onChange={(e) => handleProfileField("website", e.target.value)}
            placeholder="https://yourwebsite.com"
          />
          <FieldInput
            label="Website 1 (Footer Live Sites)"
            value={safeLinks.website_1 || ""}
            onChange={(e) => handleLinksField("website_1", e.target.value)}
            placeholder="https://..."
          />
          <FieldInput
            label="Website 2 (Footer Live Sites)"
            value={safeLinks.website_2 || ""}
            onChange={(e) => handleLinksField("website_2", e.target.value)}
            placeholder="https://..."
          />
        </div>
      </SectionCard>
    </div>
  );
};

const SkillsTab = ({ data, onChange }) => {
  const [newSkillByCategory, setNewSkillByCategory] = useState({});
  const [newCategory, setNewCategory] = useState("");

  const addSkill = (category) => {
    const val = (newSkillByCategory[category] || "").trim();
    if (!val) return;
    const updated = { ...data };
    if (!updated[category]) updated[category] = [];
    updated[category] = [...updated[category], { name: val, enabled: true }];
    onChange(updated);
    setNewSkillByCategory((prev) => ({ ...prev, [category]: "" }));
  };

  const removeSkill = (category, index) => {
    const updated = { ...data };
    updated[category] = updated[category].filter((_, i) => i !== index);
    if (updated[category].length === 0) delete updated[category];
    onChange(updated);
  };

  const toggleSkill = (category, index) => {
    const updated = { ...data };
    const skill = updated[category][index];
    updated[category][index] =
      typeof skill === "string"
        ? { name: skill, enabled: false }
        : { ...skill, enabled: !skill.enabled };
    onChange(updated);
  };

  const addCategory = () => {
    const categoryKey = newCategory.toLowerCase().trim();
    if (!categoryKey) return;
    if (data?.[categoryKey]) {
      toast.error("Category already exists");
      return;
    }
    onChange({ ...(data || {}), [categoryKey]: [] });
    setNewCategory("");
    toast.success("Category added");
  };

  return (
    <div className="space-y-6">
      <SectionCard title="Add Category">
        <div className="flex gap-3">
          <FieldInput
            aria-label="New skill category"
            value={newCategory}
            onChange={(e) => setNewCategory(e.target.value)}
            placeholder="e.g., tools, ai engineering..."
            className="flex-1"
            onKeyDown={(e) => e.key === "Enter" && addCategory()}
          />
          <Button type="button" onClick={addCategory}>
            <Plus size={18} />
            Add
          </Button>
        </div>
      </SectionCard>

      {Object.entries(data || {}).map(([category, skills]) => (
        <SectionCard
          key={category}
          title={<span className="capitalize">{category} Skills</span>}
        >
          <div className="mb-4 flex flex-wrap gap-2">
            {skills.map((skillItem, index) => {
              const name =
                typeof skillItem === "string" ? skillItem : skillItem.name;
              const enabled =
                typeof skillItem === "string" ? true : skillItem.enabled !== false;

              return (
                <Badge
                  key={`${name}-${index}`}
                  variant={enabled ? "accent" : "outline"}
                  className={cn(
                    "flex items-center gap-2 pr-2 transition-all",
                    !enabled && "opacity-60 border-dashed",
                  )}
                >
                  <span>{name}</span>
                  <button
                    type="button"
                    onClick={() => toggleSkill(category, index)}
                    aria-label={enabled ? `Disable ${name}` : `Enable ${name}`}
                    className="rounded p-0.5 hover:opacity-80"
                  >
                    {enabled ? <Eye size={12} /> : <EyeOff size={12} />}
                  </button>
                  <button
                    type="button"
                    onClick={() => removeSkill(category, index)}
                    aria-label={`Remove ${name}`}
                    className="rounded p-0.5 text-red-400 hover:bg-red-500/10"
                  >
                    <X size={12} />
                  </button>
                </Badge>
              );
            })}
            {skills.length === 0 && (
              <p className="text-sm" style={{ color: "var(--color-text-muted)" }}>
                No skills added yet
              </p>
            )}
          </div>

          <div className="flex gap-3">
            <input
              type="text"
              aria-label={`Add ${category} skill`}
              value={newSkillByCategory[category] || ""}
              onChange={(e) =>
                setNewSkillByCategory((prev) => ({
                  ...prev,
                  [category]: e.target.value,
                }))
              }
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  addSkill(category);
                }
              }}
              placeholder={`Add ${category} skill...`}
              className={cn(FIELD_INPUT_CLASS, "flex-1")}
              style={FIELD_STYLE}
            />
            <Button
              type="button"
              variant="outline"
              aria-label={`Add skill to ${category}`}
              onClick={() => addSkill(category)}
            >
              <Plus size={18} />
            </Button>
          </div>
        </SectionCard>
      ))}
    </div>
  );
};

const ExperienceTab = ({ data, onChange }) => {
  const entries = data || [];

  const addEntry = () => {
    onChange([
      ...entries,
      {
        id: generateId(),
        role: "",
        company: "",
        location: "",
        period: "",
        description: "",
        technologies: [],
        enabled: true,
      },
    ]);
  };

  const updateEntry = (index, field, value) => {
    const updated = [...entries];
    updated[index] = { ...updated[index], [field]: value };
    onChange(updated);
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-end">
        <Button type="button" onClick={addEntry}>
          <Plus size={18} />
          Add Experience
        </Button>
      </div>

      {entries.map((exp, index) => {
        const techs = Array.isArray(exp.technologies)
          ? exp.technologies
          : String(exp.technologies || "")
              .split(",")
              .map((t) => t.trim())
              .filter(Boolean);

        return (
          <EntryCard
            key={exp.id || index}
            onDelete={() => onChange(entries.filter((_, i) => i !== index))}
            onToggle={() =>
              updateEntry(index, "enabled", exp.enabled === false)
            }
            enabled={exp.enabled !== false}
          >
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <FieldInput
                label="Role / Title"
                value={exp.role || ""}
                onChange={(e) => updateEntry(index, "role", e.target.value)}
              />
              <FieldInput
                label="Company"
                value={exp.company || ""}
                onChange={(e) => updateEntry(index, "company", e.target.value)}
              />
              <FieldInput
                label="Location"
                value={exp.location || ""}
                onChange={(e) => updateEntry(index, "location", e.target.value)}
              />
              <FieldInput
                label="Period"
                value={exp.period || ""}
                onChange={(e) => updateEntry(index, "period", e.target.value)}
                placeholder="e.g., March 2024 - Present"
              />
            </div>
            <div className="mt-4">
              <FieldTextarea
                label="Description"
                value={exp.description || ""}
                onChange={(e) =>
                  updateEntry(index, "description", e.target.value)
                }
                rows={4}
              />
            </div>
            <div className="mt-4">
              <p
                className="mb-2 text-sm font-medium"
                style={{ color: "var(--color-text-secondary)" }}
              >
                Technologies
              </p>
              <TagArrayEditor
                items={techs}
                onChange={(next) => updateEntry(index, "technologies", next)}
                inputAriaLabel={`Add experience technology ${index + 1}`}
                addButtonLabel="Add technology"
                placeholder="React, Node.js..."
              />
            </div>
          </EntryCard>
        );
      })}
    </div>
  );
};

function reindexProjects(list) {
  return list.map((proj, idx) => ({ ...proj, sortOrder: idx }));
}

const ProjectsTab = ({ data, onChange, onPreview, onFileSelect }) => {
  const projects = data || [];
  const [dragIndex, setDragIndex] = useState(null);
  const [featuredLimitError, setFeaturedLimitError] = useState("");

  const featuredCount = projects.filter((p) => p.featured === true).length;

  const addEntry = () => {
    const next = [
      ...projects,
      {
        id: generateId(),
        name: "",
        summary: "",
        description: "",
        technologies: [],
        period: "",
        images: [],
        demoUrl: "",
        github: "",
        featured: false,
        sortOrder: projects.length,
        enabled: true,
      },
    ];
    onChange(reindexProjects(next));
  };

  const updateEntry = (index, field, value) => {
    const updated = [...projects];
    updated[index] = { ...updated[index], [field]: value };
    onChange(updated);
  };

  const toggleFeatured = (index) => {
    const target = projects[index];
    if (!target) return;
    if (!target.featured && featuredCount >= MAX_FEATURED_PROJECTS) {
      const msg = "At most 3 projects may be featured.";
      setFeaturedLimitError(msg);
      toast.error(msg);
      return;
    }
    setFeaturedLimitError("");
    updateEntry(index, "featured", !target.featured);
  };

  const reorderProjects = (fromIdx, toIdx) => {
    if (
      fromIdx === null ||
      toIdx === null ||
      fromIdx === toIdx ||
      fromIdx < 0 ||
      toIdx < 0 ||
      fromIdx >= projects.length ||
      toIdx >= projects.length
    ) {
      return;
    }
    const next = [...projects];
    const [moved] = next.splice(fromIdx, 1);
    next.splice(toIdx, 0, moved);
    onChange(reindexProjects(next));
  };

  const addImage = (index, files) => {
    const fileList = files instanceof FileList ? Array.from(files) : [files];
    const objectUrls = fileList.map((file) => URL.createObjectURL(file));

    const updated = [...projects];
    updated[index] = {
      ...updated[index],
      images: [...(updated[index].images || []), ...objectUrls],
    };
    onChange(updated);

    if (onFileSelect) {
      fileList.forEach((file, i) => onFileSelect(file, objectUrls[i]));
    }
  };

  const handleMoveImage = (projectIndex, imageIndex, direction) => {
    const images = [...(projects[projectIndex]?.images || [])];
    const targetIdx = direction === "left" ? imageIndex - 1 : imageIndex + 1;
    if (targetIdx < 0 || targetIdx >= images.length) return;
    [images[imageIndex], images[targetIdx]] = [images[targetIdx], images[imageIndex]];
    updateEntry(projectIndex, "images", images);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm" style={{ color: "var(--color-text-secondary)" }}>
          Featured postcards: <strong>{featuredCount}</strong> /{" "}
          {MAX_FEATURED_PROJECTS}. Drag cards or use arrows to set sort order.
        </p>
        <Button type="button" onClick={addEntry}>
          <Plus size={18} />
          Add Project
        </Button>
      </div>

      {featuredLimitError && (
        <div
          role="alert"
          className="rounded-xl border border-red-500/50 bg-red-500/10 p-3 text-sm text-red-400"
        >
          {featuredLimitError}
        </div>
      )}

      {projects.map((project, index) => {
        const techs = Array.isArray(project.technologies)
          ? project.technologies
          : String(project.technologies || "")
              .split(",")
              .map((t) => t.trim())
              .filter(Boolean);
        const displayName = project.name || `Project ${index + 1}`;

        return (
          <EntryCard
            key={project.id || index}
            data-testid={`project-card-${project.id || index}`}
            draggable
            onDragStart={(e) => {
              setDragIndex(index);
              if (e.dataTransfer) {
                e.dataTransfer.effectAllowed = "move";
                e.dataTransfer.setData("text/plain", String(index));
              }
            }}
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              reorderProjects(dragIndex, index);
              setDragIndex(null);
            }}
            onDelete={() =>
              onChange(reindexProjects(projects.filter((_, i) => i !== index)))
            }
            onToggle={() =>
              updateEntry(index, "enabled", project.enabled === false)
            }
            enabled={project.enabled !== false}
          >
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b pb-3" style={{ borderColor: "var(--color-border)" }}>
              <div className="flex items-center gap-2">
                <GripVertical size={18} style={{ color: "var(--color-text-muted)" }} />
                <span className="text-xs font-semibold uppercase tracking-wider" style={{ color: "var(--color-text-muted)" }}>
                  Order #{index + 1}
                </span>
                <button
                  type="button"
                  aria-label={`Move ${displayName} up`}
                  disabled={index === 0}
                  onClick={() => reorderProjects(index, index - 1)}
                  className="rounded-lg border p-1.5 disabled:opacity-35"
                  style={{ borderColor: "var(--color-border)" }}
                >
                  <ArrowUp size={14} />
                </button>
                <button
                  type="button"
                  aria-label={`Move ${displayName} down`}
                  disabled={index === projects.length - 1}
                  onClick={() => reorderProjects(index, index + 1)}
                  className="rounded-lg border p-1.5 disabled:opacity-35"
                  style={{ borderColor: "var(--color-border)" }}
                >
                  <ArrowDown size={14} />
                </button>
              </div>

              <div className="flex items-center gap-2">
                <span className="text-sm font-medium">Featured</span>
                <ToggleSwitch
                  label={`Feature ${displayName}`}
                  checked={Boolean(project.featured)}
                  onToggle={() => toggleFeatured(index)}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <FieldInput
                label="Project Name"
                value={project.name || ""}
                onChange={(e) => updateEntry(index, "name", e.target.value)}
              />
              <FieldInput
                label="Period"
                value={project.period || ""}
                onChange={(e) => updateEntry(index, "period", e.target.value)}
                placeholder="e.g., 2025"
              />
              <FieldInput
                label="Live URL"
                value={project.demoUrl || ""}
                onChange={(e) => updateEntry(index, "demoUrl", e.target.value)}
              />
              <FieldInput
                label="GitHub URL"
                value={project.github || ""}
                onChange={(e) => updateEntry(index, "github", e.target.value)}
              />
            </div>

            <div className="mt-4">
              <FieldTextarea
                label="Postcard Summary"
                maxLength={160}
                value={project.summary || ""}
                onChange={(e) => updateEntry(index, "summary", e.target.value)}
                rows={2}
              />
            </div>

            <div className="mt-4">
              <FieldTextarea
                label="Description"
                value={project.description || ""}
                onChange={(e) =>
                  updateEntry(index, "description", e.target.value)
                }
                rows={3}
              />
            </div>

            <div className="mt-4">
              <p
                className="mb-2 text-sm font-medium"
                style={{ color: "var(--color-text-secondary)" }}
              >
                Technologies
              </p>
              <TagArrayEditor
                items={techs}
                onChange={(next) => updateEntry(index, "technologies", next)}
                inputAriaLabel="Add project technology"
                addButtonLabel="Add technology"
                placeholder="React, MongoDB..."
              />
            </div>

            <div className="mt-4">
              <p
                className="mb-2 text-sm font-medium"
                style={{ color: "var(--color-text-secondary)" }}
              >
                Project Images
              </p>
              <div className="flex gap-3 overflow-x-auto rounded-xl border p-3" style={{ borderColor: "var(--color-border)" }}>
                {(project.images || []).map((img, imgIndex) => (
                  <div key={`${img}-${imgIndex}`} className="relative h-28 w-28 shrink-0">
                    <img
                      src={img}
                      alt=""
                      className="h-full w-full cursor-pointer rounded-lg object-cover"
                      onClick={() => onPreview && onPreview(img)}
                    />
                    <div className="absolute inset-x-1 bottom-1 flex items-center justify-between rounded bg-black/70 p-1">
                      <button
                        type="button"
                        aria-label="Move image left"
                        disabled={imgIndex === 0}
                        onClick={() => handleMoveImage(index, imgIndex, "left")}
                        className="p-0.5 text-white disabled:opacity-30"
                      >
                        <ChevronLeft size={14} />
                      </button>
                      <button
                        type="button"
                        aria-label="Remove image"
                        onClick={() =>
                          updateEntry(
                            index,
                            "images",
                            project.images.filter((_, i) => i !== imgIndex),
                          )
                        }
                        className="p-0.5 text-red-400"
                      >
                        <Trash2 size={14} />
                      </button>
                      <button
                        type="button"
                        aria-label="Move image right"
                        disabled={imgIndex === (project.images?.length || 0) - 1}
                        onClick={() => handleMoveImage(index, imgIndex, "right")}
                        className="p-0.5 text-white disabled:opacity-30"
                      >
                        <ChevronRight size={14} />
                      </button>
                    </div>
                  </div>
                ))}
                <label className="flex h-28 w-28 shrink-0 cursor-pointer flex-col items-center justify-center rounded-lg border-2 border-dashed text-xs" style={{ borderColor: "var(--color-border)" }}>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/avif"
                    multiple
                    className="sr-only"
                    onChange={(e) =>
                      e.target.files?.length && addImage(index, e.target.files)
                    }
                  />
                  <Plus size={18} />
                  <span className="mt-1">Add Image</span>
                </label>
              </div>
            </div>
          </EntryCard>
        );
      })}
    </div>
  );
};

const EducationTab = ({ data, onChange, onPreview, onFileSelect }) => {
  const entries = data || [];

  const addEntry = () => {
    onChange([
      ...entries,
      {
        id: generateId(),
        degree: "",
        institution: "",
        location: "",
        period: "",
        grade: "",
        description: "",
        logo: "",
        enabled: true,
      },
    ]);
  };

  const updateEntry = (index, field, value) => {
    const updated = [...entries];
    updated[index] = { ...updated[index], [field]: value };
    onChange(updated);
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-end">
        <Button type="button" onClick={addEntry}>
          <Plus size={18} />
          Add Education
        </Button>
      </div>

      {entries.map((edu, index) => (
        <EntryCard
          key={edu.id || index}
          onDelete={() => onChange(entries.filter((_, i) => i !== index))}
          onToggle={() =>
            updateEntry(index, "enabled", edu.enabled === false)
          }
          enabled={edu.enabled !== false}
        >
          <div className="mb-4">
            <ImageUploader
              value={edu.logo || ""}
              onChange={(url) => updateEntry(index, "logo", url)}
              onFileSelect={onFileSelect}
              onPreview={onPreview}
              label="Logo"
            />
          </div>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <FieldInput
              label="Degree"
              value={edu.degree || ""}
              onChange={(e) => updateEntry(index, "degree", e.target.value)}
            />
            <FieldInput
              label="Institution"
              value={edu.institution || ""}
              onChange={(e) =>
                updateEntry(index, "institution", e.target.value)
              }
            />
            <FieldInput
              label="Location"
              value={edu.location || ""}
              onChange={(e) => updateEntry(index, "location", e.target.value)}
            />
            <FieldInput
              label="Period"
              value={edu.period || ""}
              onChange={(e) => updateEntry(index, "period", e.target.value)}
            />
            <FieldInput
              label="Grade"
              value={edu.grade || ""}
              onChange={(e) => updateEntry(index, "grade", e.target.value)}
            />
          </div>
          <div className="mt-4">
            <FieldTextarea
              label="Description (optional)"
              value={edu.description || ""}
              onChange={(e) =>
                updateEntry(index, "description", e.target.value)
              }
              rows={3}
            />
          </div>
        </EntryCard>
      ))}
    </div>
  );
};

const AchievementsTab = ({ data, onChange, onPreview, onFileSelect }) => {
  const entries = data || [];

  const addEntry = () => {
    onChange([
      ...entries,
      {
        id: generateId(),
        name: "",
        issuer: "",
        date: "",
        description: "",
        image: "",
        link: "",
        type: "certification",
        enabled: true,
      },
    ]);
  };

  const updateEntry = (index, field, value) => {
    const updated = [...entries];
    updated[index] = { ...updated[index], [field]: value };
    onChange(updated);
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-end">
        <Button type="button" onClick={addEntry}>
          <Plus size={18} />
          Add Achievement
        </Button>
      </div>

      {entries.map((achievement, index) => {
        const hasInsecureHttp = /^http:\/\//i.test(achievement.link || "");
        return (
          <EntryCard
            key={achievement.id || index}
            onDelete={() => onChange(entries.filter((_, i) => i !== index))}
            onToggle={() =>
              updateEntry(index, "enabled", achievement.enabled === false)
            }
            enabled={achievement.enabled !== false}
          >
            <div className="mb-4">
              <ImageUploader
                value={achievement.image || ""}
                onChange={(url) => updateEntry(index, "image", url)}
                onFileSelect={onFileSelect}
                onPreview={onPreview}
                label="Certificate Image"
              />
            </div>

            {hasInsecureHttp && (
              <div
                role="alert"
                className="mb-4 rounded-xl border border-amber-500/60 bg-amber-500/10 p-3 text-xs text-amber-400"
              >
                Verification link uses insecure <code>http://</code>. Update to{" "}
                <code>https://</code> before saving.
              </div>
            )}

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <FieldInput
                label="Title"
                value={achievement.name || ""}
                onChange={(e) => updateEntry(index, "name", e.target.value)}
              />
              <FieldInput
                label="Issuer"
                value={achievement.issuer || ""}
                onChange={(e) => updateEntry(index, "issuer", e.target.value)}
              />
              <FieldInput
                label="Date"
                value={achievement.date || ""}
                onChange={(e) => updateEntry(index, "date", e.target.value)}
              />
              <div className="space-y-1.5">
                <label
                  htmlFor={`achievement-type-${index}`}
                  className="block text-sm font-medium"
                  style={{ color: "var(--color-text-secondary)" }}
                >
                  Achievement Type
                </label>
                <select
                  id={`achievement-type-${index}`}
                  aria-label="Achievement type"
                  value={achievement.type || "certification"}
                  onChange={(e) => updateEntry(index, "type", e.target.value)}
                  className={FIELD_INPUT_CLASS}
                  style={FIELD_STYLE}
                >
                  <option value="certification">Certification</option>
                  <option value="award">Award</option>
                </select>
              </div>
              <div className="md:col-span-2">
                <FieldInput
                  label="Verification Link"
                  value={achievement.link || ""}
                  onChange={(e) => updateEntry(index, "link", e.target.value)}
                  placeholder="https://..."
                />
              </div>
            </div>

            <div className="mt-4">
              <FieldTextarea
                label="Description (optional)"
                value={achievement.description || ""}
                onChange={(e) =>
                  updateEntry(index, "description", e.target.value)
                }
                rows={3}
              />
            </div>
          </EntryCard>
        );
      })}
    </div>
  );
};

const SettingsTab = ({ data, onChange }) => {
  const settings = {
    showEducation: data?.showEducation !== false,
    showAchievements: data?.showAchievements !== false,
    sections: { ...DEFAULT_SECTIONS, ...(data?.sections || {}) },
  };

  const toggleTopFlag = (flag) => {
    onChange({
      ...settings,
      [flag]: !settings[flag],
    });
  };

  const toggleSection = (sectionId) => {
    onChange({
      ...settings,
      sections: {
        ...settings.sections,
        [sectionId]: settings.sections[sectionId] === false,
      },
    });
  };

  return (
    <div className="space-y-6">
      <SectionCard title="Global Visibility">
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div
            className="flex items-center justify-between rounded-xl border p-4"
            style={{ borderColor: "var(--color-border)" }}
          >
            <span className="font-medium">Show Education</span>
            <ToggleSwitch
              label="Show Education"
              checked={settings.showEducation}
              onToggle={() => toggleTopFlag("showEducation")}
            />
          </div>
          <div
            className="flex items-center justify-between rounded-xl border p-4"
            style={{ borderColor: "var(--color-border)" }}
          >
            <span className="font-medium">Show Achievements</span>
            <ToggleSwitch
              label="Show Achievements"
              checked={settings.showAchievements}
              onToggle={() => toggleTopFlag("showAchievements")}
            />
          </div>
        </div>
      </SectionCard>

      <SectionCard title="Section Visibility">
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {SECTION_SETTING_OPTIONS.map(({ id, label }) => {
            const isVisible = settings.sections[id] !== false;
            return (
              <div
                key={id}
                className="flex items-center justify-between rounded-xl border p-4"
                style={{ borderColor: "var(--color-border)" }}
              >
                <span className="font-medium">{label}</span>
                <ToggleSwitch
                  label={label}
                  checked={isVisible}
                  onToggle={() => toggleSection(id)}
                />
              </div>
            );
          })}
        </div>
      </SectionCard>
    </div>
  );
};

const Admin = () => {
  const themeContext = useOptionalTheme();
  const applyThemeV3 = themeContext?.applyThemeV3;
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [activeTab, setActiveTab] = useState("profile");
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [isDirty, setIsDirty] = useState(false);
  const [validationErrors, setValidationErrors] = useState([]);
  const [previewImage, setPreviewImage] = useState(null);
  const navigate = useNavigate();

  const pendingUploads = useRef(new Map());

  const handleLogout = useCallback(async () => {
    try {
      await axios.post("/api/logout", {}, { withCredentials: true });
    } catch {
      // Redirect even if session already expired
    } finally {
      navigate("/login");
    }
  }, [navigate]);

  useEffect(() => {
    let active = true;
    const fetchData = async () => {
      try {
        const response = await axios.get("/api/portfolio?fresh=1", {
          withCredentials: true,
        });
        if (active) {
          const normalizedData = normalizePortfolioData(response.data, {
            preserveMissingThemeV3: true,
          });
          setData(normalizedData);
          if (applyThemeV3 && (normalizedData?.themeV3 || normalizedData?.theme)) {
            applyThemeV3(
              normalizedData?.themeV3 ?? null,
              normalizedData?.theme ?? null,
            );
          }
        }
      } catch (error) {
        if (error.response?.status === 401) {
          await handleLogout();
        } else {
          toast.error("Failed to load portfolio data");
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    fetchData();
    return () => {
      active = false;
    };
  }, [handleLogout, applyThemeV3]);

  useEffect(() => {
    const uploadsMap = pendingUploads.current;
    return () => {
      uploadsMap.clear();
    };
  }, []);

  const handleFileSelect = (file, blobUrl) => {
    pendingUploads.current.set(blobUrl, file);
    setIsDirty(true);
  };

  const processUploads = async (obj) => {
    if (typeof obj === "string" && obj.startsWith("blob:")) {
      if (!pendingUploads.current.has(obj)) {
        throw new Error("Missing queued file for blob URL");
      }
      const file = pendingUploads.current.get(obj);
      const formData = new FormData();
      formData.append("file", file);

      const response = await axios.post("/api/upload", formData, {
        withCredentials: true,
      });
      if (!response?.data?.url) {
        throw new Error("Upload response missing URL");
      }
      return response.data.url;
    }

    if (Array.isArray(obj)) {
      return Promise.all(obj.map(processUploads));
    }

    if (typeof obj === "object" && obj !== null) {
      const nextObj = {};
      for (const key of Object.keys(obj)) {
        nextObj[key] = await processUploads(obj[key]);
      }
      return nextObj;
    }

    return obj;
  };

  const handleSave = async () => {
    setSaving(true);
    setValidationErrors([]);
    try {
      const uploadedData = await processUploads(data);
      const processedData = normalizePortfolioData(uploadedData);
      if (processedData?.themeV3?.dark) {
        const dark = processedData.themeV3.dark;
        const darkTokens = computeThemeTokens(dark, "dark");
        processedData.theme = {
          ...(processedData.theme || {}),
          primary: darkTokens["--color-main"],
          secondary: darkTokens["--color-secondary"],
          accent: darkTokens["--color-accent"],
          "accent-secondary": darkTokens["--color-accent-secondary"],
          "accent-tertiary": darkTokens["--color-accent-tertiary"],
          "text-primary": darkTokens["--color-text-primary"],
          "text-secondary": darkTokens["--color-text-secondary"],
        };
      }
      await axios.post("/api/portfolio", processedData, {
        withCredentials: true,
      });

      if (applyThemeV3 && (processedData?.themeV3 || processedData?.theme)) {
        applyThemeV3(
          processedData?.themeV3 ?? null,
          processedData?.theme ?? null,
        );
      }
      try {
        if (typeof window !== "undefined" && window.localStorage) {
          window.localStorage.removeItem(PORTFOLIO_CACHE_KEY);
        }
      } catch {
        // Ignore storage errors
      }
      setData(processedData);
      pendingUploads.current.clear();
      setIsDirty(false);
      toast.success("Changes saved successfully!");
    } catch (error) {
      const details = Array.isArray(error?.response?.data?.details)
        ? error.response.data.details
        : [];
      setValidationErrors(details);
      const firstDetail = details[0]
        ? `${details[0].path ? `${details[0].path}: ` : ""}${details[0].message}`
        : "";
      const baseMsg =
        error?.response?.data?.error ||
        error?.message ||
        "Failed to save changes";
      toast.error(firstDetail ? `${baseMsg} (${firstDetail})` : baseMsg);
      if (error?.response?.status === 401) {
        await handleLogout();
      }
    } finally {
      setSaving(false);
    }
  };

  const updateData = (section, value) => {
    setData((prev) => ({ ...(prev || {}), [section]: value }));
    setIsDirty(true);
  };

  const handleTabChange = (newTab) => {
    if (activeTab === newTab) return;
    if (
      isDirty &&
      !window.confirm(
        "You have unsaved changes. Are you sure you want to switch tabs without saving?",
      )
    ) {
      return;
    }
    setActiveTab(newTab);
    setSidebarOpen(false);
  };

  if (loading) {
    return (
      <div
        role="status"
        aria-live="polite"
        className="flex min-h-screen items-center justify-center"
        style={{ backgroundColor: "var(--color-main)" }}
      >
        <div
          className="h-12 w-12 animate-spin rounded-full border-4 border-t-transparent"
          style={{ borderColor: "var(--color-accent)" }}
        />
      </div>
    );
  }

  const renderTab = () => {
    const commonProps = {
      onPreview: setPreviewImage,
      onFileSelect: handleFileSelect,
    };

    switch (activeTab) {
      case "theme":
        return (
          <ThemeTab
            data={data?.themeV3}
            legacyTheme={data?.theme}
            onChange={(v) => updateData("themeV3", v)}
          />
        );
      case "profile":
        return (
          <ProfileTab
            profile={data?.profile}
            about={data?.about}
            links={data?.links}
            onProfileChange={(v) => updateData("profile", v)}
            onAboutChange={(v) => updateData("about", v)}
            onLinksChange={(v) => updateData("links", v)}
            {...commonProps}
          />
        );
      case "skills":
        return (
          <SkillsTab
            data={data?.skills}
            onChange={(v) => updateData("skills", v)}
          />
        );
      case "experience":
        return (
          <ExperienceTab
            data={data?.experience}
            onChange={(v) => updateData("experience", v)}
          />
        );
      case "projects":
        return (
          <ProjectsTab
            data={data?.projects}
            onChange={(v) => updateData("projects", v)}
            {...commonProps}
          />
        );
      case "education":
        return (
          <EducationTab
            data={data?.education}
            onChange={(v) => updateData("education", v)}
            {...commonProps}
          />
        );
      case "achievements":
        return (
          <AchievementsTab
            data={data?.achievements}
            onChange={(v) => updateData("achievements", v)}
            {...commonProps}
          />
        );
      case "settings":
        return (
          <SettingsTab
            data={data?.settings || {}}
            onChange={(v) => updateData("settings", v)}
          />
        );
      default:
        return null;
    }
  };

  return (
    <div
      className="min-h-screen"
      style={{
        backgroundColor: "var(--color-main)",
        color: "var(--color-text-primary)",
      }}
    >
      {/* Mobile Header */}
      <div
        className="sticky top-0 z-40 flex items-center justify-between border-b p-4 lg:hidden"
        style={{
          backgroundColor: "var(--color-secondary)",
          borderColor: "var(--color-border)",
        }}
      >
        <div className="flex items-center gap-3">
          <button
            type="button"
            aria-label="Open navigation menu"
            onClick={() => setSidebarOpen(true)}
            className="min-h-[44px] min-w-[44px] rounded-lg p-2"
          >
            <Menu size={22} />
          </button>
          <h1 className="font-bold">Admin</h1>
        </div>
        <div className="flex gap-2">
          <Button
            type="button"
            size="sm"
            onClick={handleSave}
            loading={saving}
            disabled={!isDirty}
          >
            <Save size={16} />
            Save Changes
          </Button>
          <Button
            type="button"
            size="sm"
            variant="ghost"
            aria-label="Logout"
            onClick={handleLogout}
          >
            <LogOut size={16} />
          </Button>
        </div>
      </div>

      <div className="flex">
        {sidebarOpen && (
          <div
            onClick={() => setSidebarOpen(false)}
            className="fixed inset-0 z-40 bg-black/50 lg:hidden"
          />
        )}

        <aside
          className={cn(
            "fixed top-0 left-0 z-50 flex h-screen w-64 flex-col border-r transition-transform lg:sticky lg:translate-x-0",
            sidebarOpen ? "translate-x-0" : "-translate-x-full",
          )}
          style={{
            backgroundColor: "var(--color-secondary)",
            borderColor: "var(--color-border)",
          }}
        >
          <div
            className="flex items-center justify-between border-b p-6"
            style={{ borderColor: "var(--color-border)" }}
          >
            <h1 className="text-xl font-bold">Dashboard</h1>
            <button
              type="button"
              aria-label="Close navigation menu"
              onClick={() => setSidebarOpen(false)}
              className="rounded-lg p-2 lg:hidden"
            >
              <X size={20} />
            </button>
          </div>

          <nav className="flex-1 space-y-1 overflow-y-auto p-4">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleTabChange(item.id)}
                  className="flex min-h-[44px] w-full items-center gap-3 rounded-xl px-4 py-2.5 text-left text-sm font-medium transition"
                  style={{
                    backgroundColor: isActive
                      ? "var(--color-accent)"
                      : "transparent",
                    color: isActive
                      ? "var(--color-on-accent)"
                      : "var(--color-text-secondary)",
                  }}
                >
                  <Icon size={18} />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>

          <div
            className="border-t p-4"
            style={{ borderColor: "var(--color-border)" }}
          >
            <div className="flex gap-2">
              <a
                href="/"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-xl border px-3 text-sm font-medium"
                style={{ borderColor: "var(--color-border)" }}
              >
                <Eye size={16} />
                <span>Preview</span>
              </a>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                aria-label="Logout"
                onClick={handleLogout}
              >
                <LogOut size={16} />
              </Button>
            </div>
          </div>
        </aside>

        <main className="min-h-screen flex-1">
          <header
            className="sticky top-0 z-30 hidden items-center justify-between border-b px-8 py-4 lg:flex"
            style={{
              backgroundColor: "var(--color-secondary)",
              borderColor: "var(--color-border)",
            }}
          >
            <div>
              <h2 className="text-2xl font-bold capitalize">{activeTab}</h2>
              <p
                className="mt-0.5 text-sm"
                style={{ color: "var(--color-text-secondary)" }}
              >
                Manage your {activeTab} information
              </p>
            </div>
            <div className="flex items-center gap-3">
              <a
                href="/"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border px-4 text-sm font-medium"
                style={{ borderColor: "var(--color-border)" }}
              >
                <Eye size={18} />
                <span>Preview Site</span>
              </a>
              <Button
                type="button"
                onClick={handleSave}
                loading={saving}
                disabled={!isDirty}
              >
                <Save size={18} />
                <span>{saving ? "Saving..." : "Save Changes"}</span>
              </Button>
            </div>
          </header>

          <div className="p-5 lg:p-8">
            <div className="mx-auto max-w-4xl">
              {validationErrors.length > 0 && (
                <div
                  role="alert"
                  className="mb-6 rounded-2xl border p-4 text-sm"
                  style={{
                    borderColor: "var(--color-error)",
                    backgroundColor: "color-mix(in srgb, var(--color-error) 10%, transparent)",
                    color: "var(--color-text-primary)",
                  }}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="space-y-1">
                      <p className="font-semibold" style={{ color: "var(--color-error)" }}>
                        Save blocked by validation errors ({validationErrors.length})
                      </p>
                      <ul className="list-disc space-y-1 pl-5 text-xs">
                        {validationErrors.slice(0, 8).map((err, idx) => (
                          <li key={`${err.path || "root"}-${idx}`}>
                            <code className="font-semibold">{err.path || "root"}</code>: {err.message}
                          </li>
                        ))}
                      </ul>
                    </div>
                    <button
                      type="button"
                      aria-label="Dismiss validation errors"
                      onClick={() => setValidationErrors([])}
                      className="rounded-lg p-1 opacity-80 hover:opacity-100"
                    >
                      <X size={16} />
                    </button>
                  </div>
                </div>
              )}
              {renderTab()}
            </div>
          </div>
        </main>
      </div>

      {previewImage && (
        <div
          role="dialog"
          aria-modal="true"
          onClick={() => setPreviewImage(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
        >
          <img
            src={previewImage}
            alt="Preview"
            className="max-h-[90vh] max-w-full rounded-lg object-contain"
            onClick={(e) => e.stopPropagation()}
          />
          <button
            type="button"
            aria-label="Close preview"
            onClick={() => setPreviewImage(null)}
            className="absolute top-4 right-4 rounded-full bg-black/60 p-2 text-white"
          >
            <X size={22} />
          </button>
        </div>
      )}
    </div>
  );
};

export default Admin;
