const MONTH_MAP = {
  jan: 0,
  january: 0,
  feb: 1,
  february: 1,
  mar: 2,
  march: 2,
  apr: 3,
  april: 3,
  may: 4,
  jun: 5,
  june: 5,
  jul: 6,
  july: 6,
  aug: 7,
  august: 7,
  sep: 8,
  sept: 8,
  september: 8,
  oct: 9,
  october: 9,
  nov: 10,
  november: 10,
  dec: 11,
  december: 11,
};

const PRESENT_RE = /^(?:present|current|now|ongoing)$/i;
const MONTH_YEAR_RE = /^([a-z]+)\.?\s+(\d{4})$/i;
const ISO_MONTH_RE = /^(\d{4})-(\d{1,2})$/;
const SLASH_MONTH_RE = /^(\d{1,2})\/(\d{4})$/;
const YEAR_ONLY_RE = /^(\d{4})$/;

function parseDateToken(token, { isEnd = false } = {}) {
  if (typeof token !== "string") return null;
  const trimmed = token.trim();
  if (!trimmed) return null;

  if (PRESENT_RE.test(trimmed)) {
    return { date: null, isPresent: true };
  }

  const monthYearMatch = trimmed.match(MONTH_YEAR_RE);
  if (monthYearMatch) {
    const monthIdx = MONTH_MAP[monthYearMatch[1].toLowerCase()];
    const year = Number(monthYearMatch[2]);
    if (monthIdx !== undefined && year >= 1900 && year <= 2100) {
      return { date: new Date(Date.UTC(year, monthIdx, 1)), isPresent: false };
    }
  }

  const isoMatch = trimmed.match(ISO_MONTH_RE);
  if (isoMatch) {
    const year = Number(isoMatch[1]);
    const month = Number(isoMatch[2]);
    if (year >= 1900 && year <= 2100 && month >= 1 && month <= 12) {
      return { date: new Date(Date.UTC(year, month - 1, 1)), isPresent: false };
    }
  }

  const slashMatch = trimmed.match(SLASH_MONTH_RE);
  if (slashMatch) {
    const month = Number(slashMatch[1]);
    const year = Number(slashMatch[2]);
    if (year >= 1900 && year <= 2100 && month >= 1 && month <= 12) {
      return { date: new Date(Date.UTC(year, month - 1, 1)), isPresent: false };
    }
  }

  const yearMatch = trimmed.match(YEAR_ONLY_RE);
  if (yearMatch) {
    const year = Number(yearMatch[1]);
    if (year >= 1900 && year <= 2100) {
      return {
        date: new Date(Date.UTC(year, isEnd ? 11 : 0, 1)),
        isPresent: false,
      };
    }
  }

  return null;
}

function splitPeriodString(period) {
  const spacedMatch = period.match(
    /^(.+?)\s*(?:[–—]|\s+-\s+|\s+to\s+)\s*(.+)$/i
  );
  if (spacedMatch) {
    return [spacedMatch[1], spacedMatch[2]];
  }

  // Handle compact ranges like "2022-2024" or "Jan 2023-Aug 2023" without splitting "2023-01".
  const compactMatch = period.match(
    /^(\d{4}|[a-z]+\.?\s+\d{4})\s*-\s*(.+)$/i
  );
  if (compactMatch) {
    return [compactMatch[1], compactMatch[2]];
  }

  return [period, ""];
}

/**
 * Parse an experience `period` string (e.g. `"Jan 2023 - Aug 2023"`, `"March 2024 – Present"`,
 * `"2022 - 2024"`) into UTC start/end `Date` objects and a `isPresent` flag.
 *
 * @param {unknown} period - Experience period text.
 * @returns {{ startDate: Date | null, endDate: Date | null, isPresent: boolean }} Parsed range.
 */
