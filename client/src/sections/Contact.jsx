import { useState } from "react";
import {
  ArrowUpRight,
  Briefcase,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
  Send,
} from "lucide-react";
import {
  sanitizeExternalUrl,
  sanitizeTelHref,
  sanitizeWhatsAppHref,
} from "./shared/urlUtils";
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
  const whatsappDirectHref = sanitizeWhatsAppHref(resolvedProfile?.phone);
  const showCallLink = Boolean(resolvedProfile?.hasPhone || telHref);
  const showWhatsappLink = Boolean(
    resolvedProfile?.hasPhone || whatsappDirectHref,
  );
  const callHref = telHref || "/api/contact/call";
  const whatsappHref = whatsappDirectHref || "/api/contact/whatsapp";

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
    <div className="container relative mx-auto px-4 sm:px-6 lg:px-8 pt-24 pb-16 sm:pt-28 sm:pb-24">
      <div
        aria-hidden="true"
        data-parallax-depth="0.4"
        className="pointer-events-none select-none absolute top-4 right-4 sm:right-10 font-display text-[5rem] sm:text-[9rem] leading-none opacity-[0.06]"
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
        <div
          data-stagger-item
          className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between"
        >
          <div className="max-w-2xl space-y-2.5">
            <span
              className="inline-flex items-center gap-2 rounded-full border px-3.5 py-1 text-xs font-semibold uppercase tracking-[0.18em]"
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

          <div
            className="inline-flex w-fit items-center gap-2.5 rounded-full border px-4 py-2 text-xs font-mono"
            style={{
              backgroundColor: "var(--color-secondary)",
              borderColor: "var(--color-border)",
              color: "var(--color-text-secondary)",
            }}
          >
            <span
              aria-hidden="true"
              className="h-2 w-2 rounded-full animate-pulse"
              style={{ backgroundColor: "var(--color-accent)" }}
            />
            <span>Available Now · Replies &lt; 24h</span>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-stretch">
          {/* Contact Form Bento */}
          <form
            data-stagger-item
            onSubmit={handleSubmit}
            noValidate
            className="bento-glow relative lg:col-span-7 flex flex-col justify-between space-y-6 rounded-3xl border p-6 sm:p-8 shadow-sm"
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

            <div className="space-y-5">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <label className="block space-y-2">
                  <span
                    className="block font-mono text-[11px] font-semibold uppercase tracking-[0.16em]"
                    style={{ color: "var(--color-text-muted)" }}
                  >
                    Name
                  </span>
                  <input
                    type="text"
                    name="name"
                    required
                    value={formState.name}
                    onChange={(e) =>
                      setFormState((prev) => ({ ...prev, name: e.target.value }))
                    }
                    placeholder="Your name"
                    className="w-full min-h-[46px] rounded-2xl border px-4 py-2.5 text-sm outline-none transition-colors focus:border-[var(--color-accent)]"
                    style={{
                      backgroundColor: "var(--color-main)",
                      borderColor: "var(--color-border)",
                      color: "var(--color-text-primary)",
                    }}
                  />
                </label>

                <label className="block space-y-2">
                  <span
                    className="block font-mono text-[11px] font-semibold uppercase tracking-[0.16em]"
                    style={{ color: "var(--color-text-muted)" }}
                  >
                    Email
                  </span>
                  <input
                    type="email"
                    name="email"
                    required
                    value={formState.email}
                    onChange={(e) =>
                      setFormState((prev) => ({ ...prev, email: e.target.value }))
                    }
                    placeholder="you@domain.com"
                    className="w-full min-h-[46px] rounded-2xl border px-4 py-2.5 text-sm outline-none transition-colors focus:border-[var(--color-accent)]"
                    style={{
                      backgroundColor: "var(--color-main)",
                      borderColor: "var(--color-border)",
                      color: "var(--color-text-primary)",
                    }}
                  />
                </label>
              </div>

              <label className="block space-y-2">
                <span
                  className="block font-mono text-[11px] font-semibold uppercase tracking-[0.16em]"
                  style={{ color: "var(--color-text-muted)" }}
                >
                  Message
                </span>
                <textarea
                  name="message"
                  rows={5}
                  required
                  value={formState.message}
                  onChange={(e) =>
                    setFormState((prev) => ({ ...prev, message: e.target.value }))
                  }
                  placeholder="Share details about a full-time role, interview opportunity, or project..."
                  className="w-full rounded-2xl border px-4 py-3 text-sm outline-none transition-colors focus:border-[var(--color-accent)]"
                  style={{
                    backgroundColor: "var(--color-main)",
                    borderColor: "var(--color-border)",
                    color: "var(--color-text-primary)",
                  }}
                />
              </label>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-4 pt-1">
              <button
                type="submit"
                disabled={submitting}
                onMouseEnter={() => playTick(1040)}
                className="inline-flex min-h-[46px] items-center gap-2.5 rounded-full px-6 py-2.5 text-sm font-semibold shadow-md transition-transform hover:-translate-y-0.5 disabled:opacity-60"
                style={{
                  backgroundColor: "var(--color-accent)",
                  color: "var(--color-on-accent)",
                  boxShadow: "0 10px 26px -12px var(--color-accent)",
                }}
              >
                <Send size={15} aria-hidden="true" />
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

          {/* Direct Channels Bento */}
          <div
            data-stagger-item
            className="bento-glow relative lg:col-span-5 flex flex-col justify-between gap-5 rounded-3xl border p-6 sm:p-8 shadow-sm"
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
                  "linear-gradient(90deg, transparent, color-mix(in srgb, var(--color-accent) 45%, transparent), transparent)",
              }}
            />

            <div className="space-y-4">
              <div className="flex items-center justify-between gap-3">
                <h3
                  className="font-display text-xl"
                  style={{ color: "var(--color-text-primary)" }}
                >
                  Direct Channels
                </h3>
                <span
                  className="font-mono text-[10px] uppercase tracking-[0.18em]"
                  style={{ color: "var(--color-accent)" }}
                >
                  Instant Reach
                </span>
              </div>

              {resolvedProfile?.email && (
                <a
                  href={`mailto:${resolvedProfile.email}`}
                  onClick={() => playTick(1100)}
                  className="group flex min-h-[54px] items-center gap-3.5 rounded-2xl border px-3.5 py-2.5 transition-colors hover:border-[var(--color-accent)]"
                  style={{
                    backgroundColor: "var(--color-main)",
                    borderColor: "var(--color-border)",
                    color: "var(--color-text-primary)",
                  }}
                >
                  <span
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border"
                    style={{
                      backgroundColor: "color-mix(in srgb, var(--color-accent) 12%, var(--color-secondary))",
                      borderColor: "color-mix(in srgb, var(--color-accent) 30%, var(--color-border))",
                      color: "var(--color-accent)",
                    }}
                  >
                    <Mail size={16} aria-hidden="true" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p
                      className="font-mono text-[10px] uppercase tracking-[0.14em]"
                      style={{ color: "var(--color-text-muted)" }}
                    >
                      Email
                    </p>
                    <p className="truncate text-sm font-medium">{resolvedProfile.email}</p>
                  </div>
                  <ArrowUpRight
                    size={15}
                    aria-hidden="true"
                    className="shrink-0 opacity-60 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:opacity-100"
                    style={{ color: "var(--color-accent)" }}
                  />
                </a>
              )}

              {resolvedProfile?.location && (
                <div
                  className="flex items-center gap-3.5 rounded-2xl border px-3.5 py-2.5"
                  style={{
                    backgroundColor: "var(--color-main)",
                    borderColor: "var(--color-border)",
                    color: "var(--color-text-secondary)",
                  }}
                >
                  <span
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border"
                    style={{
                      backgroundColor: "color-mix(in srgb, var(--color-accent) 12%, var(--color-secondary))",
                      borderColor: "color-mix(in srgb, var(--color-accent) 30%, var(--color-border))",
                      color: "var(--color-accent)",
                    }}
                  >
                    <MapPin size={16} aria-hidden="true" />
                  </span>
                  <div className="min-w-0">
                    <p
                      className="font-mono text-[10px] uppercase tracking-[0.14em]"
                      style={{ color: "var(--color-text-muted)" }}
                    >
                      Location
                    </p>
                    <p
                      className="text-sm font-medium"
                      style={{ color: "var(--color-text-primary)" }}
                    >
                      {resolvedProfile.location}
                    </p>
                  </div>
                </div>
              )}
            </div>

            <div className="space-y-3 pt-1">
              <p
                className="font-mono text-[10px] uppercase tracking-[0.18em]"
                style={{ color: "var(--color-text-muted)" }}
              >
                Quick Connect
              </p>
              <div className="grid grid-cols-2 gap-2.5">
                {showWhatsappLink && (
                  <a
                    href={whatsappHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="Chat on WhatsApp"
                    onClick={() => playTick(1120)}
                    className="inline-flex min-h-[46px] items-center justify-between rounded-2xl border px-4 py-2.5 text-xs sm:text-sm font-semibold transition-transform hover:-translate-y-0.5"
                    style={{
                      backgroundColor: "var(--color-accent)",
                      borderColor: "var(--color-accent)",
                      color: "var(--color-on-accent)",
                    }}
                  >
                    <span className="inline-flex items-center gap-2">
                      <MessageCircle size={15} aria-hidden="true" />
                      <span>WhatsApp</span>
                    </span>
                    <ArrowUpRight size={14} aria-hidden="true" />
                  </a>
                )}
                {showCallLink && (
                  <a
                    href={callHref}
                    aria-label="Call me"
                    onClick={() => playTick(1080)}
                    className="inline-flex min-h-[46px] items-center justify-between rounded-2xl border px-4 py-2.5 text-xs sm:text-sm font-semibold transition-all hover:-translate-y-0.5"
                    style={{
                      backgroundColor: "var(--color-main)",
                      borderColor: "color-mix(in srgb, var(--color-accent) 45%, var(--color-border))",
                      color: "var(--color-text-primary)",
                    }}
                  >
                    <span className="inline-flex items-center gap-2">
                      <Phone size={15} style={{ color: "var(--color-accent)" }} aria-hidden="true" />
                      <span>Call me</span>
                    </span>
                    <ArrowUpRight size={14} style={{ color: "var(--color-accent)" }} aria-hidden="true" />
                  </a>
                )}
                {githubUrl && (
                  <a
                    href={githubUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-[46px] items-center justify-between rounded-2xl border px-4 py-2.5 text-xs sm:text-sm font-semibold transition-all hover:-translate-y-0.5 hover:border-[var(--color-accent)]"
                    style={{
                      backgroundColor: "var(--color-main)",
                      borderColor: "var(--color-border)",
                      color: "var(--color-text-primary)",
                    }}
                  >
                    <span>GitHub</span>
                    <ArrowUpRight size={14} style={{ color: "var(--color-text-muted)" }} aria-hidden="true" />
                  </a>
                )}
                {linkedinUrl && (
                  <a
                    href={linkedinUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-[46px] items-center justify-between rounded-2xl border px-4 py-2.5 text-xs sm:text-sm font-semibold transition-all hover:-translate-y-0.5 hover:border-[var(--color-accent)]"
                    style={{
                      backgroundColor: "var(--color-main)",
                      borderColor: "var(--color-border)",
                      color: "var(--color-text-primary)",
                    }}
                  >
                    <span>LinkedIn</span>
                    <ArrowUpRight size={14} style={{ color: "var(--color-text-muted)" }} aria-hidden="true" />
                  </a>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
