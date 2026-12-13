import { useCallback, useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Award, BadgeCheck, ExternalLink, X, ZoomIn } from "lucide-react";
import { buildCloudinarySrcSet, optimizeImage } from "./shared/optimizeImage";
import { renderSafeLines } from "./shared/safeText";
import { sanitizeExternalUrl } from "./shared/urlUtils";

function getFocusableElements(container) {
  if (!container) return [];
  const selector =
    'a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])';
  return Array.from(container.querySelectorAll(selector)).filter(
    (el) => !el.hasAttribute("disabled") && el.getAttribute("aria-hidden") !== "true"
  );
}

function AchievementThumbnail({ item, onOpen, isAward }) {
  const [hasError, setHasError] = useState(false);
  const thumbSrc = optimizeImage(item.image, { width: 400, height: 300 });
  const srcSet = buildCloudinarySrcSet(item.image, [240, 480]);
  const FallbackIcon = isAward ? Award : BadgeCheck;

  if (thumbSrc && !hasError) {
    return (
      <button
        type="button"
        onClick={(event) => onOpen(item, event.currentTarget)}
        aria-label={`View ${item.name || "achievement"} image`}
        className="group relative block h-24 w-32 min-h-[44px] min-w-[44px] shrink-0 overflow-hidden rounded-xl border transition focus-visible:outline-2 focus-visible:outline-offset-2"
        style={{
          backgroundColor: "var(--color-surface-elevated)",
          borderColor: "var(--color-border)",
        }}
      >
        <img
          src={thumbSrc}
          srcSet={srcSet || undefined}
          sizes="128px"
          width={128}
          height={96}
          loading="lazy"
          decoding="async"
          alt={item.name || "Achievement certificate"}
          onError={() => setHasError(true)}
          className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-105"
        />
        <span
          aria-hidden="true"
          className="absolute inset-0 flex items-center justify-center opacity-0 transition-opacity duration-200 group-hover:opacity-100 group-focus-visible:opacity-100"
          style={{ backgroundColor: "rgba(11, 18, 32, 0.45)", color: "#FFFFFF" }}
        >
          <ZoomIn size={18} />
        </span>
      </button>
    );
  }

  return (
    <div
      className="flex h-24 w-24 shrink-0 items-center justify-center rounded-xl border"
      style={{
        backgroundColor: "var(--color-surface-elevated)",
        borderColor: "var(--color-border)",
        color: "var(--color-accent)",
      }}
    >
      <FallbackIcon size={28} aria-hidden="true" />
    </div>
  );
}

