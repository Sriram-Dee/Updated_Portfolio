import { sanitizeExternalUrl } from "./urlUtils.js";

const UPLOAD_MARKER = "/upload/";
const MAX_DIMENSION = 4000;
const VERSION_SEGMENT_RE = /^v\d+$/;
const TRANSFORM_SEGMENT_RE = /(?:^|,)(?:f|q|w|h|c|dpr|g|ar)_/;

function isCloudinaryHost(hostname) {
  const lower = hostname.toLowerCase();
  return lower === "res.cloudinary.com" || lower.endsWith(".cloudinary.com");
}

function clampDimension(value) {
  if (typeof value !== "number" || !Number.isFinite(value) || value <= 0) {
    return null;
  }
  return Math.min(Math.max(Math.round(value), 1), MAX_DIMENSION);
}

/**
 * Validate an image URL (`https:` only) and inject Cloudinary delivery transforms
 * (`f_auto,q_auto[,w_<width>][,h_<height>],c_limit`) when hosted on Cloudinary.
 * Rejects `blob:`, `javascript:`, `data:`, `http:`, and malformed URLs by returning `""`.
 *
 * @param {unknown} url - Candidate image URL.
 * @param {{ width?: number, height?: number, crop?: string } | number} [options] - Transform options or numeric width.
 * @returns {string} Safe optimized image URL, or `""` if rejected.
 */
export function optimizeImage(url, options = {}) {
  const safeUrl = sanitizeExternalUrl(url);
  if (!safeUrl) return "";

  const normalizedOptions =
    typeof options === "number" ? { width: options } : options || {};
  const width = clampDimension(normalizedOptions.width);
  const height = clampDimension(normalizedOptions.height);
  const crop =
    typeof normalizedOptions.crop === "string" &&
    /^[a-z_]+$/.test(normalizedOptions.crop)
      ? normalizedOptions.crop
      : "limit";

  const parsed = new URL(safeUrl);
  if (!isCloudinaryHost(parsed.hostname)) {
    return safeUrl;
  }

  const uploadIdx = parsed.pathname.indexOf(UPLOAD_MARKER);
  if (uploadIdx === -1) {
    return safeUrl;
  }

  const prefix = parsed.pathname.slice(0, uploadIdx + UPLOAD_MARKER.length);
  const rest = parsed.pathname.slice(uploadIdx + UPLOAD_MARKER.length);
  if (!rest) {
    return safeUrl;
  }

  // Strip an existing transformation segment so repeated calls stay idempotent.
  const restSegments = rest.split("/");
  const hasExistingTransforms =
    restSegments.length > 1 &&
    !VERSION_SEGMENT_RE.test(restSegments[0]) &&
    TRANSFORM_SEGMENT_RE.test(restSegments[0]);
  const assetPath = (hasExistingTransforms ? restSegments.slice(1) : restSegments).join(
    "/"
  );

  const transforms = [
    "f_auto",
    "q_auto",
    width ? `w_${width}` : "",
    height ? `h_${height}` : "",
    `c_${crop}`,
  ].filter(Boolean);

  parsed.pathname = `${prefix}${transforms.join(",")}/${assetPath}`;
  return parsed.toString();
}

/**
 * Generate a responsive `srcset` attribute string for a Cloudinary image URL.
 * Returns `""` for unsafe, invalid, or non-Cloudinary URLs.
 *
 * @param {unknown} url - Candidate Cloudinary image URL.
 * @param {number[]} [widths=[400, 800, 1200]] - Target pixel widths.
 * @returns {string} Comma-separated `srcset` string or `""`.
 */
export function buildCloudinarySrcSet(url, widths = [400, 800, 1200]) {
  const safeUrl = sanitizeExternalUrl(url);
  if (!safeUrl || !Array.isArray(widths) || widths.length === 0) {
    return "";
  }

  const parsed = new URL(safeUrl);
  if (
    !isCloudinaryHost(parsed.hostname) ||
    !parsed.pathname.includes(UPLOAD_MARKER)
  ) {
    return "";
  }

  const entries = [];
  const seen = new Set();

  for (const rawWidth of widths) {
    const clamped = clampDimension(rawWidth);
    if (!clamped || seen.has(clamped)) continue;
    seen.add(clamped);
    entries.push(`${optimizeImage(safeUrl, { width: clamped })} ${clamped}w`);
  }

  return entries.join(", ");
}
