import { useState } from "react";
import { ArrowUpRight, Briefcase, Mail, MapPin, Phone, Send } from "lucide-react";
import { sanitizeExternalUrl, sanitizeTelHref } from "./shared/urlUtils";
import { playChime, playTick } from "@/interactions/soundEngine";

export default function Contact({
  profile = {},
  data,
  headingId = "contact-heading",
}) {
  const resolvedProfile =
    profile && Object.keys(profile).length > 0 ? profile : data?.profile || {};

  const [formState, setFormState] = useState({
    name: "",
    email: "",
    message: "",
    website: "",
  });
  const [submitting, setSubmitting] = useState(false);
  const [statusMessage, setStatusMessage] = useState("");
  const [statusError, setStatusError] = useState(false);

  const githubUrl = sanitizeExternalUrl(resolvedProfile?.github);
  const linkedinUrl = sanitizeExternalUrl(resolvedProfile?.linkedin);
  const telHref = sanitizeTelHref(resolvedProfile?.phone);
  const showCallLink = Boolean(resolvedProfile?.hasPhone || telHref);
  const callHref = telHref || "/api/contact/call";

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (submitting) return;

    const trimmedName = formState.name.trim();
    const trimmedEmail = formState.email.trim();
    const trimmedMessage = formState.message.trim();

    if (!trimmedName || !trimmedEmail || !trimmedMessage) {
      setStatusError(true);
      setStatusMessage("Please fill out your name, email, and message.");
      return;
    }

    setSubmitting(true);
    setStatusError(false);
    setStatusMessage("Sending message...");

    try {
      const response = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: trimmedName,
          email: trimmedEmail,
          message: trimmedMessage,
          website: formState.website,
        }),
      });
      const result = await response.json().catch(() => ({}));

      if (!response.ok) {
        setStatusError(true);
        setStatusMessage(
          result?.error || "Unable to send message right now. Please try again."
        );
        return;
      }

      playChime(5);
      setStatusError(false);
      setStatusMessage(
        result?.message || "Message sent successfully. I will reply soon!"
      );
      setFormState({ name: "", email: "", message: "", website: "" });
    } catch {
      setStatusError(true);
      setStatusMessage("Network error while sending message. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="container relative mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-20">
      <div
        aria-hidden="true"
        data-parallax-depth="0.4"
        className="pointer-events-none select-none absolute -top-2 right-4 sm:right-10 font-display text-[5rem] sm:text-[9rem] leading-none opacity-[0.06]"
        style={{ color: "var(--color-text-primary)" }}
      >
        07
      </div>

      <div
        aria-hidden="true"
        data-landing-ledge="contact"
        className="section-ledge-line mb-10 h-[2px] w-full rounded-full"
      />

      <div data-stagger-group="contact" className="space-y-10">
        <div data-stagger-item className="max-w-2xl space-y-2">
          <span
            className="inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs font-semibold uppercase tracking-[0.18em]"
            style={{
              backgroundColor: "var(--color-secondary)",
              borderColor: "var(--color-border)",
              color: "var(--color-accent)",
            }}
          >
            <Briefcase size={13} aria-hidden="true" />
            Hiring · Full-Time Roles &amp; Collaborations
          </span>
          <h2
            id={headingId}
            className="font-display text-3xl sm:text-5xl tracking-tight"
            style={{ color: "var(--color-text-primary)" }}
          >
            Get in touch
          </h2>
          <p
            className="text-sm sm:text-base leading-relaxed"
            style={{ color: "var(--color-text-secondary)" }}
          >
            Actively seeking full-time Software &amp; Fullstack Engineer roles alongside
            team opportunities and product collaborations.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 items-start">
          {/* Contact Form Bento */}
          <form
            data-stagger-item
            onSubmit={handleSubmit}
            noValidate
            className="bento-glow lg:col-span-7 space-y-5 rounded-3xl border p-6 sm:p-8 shadow-sm"
            style={{
              backgroundColor: "var(--color-secondary)",
              borderColor: "var(--color-border)",
            }}
          >
            <input
              type="text"
              name="website"
              value={formState.website}
              onChange={(e) =>
                setFormState((prev) => ({ ...prev, website: e.target.value }))
              }
              tabIndex={-1}
              autoComplete="off"
              aria-hidden="true"
              className="sr-only"
            />

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <label className="block space-y-1.5 text-sm font-medium">
                <span style={{ color: "var(--color-text-primary)" }}>Name</span>
                <input
                  type="text"
                  name="name"
                  required
                  value={formState.name}
                  onChange={(e) =>
                    setFormState((prev) => ({ ...prev, name: e.target.value }))
                  }
                  placeholder="Your name"
                  className="w-full min-h-[44px] rounded-xl border px-3.5 py-2.5 text-sm outline-none transition-colors"
                  style={{
                    backgroundColor: "var(--color-main)",
                    borderColor: "var(--color-border)",
                    color: "var(--color-text-primary)",
                  }}
                />
              </label>

              <label className="block space-y-1.5 text-sm font-medium">
                <span style={{ color: "var(--color-text-primary)" }}>Email</span>
                <input
                  type="email"
                  name="email"
                  required
                  value={formState.email}
                  onChange={(e) =>
                    setFormState((prev) => ({ ...prev, email: e.target.value }))
                  }
                  placeholder="you@domain.com"
                  className="w-full min-h-[44px] rounded-xl border px-3.5 py-2.5 text-sm outline-none transition-colors"
                  style={{
                    backgroundColor: "var(--color-main)",
                    borderColor: "var(--color-border)",
                    color: "var(--color-text-primary)",
                  }}
                />
              </label>
            </div>

            <label className="block space-y-1.5 text-sm font-medium">
              <span style={{ color: "var(--color-text-primary)" }}>Message</span>
              <textarea
                name="message"
                rows={4}
                required
                value={formState.message}
                onChange={(e) =>
                  setFormState((prev) => ({ ...prev, message: e.target.value }))
                }
                placeholder="Share details about a full-time role, interview opportunity, or project..."
                className="w-full rounded-xl border px-3.5 py-2.5 text-sm outline-none transition-colors"
                style={{
                  backgroundColor: "var(--color-main)",
                  borderColor: "var(--color-border)",
                  color: "var(--color-text-primary)",
                }}
              />
            </label>

            <div className="flex flex-wrap items-center justify-between gap-4">
              <button
                type="submit"
                disabled={submitting}
                onMouseEnter={() => playTick(1040)}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-full px-6 py-2.5 text-sm font-semibold shadow-sm transition-transform hover:-translate-y-0.5 disabled:opacity-60"
                style={{
                  backgroundColor: "var(--color-accent)",
                  color: "var(--color-on-accent)",
                }}
              >
                <Send size={16} aria-hidden="true" />
                <span>{submitting ? "Sending..." : "Send Message"}</span>
              </button>

              <p
                role="status"
                aria-live="polite"
                className="text-sm font-medium"
                style={{
                  color: statusError
                    ? "var(--color-accent-tertiary)"
                    : "var(--color-accent)",
                }}
              >
                {statusMessage}
              </p>
            </div>
          </form>

          {/* Direct Channels + Hero Touchdown Pad */}
          <div data-stagger-item className="lg:col-span-5 space-y-5">
            <div
              className="rounded-3xl border p-6 space-y-4"
              style={{
                backgroundColor: "var(--color-secondary)",
                borderColor: "var(--color-border)",
              }}
            >
              <h3
                className="font-display text-lg"
                style={{ color: "var(--color-text-primary)" }}
              >
                Direct Channels
              </h3>

              {resolvedProfile?.email && (
                <a
                  href={`mailto:${resolvedProfile.email}`}
                  onClick={() => playTick(1100)}
                  className="flex min-h-[44px] items-center gap-3 rounded-2xl border px-4 py-3 text-sm font-medium transition-colors"
                  style={{
                    backgroundColor: "var(--color-main)",
                    borderColor: "var(--color-border)",
                    color: "var(--color-text-primary)",
                  }}
                >
                  <Mail size={17} style={{ color: "var(--color-accent)" }} aria-hidden="true" />
                  <span className="truncate">{resolvedProfile.email}</span>
                </a>
              )}

              {resolvedProfile?.location && (
                <div
                  className="flex items-center gap-3 rounded-2xl border px-4 py-3 text-sm font-medium"
                  style={{
                    backgroundColor: "var(--color-main)",
                    borderColor: "var(--color-border)",
                    color: "var(--color-text-secondary)",
                  }}
                >
                  <MapPin size={17} style={{ color: "var(--color-accent)" }} aria-hidden="true" />
                  <span>{resolvedProfile.location}</span>
                </div>
              )}

              <div className="flex flex-wrap gap-2.5 pt-1">
                {githubUrl && (
                  <a
                    href={githubUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full border px-4 py-2 text-xs font-semibold"
                    style={{
                      backgroundColor: "var(--color-main)",
                      borderColor: "var(--color-border)",
                      color: "var(--color-text-primary)",
                    }}
                  >
                    <span>GitHub</span>
                    <ArrowUpRight size={14} aria-hidden="true" />
                  </a>
                )}
                {linkedinUrl && (
                  <a
                    href={linkedinUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full border px-4 py-2 text-xs font-semibold"
                    style={{
                      backgroundColor: "var(--color-main)",
                      borderColor: "var(--color-border)",
                      color: "var(--color-text-primary)",
                    }}
                  >
                    <span>LinkedIn</span>
                    <ArrowUpRight size={14} aria-hidden="true" />
                  </a>
                )}
                {showCallLink && (
                  <a
                    href={callHref}
                    className="md:hidden inline-flex min-h-[44px] items-center gap-1.5 rounded-full border px-4 py-2 text-xs font-semibold"
                    style={{
                      backgroundColor: "var(--color-accent)",
                      borderColor: "var(--color-accent)",
                      color: "var(--color-on-accent)",
                    }}
                  >
                    <Phone size={14} aria-hidden="true" />
                    <span>Call me</span>
                  </a>
                )}
              </div>
            </div>

            {/* Next Section Lead-in Card (touchdown happens in #footer Touchdown Pad) */}
            <div
              aria-hidden="true"
              className="hidden lg:flex h-24 flex-col items-center justify-center rounded-3xl border border-dashed p-4 text-center"
              style={{
                backgroundColor: "color-mix(in srgb, var(--color-main) 65%, transparent)",
                borderColor: "color-mix(in srgb, var(--color-accent) 45%, var(--color-border))",
              }}
            >
              <span
                className="font-mono text-[11px] uppercase tracking-[0.2em]"
                style={{ color: "var(--color-accent)" }}
              >
                Final Drop Ahead · Superhero Landing &amp; Sprint Track ↓
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