function HonorsLightbox({ item, onClose }) {
  const dialogRef = useRef(null);
  const closeBtnRef = useRef(null);
  const titleId = useId();
  const [imgError, setImgError] = useState(false);

  useEffect(() => {
    setImgError(false);
  }, [item]);

  useEffect(() => {
    if (!item) return undefined;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeBtnRef.current?.focus();

    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        event.preventDefault();
        onClose();
        return;
      }

      if (event.key === "Tab") {
        const focusables = getFocusableElements(dialogRef.current);
        if (focusables.length === 0) {
          event.preventDefault();
          return;
        }
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [item, onClose]);

  if (!item) return null;

  const fullSrc = optimizeImage(item.image, { width: 1200, height: 900 });
  const fullSrcSet = buildCloudinarySrcSet(item.image, [600, 900, 1200]);
  const verifyUrl = sanitizeExternalUrl(item.link);

  const modalContent = (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 backdrop-blur-md"
      style={{ backgroundColor: "rgba(11, 18, 32, 0.78)" }}
      onClick={onClose}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        onClick={(event) => event.stopPropagation()}
        className="relative flex max-h-[90dvh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border shadow-2xl"
        style={{
          backgroundColor: "var(--color-secondary)",
          borderColor: "var(--color-border)",
          color: "var(--color-text-primary)",
        }}
      >
        <button
          ref={closeBtnRef}
          type="button"
          onClick={onClose}
          aria-label="Close image preview"
          className="absolute right-3 top-3 z-10 inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full border transition focus-visible:outline-2 focus-visible:outline-offset-2"
          style={{
            backgroundColor: "var(--color-main)",
            borderColor: "var(--color-border)",
            color: "var(--color-text-primary)",
          }}
        >
          <X size={20} aria-hidden="true" />
        </button>

        <div
          className="flex min-h-0 flex-1 items-center justify-center overflow-auto p-4 sm:p-6"
          style={{ backgroundColor: "var(--color-main)" }}
        >
          {fullSrc && !imgError ? (
            <img
              src={fullSrc}
              srcSet={fullSrcSet || undefined}
              sizes="(max-width: 768px) 92vw, 720px"
              width={1200}
              height={900}
              alt={item.name || "Achievement preview"}
              onError={() => setImgError(true)}
              className="max-h-[60dvh] w-auto max-w-full rounded-xl object-contain"
            />
          ) : (
            <div className="flex h-48 items-center justify-center">
              <Award size={48} aria-hidden="true" />
            </div>
          )}
        </div>

        <div
          className="border-t p-5 sm:p-6"
          style={{ borderColor: "var(--color-border)" }}
        >
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="min-w-0 flex-1">
              <h3 id={titleId} className="text-h3 break-words">
                {item.name}
              </h3>
              <p
                className="mt-1 text-sm"
                style={{ color: "var(--color-text-secondary)" }}
              >
                {[item.issuer, item.date].filter(Boolean).join(" · ")}
              </p>
            </div>

            {verifyUrl && (
              <a
                href={verifyUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[44px] min-w-[44px] items-center gap-1.5 rounded-xl px-4 py-2 text-sm font-semibold transition"
                style={{
                  backgroundColor: "var(--color-accent)",
                  color: "var(--color-on-accent)",
                }}
              >
                <span>Verify</span>
                <ExternalLink size={15} aria-hidden="true" />
              </a>
            )}
          </div>

          {item.description &&
            renderSafeLines(item.description, {
              className: "mt-3 text-sm text-[var(--color-text-secondary)]",
            })}
        </div>
      </div>
    </div>
  );

  return createPortal(modalContent, document.body);
}

function AchievementCard({ item, onOpen, isAward }) {
  const verifyUrl = sanitizeExternalUrl(item.link);

  return (
    <article
      className="bento-glow flex flex-col gap-4 border-t py-6 sm:flex-row sm:items-start"
      style={{ borderColor: "var(--color-border)" }}
    >
      <AchievementThumbnail item={item} onOpen={onOpen} isAward={isAward} />

      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0 flex-1">
            <h4
              className="text-lg font-semibold leading-snug break-words"
              style={{ color: "var(--color-text-primary)" }}
            >
              {item.name}
            </h4>
            {item.issuer && (
              <p
                className="mt-1 text-sm font-medium break-words"
                style={{ color: "var(--color-text-secondary)" }}
              >
                {item.issuer}
              </p>
            )}
          </div>

          {verifyUrl && (
            <a
              href={verifyUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[44px] min-w-[44px] shrink-0 items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-semibold transition hover:opacity-90"
              style={{
                borderColor: "var(--color-accent)",
                color: "var(--color-accent)",
              }}
            >
              <span>Verify</span>
              <ExternalLink size={14} aria-hidden="true" />
            </a>
          )}
        </div>

        {item.date && (
          <p
            className="mt-2 text-xs font-medium"
            style={{ color: "var(--color-text-muted)" }}
          >
            {item.date}
          </p>
        )}

        {item.description &&
          renderSafeLines(item.description, {
            className: "mt-3 text-sm text-[var(--color-text-secondary)]",
          })}
      </div>
    </article>
  );
}

/**
 * Honors & Awards section (`#honors`).
 * Reads exclusively from `achievements` (ignoring legacy `awards` / `certifications` arrays),
 * splits into Awards (`type === "award"`) and Certifications, and provides an accessible lightbox.
 */
export default function Honors({
  achievements,
  settings,
  data,
  headingId = "honors-heading",
}) {
  const [selectedItem, setSelectedItem] = useState(null);
  const triggerRef = useRef(null);
  const wasOpenRef = useRef(false);

  const openLightbox = useCallback((item, triggerEl) => {
    triggerRef.current = triggerEl || null;
    setSelectedItem(item);
  }, []);

  const closeLightbox = useCallback(() => {
    setSelectedItem(null);
  }, []);

  useEffect(() => {
    if (selectedItem) {
      wasOpenRef.current = true;
    } else if (wasOpenRef.current) {
      wasOpenRef.current = false;
      triggerRef.current?.focus?.();
      triggerRef.current = null;
    }
  }, [selectedItem]);

  const resolvedSettings = settings ?? data?.settings;
  if (resolvedSettings?.showAchievements === false) {
    return null;
  }

  const rawAchievements = Array.isArray(achievements)
    ? achievements
    : Array.isArray(data?.achievements)
      ? data.achievements
      : [];

  const enabledItems = rawAchievements.filter(
    (item) => item && typeof item === "object" && item.enabled !== false
  );

  const awardsList = enabledItems.filter((item) => item.type === "award");
  const certificationsList = enabledItems.filter((item) => item.type !== "award");

  return (
    <div className="container py-20 md:py-28 lg:pr-44 xl:pr-52">
      <div
        className="mb-12 border-b pb-8"
        style={{ borderColor: "var(--color-border)" }}
      >
        <p className="editorial-index mb-3">06 / Cloud &amp; Deployment · Credentials</p>
        <h2
          id={headingId}
          className="editorial-h2"
          style={{ color: "var(--color-text-primary)" }}
        >
          Honors &amp; Awards
        </h2>
      </div>

      {enabledItems.length === 0 ? (
        <p className="text-body mt-8">No honors or certifications available.</p>
      ) : (
        <div className="mt-10 space-y-12">
          {awardsList.length > 0 && (
            <div data-group="awards">
              <h3
                className="text-h3 mb-5 flex items-center gap-2.5"
                style={{ color: "var(--color-text-primary)" }}
              >
                <Award
                  size={22}
                  aria-hidden="true"
                  style={{ color: "var(--color-accent)" }}
                />
                <span>Awards</span>
              </h3>
              <div className="grid gap-6 lg:grid-cols-2">
                {awardsList.map((item, idx) => (
                  <AchievementCard
                    key={item.id || `award-${idx}`}
                    item={item}
                    onOpen={openLightbox}
                    isAward
                  />
                ))}
              </div>
            </div>
          )}

          {certificationsList.length > 0 && (
            <div data-group="certifications">
              <h3
                className="text-h3 mb-5 flex items-center gap-2.5"
                style={{ color: "var(--color-text-primary)" }}
              >
                <BadgeCheck
                  size={22}
                  aria-hidden="true"
                  style={{ color: "var(--color-accent)" }}
                />
                <span>Certifications</span>
              </h3>
              <div className="grid gap-6 lg:grid-cols-2">
                {certificationsList.map((item, idx) => (
                  <AchievementCard
                    key={item.id || `cert-${idx}`}
                    item={item}
                    onOpen={openLightbox}
                    isAward={false}
                  />
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      <HonorsLightbox item={selectedItem} onClose={closeLightbox} />
    </div>
  );
}
