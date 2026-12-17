const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_SEPARATORS_RE = /[\s().-]/g;
const E164_DIGITS_RE = /^\+?\d{3,20}$/;

function hasControlChars(value) {
  for (let i = 0; i < value.length; i += 1) {
    const code = value.charCodeAt(i);
    if (code <= 31 || code === 127) {
      return true;
    }
  }
  return false;
}

/**
 * Validate and normalize an external URL, allowing only the `https:` scheme.
 * Rejects `http:`, `javascript:`, `data:`, `blob:`, protocol-relative, and malformed URLs.
 *
 * @param {unknown} url - Candidate URL value.
 * @returns {string | null} Normalized `https:` URL string, or `null` if invalid/unsafe.
 */
export function sanitizeExternalUrl(url) {
  if (typeof url !== "string") return null;
  const trimmed = url.trim();
  if (!trimmed || hasControlChars(trimmed)) return null;

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== "https:" || !parsed.hostname) {
      return null;
    }
    return parsed.href;
  } catch {
    return null;
  }
}

/**
 * Check whether a value is a valid, safe `https:` URL.
 *
 * @param {unknown} url - Candidate URL value.
 * @returns {boolean} `true` if `sanitizeExternalUrl(url)` returns a non-null string.
 */
export function isValidHttpsUrl(url) {
  return sanitizeExternalUrl(url) !== null;
}

/**
 * Sanitize a phone number string into a safe `tel:` href without exposing formatting noise
 * or allowing URI scheme injection.
 *
 * @param {unknown} phone - Raw phone number (e.g. `"+91 8667286277"`).
 * @returns {string | null} Sanitized `tel:` URI (e.g. `"tel:+918667286277"`), or `null` if invalid.
 */
export function sanitizeTelHref(phone) {
  if (typeof phone !== "string") return null;
  const trimmed = phone.trim();
  if (!trimmed || hasControlChars(trimmed)) return null;

  const withoutPrefix = trimmed.replace(/^tel:/i, "").trim();
  const normalized = withoutPrefix.replace(PHONE_SEPARATORS_RE, "");

  if (!E164_DIGITS_RE.test(normalized)) {
    return null;
  }

  return `tel:${normalized}`;
}

/**
 * Sanitize a phone number string into a safe `https://wa.me/` href.
 * Restricts output strictly to 7..15 digits with zero formatting noise or scheme injection.
 *
 * @param {unknown} phone - Raw phone number (e.g. `"+91 8667286277"`).
 * @returns {string | null} Sanitized WhatsApp URL (`"https://wa.me/918667286277"`), or `null` if invalid.
 */
export function sanitizeWhatsAppHref(phone) {
  const telUri = sanitizeTelHref(phone);
  if (!telUri) return null;

  const digits = telUri.slice(4).replace(/\D/g, "");
  if (digits.length < 7 || digits.length > 15) {
    return null;
  }

  return `https://wa.me/${digits}`;
}

/**
 * Sanitize an email address into a safe `mailto:` href, blocking CR/LF header injection.
 *
 * @param {unknown} email - Raw email address.
 * @returns {string | null} Sanitized `mailto:` URI, or `null` if invalid.
 */
export function sanitizeMailtoHref(email) {
  if (typeof email !== "string") return null;
  const trimmed = email.trim();
  if (!trimmed || trimmed.length > 254 || hasControlChars(trimmed)) {
    return null;
  }
  if (!EMAIL_RE.test(trimmed)) {
    return null;
  }
  return `mailto:${trimmed}`;
}
