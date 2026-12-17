import { useEffect, useRef, useState } from "react";
import { Award, BadgeCheck, ExternalLink, Trophy, X } from "lucide-react";
import { buildCloudinarySrcSet, optimizeImage } from "./shared/optimizeImage";
import { renderSafeLines } from "./shared/safeText";
import { sanitizeExternalUrl } from "./shared/urlUtils";
import { playTick, playWhoosh } from "@/interactions/soundEngine";

export default function Honors({
  achievements = [],
  data,
  headingId = "honors-heading",
}) {
  const source =
    Array.isArray(achievements) && achievements.length > 0
      ? achievements
      : Array.isArray(data?.achievements)
        ? data.achievements
        : [];

  const enabled = source.filter((item) => item && item.enabled !== false);
  const awards = enabled.filter((item) => item.type === "award");
  const certifications = enabled.filter((item) => item.type !== "award");

  const [lightboxItem, setLightboxItem] = useState(null);
  const closeButtonRef = useRef(null);
  const triggerRef = useRef(null);

  useEffect(() => {
    if (!lightboxItem) return undefined;
    closeButtonRef.current?.focus();

    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        setLightboxItem(null);
        triggerRef.current?.focus();
      }
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [lightboxItem]);

  if (enabled.length === 0) return null;

  const renderThumbButton = (item, eagerWidth = 480) => {
    const thumbSrc = optimizeImage(item.image, {
      width: eagerWidth,
      height: Math.round((eagerWidth * 10) / 16),
      crop: "limit",
    });
    if (!thumbSrc) return null;
    const thumbSrcSet = buildCloudinarySrcSet(item.image, [320, 480, 720]);

    return (
      <button
        type="button"
        onClick={(event) => {
          triggerRef.current = event.currentTarget;
          playWhoosh("open");
          setLightboxItem(item);
        }}
        className="group relative block aspect-[16/10] w-full overflow-hidden rounded-2xl border p-1.5"
        style={{
          backgroundColor: "color-mix(in srgb, var(--color-main) 88%, var(--color-secondary))",
          borderColor: "var(--color-border)",
        }}
      >
        <div className="relative h-full w-full overflow-hidden rounded-xl">
          <img
            src={thumbSrc}
            srcSet={thumbSrcSet || undefined}
            sizes="(max-width: 767px) 90vw, 32vw"
            alt={`${item.name} certificate`}
            width={eagerWidth}
            height={Math.round((eagerWidth * 10) / 16)}
            loading="lazy"
            decoding="async"
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.04]"
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute right-2.5 bottom-2.5 rounded-full border px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.14em] opacity-0 backdrop-blur-md transition-opacity duration-200 group-hover:opacity-100"
            style={{
              backgroundColor: "color-mix(in srgb, var(--color-main) 82%, transparent)",
              borderColor: "var(--color-border)",
              color: "var(--color-text-primary)",
            }}
          >
            Expand ↗
          </span>
        </div>
        <span className="sr-only">Inspect {item.name}</span>
      </button>
    );
  };

  const renderGroup = (items, title, groupKey, GroupIcon) => {
    if (items.length === 0) return null;
    const isSingleSpotlight = groupKey === "awards" && items.length === 1;

    return (
      <div data-group={groupKey} className="space-y-5">
        <div data-stagger-item className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span
              className="flex h-8 w-8 items-center justify-center rounded-xl border"
              style={{
                backgroundColor: "color-mix(in srgb, var(--color-accent) 12%, var(--color-secondary))",
                borderColor: "color-mix(in srgb, var(--color-accent) 30%, var(--color-border))",
                color: "var(--color-accent)",
              }}
            >
              <GroupIcon size={16} aria-hidden="true" />
            </span>
            <h3
              className="font-display text-xl sm:text-2xl"
              style={{ color: "var(--color-text-primary)" }}
            >
              {title}
            </h3>
          </div>
          <span
            className="font-mono text-[11px] uppercase tracking-[0.16em]"
            style={{ color: "var(--color-text-muted)" }}
          >
            {String(items.length).padStart(2, "0")} {items.length === 1 ? "Entry" : "Entries"}
          </span>
        </div>

        {isSingleSpotlight ? (
          items.map((item, idx) => {
            const verifyUrl = sanitizeExternalUrl(item.link);
            return (
              <article
                key={item.id || `${groupKey}-${idx}`}
                data-stagger-item
                onMouseEnter={() => playTick(1080 + idx * 35)}
                className="bento-glow relative grid grid-cols-1 gap-6 overflow-hidden rounded-3xl border p-5 sm:p-7 md:grid-cols-12 md:items-center transition-transform hover:-translate-y-1"
                style={{
                  backgroundColor: "var(--color-secondary)",
                  borderColor: "var(--color-border)",
                }}
              >
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-8 top-0 h-[1px]"
                  style={{
                    background:
                      "linear-gradient(90deg, transparent, color-mix(in srgb, var(--color-accent) 55%, transparent), transparent)",
                  }}
                />
                <div className="md:col-span-6">{renderThumbButton(item, 680)}</div>
                <div className="md:col-span-6 flex flex-col justify-between gap-4">
                  <div className="space-y-3">
                    <span
                      className="inline-flex items-center gap-1.5 rounded-full border px-3 py-1 font-mono text-[10px] font-semibold uppercase tracking-[0.16em]"
                      style={{
                        backgroundColor: "color-mix(in srgb, var(--color-accent) 12%, var(--color-main))",
                        borderColor: "color-mix(in srgb, var(--color-accent) 32%, var(--color-border))",
                        color: "var(--color-accent)",
                      }}
                    >
                      <Award size={12} aria-hidden="true" />
                      Featured Recognition
                    </span>
                    <h4
                      className="font-display text-2xl sm:text-3xl leading-tight"
                      style={{ color: "var(--color-text-primary)" }}
                    >
                      {item.name}
                    </h4>
                    <p
                      className="text-xs font-mono uppercase tracking-[0.12em]"
                      style={{ color: "var(--color-text-muted)" }}
                    >
                      {item.issuer}
                      {item.date ? ` · ${item.date}` : ""}
                    </p>
                    {item.description && (
                      <div
                        className="text-sm sm:text-base leading-relaxed"
                        style={{ color: "var(--color-text-secondary)" }}
                      >
                        {renderSafeLines(item.description)}
                      </div>
                    )}
                  </div>
                  {verifyUrl && (
                    <div className="pt-2">
                      <a
                        href={verifyUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex min-h-[44px] items-center gap-2 rounded-full border px-5 py-2 text-xs font-semibold uppercase tracking-wider transition-all hover:-translate-y-0.5"
                        style={{
                          backgroundColor: "var(--color-main)",
                          borderColor: "color-mix(in srgb, var(--color-accent) 45%, var(--color-border))",
                          color: "var(--color-accent)",
                        }}
                      >
                        <span>Verify</span>
                        <ExternalLink size={13} aria-hidden="true" />
                      </a>
                    </div>
                  )}
                </div>
              </article>
            );
          })
        ) : (
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
            {items.map((item, idx) => {
              const verifyUrl = sanitizeExternalUrl(item.link);

              return (
                <article
                  key={item.id || `${groupKey}-${idx}`}
                  data-stagger-item
                  onMouseEnter={() => playTick(1080 + idx * 35)}
                  className="bento-glow relative flex flex-col justify-between overflow-hidden rounded-3xl border p-4 sm:p-5 transition-transform hover:-translate-y-1"
                  style={{
                    backgroundColor: "var(--color-secondary)",
                    borderColor: "var(--color-border)",
                  }}
                >
                  <div className="space-y-3.5">
                    {renderThumbButton(item, 480)}

                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between gap-2 font-mono text-[10px] uppercase tracking-[0.14em]">
                        <span style={{ color: "var(--color-accent)" }}>
                          {item.type === "award" ? "Award" : "Verified Track"}
                        </span>
                        {item.date && (
                          <span style={{ color: "var(--color-text-muted)" }}>{item.date}</span>
                        )}
                      </div>
                      <h4
                        className="font-display text-lg leading-snug"
                        style={{ color: "var(--color-text-primary)" }}
                      >
                        {item.name}
                      </h4>
                      <p
                        className="text-xs font-mono"
                        style={{ color: "var(--color-text-muted)" }}
                      >
                        {item.issuer}
                        {item.date ? ` · ${item.date}` : ""}
                      </p>
                    </div>

                    {item.description && (
                      <div
                        className="text-sm leading-relaxed"
                        style={{ color: "var(--color-text-secondary)" }}
                      >
                        {renderSafeLines(item.description)}
                      </div>
                    )}
                  </div>

                  {verifyUrl && (
                    <div
                      className="mt-4 pt-3 border-t flex items-center justify-between"
                      style={{ borderColor: "var(--color-border)" }}
                    >
                      <a
                        href={verifyUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full border px-4 py-1.5 text-xs font-semibold uppercase tracking-wider transition-all hover:-translate-y-0.5"
                        style={{
                          backgroundColor: "var(--color-main)",
                          borderColor: "color-mix(in srgb, var(--color-accent) 40%, var(--color-border))",
                          color: "var(--color-accent)",
                        }}
                      >
                        <span>Verify</span>
                        <ExternalLink size={13} aria-hidden="true" />
                      </a>
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="container relative mx-auto px-4 sm:px-6 lg:px-8 pt-24 pb-16 sm:pt-28 sm:pb-24">
      <div
        aria-hidden="true"
        data-parallax-depth="0.4"
        className="pointer-events-none select-none absolute top-4 right-4 sm:right-10 font-display text-[5rem] sm:text-[9rem] leading-none opacity-[0.06]"
        style={{ color: "var(--color-text-primary)" }}
      >
        06
      </div>

      <div
        aria-hidden="true"
        data-landing-ledge="honors"
        className="section-ledge-line mb-10 h-[2px] w-full rounded-full"
      />

      <div data-stagger-group="honors" className="space-y-10">
        <div data-stagger-item className="max-w-2xl space-y-2">
          <span
            className="inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs font-semibold uppercase tracking-[0.18em]"
            style={{
              backgroundColor: "var(--color-secondary)",
              borderColor: "var(--color-border)",
              color: "var(--color-accent)",
            }}
          >
            <Trophy size={13} aria-hidden="true" />
            Credentials · Stratum 06
          </span>
          <h2
            id={headingId}
            className="font-display text-3xl sm:text-5xl tracking-tight"
            style={{ color: "var(--color-text-primary)" }}
          >
            Honors &amp; Certifications
          </h2>
        </div>

        {renderGroup(awards, "Awards", "awards", Award)}
        {renderGroup(certifications, "Certifications", "certifications", BadgeCheck)}
      </div>

      {lightboxItem && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={lightboxItem.name}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 backdrop-blur-md"
          style={{ backgroundColor: "rgba(7, 16, 34, 0.78)" }}
          onClick={() => {
            setLightboxItem(null);
            triggerRef.current?.focus();
          }}
        >
          <div
            className="relative max-h-[90vh] w-full max-w-3xl overflow-auto rounded-3xl border p-5 sm:p-6 shadow-2xl"
            style={{
              backgroundColor: "var(--color-main)",
              borderColor: "var(--color-border)",
            }}
            onClick={(event) => event.stopPropagation()}
          >
            <div className="mb-4 flex items-center justify-between gap-4">
              <div>
                <h3
                  className="font-display text-xl"
                  style={{ color: "var(--color-text-primary)" }}
                >
                  {lightboxItem.name}
                </h3>
                <p
                  className="text-xs font-mono"
                  style={{ color: "var(--color-text-muted)" }}
                >
                  {lightboxItem.issuer}
                </p>
              </div>
              <button
                ref={closeButtonRef}
                type="button"
                aria-label="Close certificate preview"
                onClick={() => {
                  setLightboxItem(null);
                  triggerRef.current?.focus();
                }}
                className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full border"
                style={{
                  backgroundColor: "var(--color-secondary)",
                  borderColor: "var(--color-border)",
                  color: "var(--color-text-primary)",
                }}
              >
                <X size={20} aria-hidden="true" />
              </button>
            </div>

            <img
              src={optimizeImage(lightboxItem.image, { width: 1200, crop: "limit" })}
              alt={lightboxItem.name}
              width={1200}
              height={800}
              className="mx-auto max-h-[68vh] w-auto rounded-2xl object-contain"
            />
          </div>
        </div>
      )}
    </div>
  );
}
