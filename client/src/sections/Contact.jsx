import { useId, useState } from "react";
import { Check, Copy, Github, Linkedin, Mail, MapPin, Phone, Send, Twitter } from "lucide-react";
import { playChime, playTick } from "@/interactions/soundEngine";
import {
  sanitizeExternalUrl,
  sanitizeMailtoHref,
  sanitizeTelHref,
} from "./shared/urlUtils";

const INITIAL_FORM = {
  name: "",
  email: "",
  message: "",
  website: "",
};

/**
 * Get in Touch section (`#contact`).
 * Wrapped in a `<section>` landmark by `PortfolioShell`, so renders an inner container
 * with `id={headingId}` on its `<h2>`, a honeypot-protected contact form with `aria-live` status,
 * and mobile-only tap-to-call link that never exposes phone digits in visible text.
 */
export default function Contact({
  profile,
  data,
  headingId = "contact-heading",
}) {
  const resolvedProfile = profile ?? data?.profile ?? {};
  const [formState, setFormState] = useState(INITIAL_FORM);
  const [status, setStatus] = useState({ type: "idle", message: "" });
  const [copiedEmail, setCopiedEmail] = useState(false);

  const handleCopyEmail = async () => {
    if (!resolvedProfile.email) return;
    try {
      await navigator.clipboard?.writeText?.(resolvedProfile.email);
      playChime(3);
      setCopiedEmail(true);
      window.setTimeout(() => setCopiedEmail(false), 1800);
    } catch {
      // Ignore clipboard permission denials
    }
  };

  const nameId = useId();
  const emailId = useId();
  const messageId = useId();
  const honeypotId = useId();
  const statusId = useId();

  const mailtoHref = sanitizeMailtoHref(resolvedProfile.email);
  const githubUrl = sanitizeExternalUrl(resolvedProfile.github);
  const linkedinUrl = sanitizeExternalUrl(resolvedProfile.linkedin);
  const twitterUrl = sanitizeExternalUrl(resolvedProfile.twitter);

  const callHref = resolvedProfile.phone
    ? sanitizeTelHref(resolvedProfile.phone)
    : resolvedProfile.hasPhone
      ? "/api/contact/call"
      : null;

  const isSubmitting = status.type === "submitting";

  const handleChange = (event) => {
    const { name, value } = event.target;
    setFormState((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (isSubmitting) return;

    const trimmedName = formState.name.trim();
    const trimmedEmail = formState.email.trim();
    const trimmedMessage = formState.message.trim();

    if (!trimmedName || !trimmedEmail || !trimmedMessage) {
      setStatus({
        type: "error",
        message: "Please fill in your name, email, and message.",
      });
      return;
    }

    if (!sanitizeMailtoHref(trimmedEmail)) {
      setStatus({
        type: "error",
        message: "Please enter a valid email address.",
      });
      return;
    }

    setStatus({ type: "submitting", message: "Sending message..." });

    try {
      const response = await fetch("/api/contact", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          name: trimmedName,
          email: trimmedEmail,
          message: trimmedMessage,
          website: formState.website,
        }),
      });

      const payload = await response.json().catch(() => ({}));

      if (!response.ok) {
        setStatus({
          type: "error",
          message:
            payload?.error ||
            "Unable to send your message right now. Please try again.",
        });
        return;
      }

      setFormState(INITIAL_FORM);
      setStatus({
        type: "success",
        message: payload?.message || "Message sent successfully!",
      });
    } catch {
      setStatus({
        type: "error",
        message: "Network error while sending message. Please try again.",
      });
    }
  };

  const socialLinks = [
    { label: "GitHub", href: githubUrl, Icon: Github },
    { label: "LinkedIn", href: linkedinUrl, Icon: Linkedin },
    { label: "Twitter", href: twitterUrl, Icon: Twitter },
  ].filter((item) => Boolean(item.href));

  return (
    <div className="container py-20 md:py-28 lg:pr-44 xl:pr-52">
      <div
        className="mb-12 border-b pb-8"
        style={{ borderColor: "var(--color-border)" }}
      >
        <p className="editorial-index mb-3">07 / Launchpad · Direct Line</p>
        <h2
          id={headingId}
          className="editorial-h2"
          style={{ color: "var(--color-text-primary)" }}
        >
          Get in Touch
        </h2>
      </div>

      <div className="grid gap-10 lg:grid-cols-12">
        <div className="flex flex-col justify-between gap-8 lg:col-span-5">
          <div>
            <h3
              className="text-h3"
              style={{ color: "var(--color-text-primary)" }}
            >
              Let&apos;s build something together
            </h3>
            <p className="text-body mt-3">
              Have a project in mind or want to collaborate? Send a message or
              reach out directly.
            </p>
          </div>

          <div className="space-y-4">
            {mailtoHref && (
              <div
                className="flex min-h-[44px] items-center gap-3 rounded-xl border p-3 sm:p-4"
                style={{
                  backgroundColor: "var(--color-surface-elevated)",
                  borderColor: "var(--color-border)",
                }}
              >
                <a
                  href={mailtoHref}
                  onMouseEnter={() => playTick(980)}
                  className="flex min-w-0 flex-1 items-center gap-4 rounded-lg transition hover:opacity-90"
                >
                  <span
                    className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl"
                    style={{
                      backgroundColor: "var(--color-accent)",
                      color: "var(--color-on-accent)",
                    }}
                  >
                    <Mail size={20} aria-hidden="true" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span
                      className="block text-xs font-semibold uppercase tracking-wider"
                      style={{ color: "var(--color-text-secondary)" }}
                    >
                      Email
                    </span>
                    <span
                      className="block break-all text-sm font-medium"
                      style={{ color: "var(--color-text-primary)" }}
                    >
                      {resolvedProfile.email}
                    </span>
                  </span>
                </a>
                <button
                  type="button"
                  onClick={handleCopyEmail}
                  aria-label="Copy address to clipboard"
                  title="Copy to clipboard"
                  className="inline-flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center gap-1 rounded-xl border px-2.5 text-xs font-semibold transition-colors"
                  style={{
                    backgroundColor: "var(--color-main)",
                    borderColor: "var(--color-border)",
                    color: copiedEmail ? "var(--color-accent)" : "var(--color-text-secondary)",
                  }}
                >
                  {copiedEmail ? (
                    <Check size={15} aria-hidden="true" />
                  ) : (
                    <Copy size={15} aria-hidden="true" />
                  )}
                </button>
              </div>
            )}

            {resolvedProfile.location && (
              <div
                className="flex items-center gap-4 rounded-xl border p-4"
                style={{
                  backgroundColor: "var(--color-surface-elevated)",
                  borderColor: "var(--color-border)",
                }}
              >
                <span
                  className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl"
                  style={{
                    backgroundColor: "var(--color-secondary)",
                    color: "var(--color-accent)",
                  }}
                >
                  <MapPin size={20} aria-hidden="true" />
                </span>
                <div className="min-w-0 flex-1">
                  <div
                    className="text-xs font-semibold uppercase tracking-wider"
                    style={{ color: "var(--color-text-secondary)" }}
                  >
                    Location
                  </div>
                  <div
                    className="break-words text-sm font-medium"
                    style={{ color: "var(--color-text-primary)" }}
                  >
                    {resolvedProfile.location}
                  </div>
                </div>
              </div>
            )}

            {callHref && (
              <a
                href={callHref}
                className="md:hidden inline-flex min-h-[44px] min-w-[44px] w-full items-center justify-center gap-2 rounded-xl border px-4 py-3 text-sm font-semibold transition"
                style={{
                  backgroundColor: "var(--color-surface-elevated)",
                  borderColor: "var(--color-accent)",
                  color: "var(--color-accent)",
                }}
              >
                <Phone size={18} aria-hidden="true" />
                <span>Call me</span>
              </a>
            )}
          </div>

          {socialLinks.length > 0 && (
            <div
              className="border-t pt-6"
              style={{ borderColor: "var(--color-border)" }}
            >
              <p
                className="mb-3 text-xs font-semibold uppercase tracking-wider"
                style={{ color: "var(--color-text-muted)" }}
              >
                Connect
              </p>
              <div className="flex flex-wrap gap-3">
                {socialLinks.map((social) => {
                  const IconComponent = social.Icon;
                  return (
                    <a
                      key={social.label}
                      href={social.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex min-h-[44px] min-w-[44px] items-center gap-2 rounded-xl border px-4 py-2 text-sm font-medium transition hover:opacity-90"
                      style={{
                        backgroundColor: "var(--color-surface-elevated)",
                        borderColor: "var(--color-border)",
                        color: "var(--color-text-primary)",
                      }}
                    >
                      <IconComponent size={18} aria-hidden="true" />
                      <span>{social.label}</span>
                    </a>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        <form
          onSubmit={handleSubmit}
          noValidate
          className="card-base space-y-5 lg:col-span-7"
        >
          <div aria-hidden="true" className="sr-only">
            <label htmlFor={honeypotId}>Website</label>
            <input
              id={honeypotId}
              name="website"
              type="text"
              value={formState.website}
              onChange={handleChange}
              tabIndex={-1}
              autoComplete="off"
              aria-hidden="true"
            />
          </div>

          <div>
            <label
              htmlFor={nameId}
              className="mb-2 block text-sm font-medium"
              style={{ color: "var(--color-text-secondary)" }}
            >
              Name
            </label>
            <input
              id={nameId}
              name="name"
              type="text"
              required
              maxLength={100}
              value={formState.name}
              onChange={handleChange}
              placeholder="Jane Doe"
              className="w-full min-h-[44px] rounded-xl border px-4 py-3 text-base outline-none transition"
              style={{
                backgroundColor: "var(--color-main)",
                borderColor: "var(--color-border)",
                color: "var(--color-text-primary)",
              }}
            />
          </div>

          <div>
            <label
              htmlFor={emailId}
              className="mb-2 block text-sm font-medium"
              style={{ color: "var(--color-text-secondary)" }}
            >
              Email
            </label>
            <input
              id={emailId}
              name="email"
              type="email"
              required
              maxLength={254}
              value={formState.email}
              onChange={handleChange}
              placeholder="jane@example.com"
              className="w-full min-h-[44px] rounded-xl border px-4 py-3 text-base outline-none transition"
              style={{
                backgroundColor: "var(--color-main)",
                borderColor: "var(--color-border)",
                color: "var(--color-text-primary)",
              }}
            />
          </div>

          <div>
            <label
              htmlFor={messageId}
              className="mb-2 block text-sm font-medium"
              style={{ color: "var(--color-text-secondary)" }}
            >
              Message
            </label>
            <textarea
              id={messageId}
              name="message"
              rows={4}
              required
              maxLength={2000}
              value={formState.message}
              onChange={handleChange}
              placeholder="Tell me about your project..."
              className="w-full rounded-xl border px-4 py-3 text-base outline-none transition resize-y"
              style={{
                backgroundColor: "var(--color-main)",
                borderColor: "var(--color-border)",
                color: "var(--color-text-primary)",
              }}
            />
          </div>

          <div
            id={statusId}
            role="status"
            aria-live="polite"
            className="min-h-[1.5rem] text-sm font-medium"
            style={{
              color:
                status.type === "error"
                  ? "var(--color-error)"
                  : status.type === "success"
                    ? "var(--color-success)"
                    : "var(--color-text-secondary)",
            }}
          >
            {status.message}
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="btn btn-primary min-h-[44px] min-w-[44px] w-full sm:w-auto disabled:cursor-not-allowed disabled:opacity-60"
          >
            <Send size={16} aria-hidden="true" />
            <span>{isSubmitting ? "Sending..." : "Send Message"}</span>
          </button>
        </form>
      </div>
    </div>
  );
}