export function parseExperiencePeriod(period) {
  if (typeof period !== "string" || !period.trim()) {
    return { startDate: null, endDate: null, isPresent: false };
  }

  const [startToken, endToken] = splitPeriodString(period.trim());
  const parsedStart = parseDateToken(startToken, { isEnd: false });
  const parsedEnd = endToken
    ? parseDateToken(endToken, { isEnd: true })
    : null;

  return {
    startDate: parsedStart?.date ?? null,
    endDate: parsedEnd?.date ?? null,
    isPresent: Boolean(parsedEnd?.isPresent),
  };
}

/**
 * Compute `"N+ years"` (`Math.floor` elapsed years) from the earliest enabled
 * (`enabled !== false`) experience entry's start date relative to `nowDate`.
 * Returns `null` when no enabled entry has a parseable start date.
 *
 * @param {Array<{ period?: string, enabled?: boolean }>} experienceList - Experience entries.
 * @param {Date | number | string} [nowDate=new Date()] - Reference date for elapsed calculation.
 * @returns {string | null} Formatted `"N+ years"` badge string or `null`.
 */
export function computeYearsOfExperience(experienceList, nowDate = new Date()) {
  if (!Array.isArray(experienceList) || experienceList.length === 0) {
    return null;
  }

  let earliestStart = null;
  for (const entry of experienceList) {
    if (!entry || typeof entry !== "object" || entry.enabled === false) {
      continue;
    }
    const { startDate } = parseExperiencePeriod(entry.period);
    if (startDate && (!earliestStart || startDate < earliestStart)) {
      earliestStart = startDate;
    }
  }

  if (!earliestStart) {
    return null;
  }

  const refDate = nowDate instanceof Date ? nowDate : new Date(nowDate);
  const now = Number.isNaN(refDate.getTime()) ? new Date() : refDate;

  const elapsedMonths =
    (now.getUTCFullYear() - earliestStart.getUTCFullYear()) * 12 +
    (now.getUTCMonth() - earliestStart.getUTCMonth());

  const years = Math.max(0, Math.floor(elapsedMonths / 12));
  return `${years}+ years`;
}

function compareDescNullable(a, b) {
  if (a === null && b === null) return 0;
  if (a === null) return 1;
  if (b === null) return -1;
  return b - a;
}

/**
 * Filter experience entries to enabled items (`enabled !== false`) and sort newest-first,
 * ranking `"Present"` / `"Current"` entries first and then sorting by latest end/start date.
 * Does not mutate the input array.
 *
 * @template {{ period?: string, enabled?: boolean }} T
 * @param {T[]} experienceList - Raw experience array.
 * @returns {T[]} New filtered and sorted array.
 */
export function sortExperienceNewestFirst(experienceList) {
  if (!Array.isArray(experienceList)) {
    return [];
  }

  return experienceList
    .filter((entry) => entry && typeof entry === "object" && entry.enabled !== false)
    .map((entry, index) => {
      const { startDate, endDate, isPresent } = parseExperiencePeriod(
        entry.period
      );
      return {
        entry,
        index,
        isPresent,
        startTs: startDate ? startDate.getTime() : null,
        endTs: endDate ? endDate.getTime() : null,
      };
    })
    .sort((a, b) => {
      if (a.isPresent !== b.isPresent) {
        return a.isPresent ? -1 : 1;
      }

      if (a.isPresent && b.isPresent) {
        const startCmp = compareDescNullable(a.startTs, b.startTs);
        return startCmp !== 0 ? startCmp : a.index - b.index;
      }

      const aPrimary = a.endTs ?? a.startTs;
      const bPrimary = b.endTs ?? b.startTs;
      const primaryCmp = compareDescNullable(aPrimary, bPrimary);
      if (primaryCmp !== 0) return primaryCmp;

      const startCmp = compareDescNullable(a.startTs, b.startTs);
      return startCmp !== 0 ? startCmp : a.index - b.index;
    })
    .map((item) => item.entry);
}
