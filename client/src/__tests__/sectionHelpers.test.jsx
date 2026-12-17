import { render, screen } from "@testing-library/react";
import {
  isValidHttpsUrl,
  sanitizeExternalUrl,
  sanitizeMailtoHref,
  sanitizeTelHref,
  sanitizeWhatsAppHref,
} from "../sections/shared/urlUtils";
import { renderSafeLines } from "../sections/shared/safeText";
import {
  buildCloudinarySrcSet,
  optimizeImage,
} from "../sections/shared/optimizeImage";
import {
  computeYearsOfExperience,
  parseExperiencePeriod,
  sortExperienceNewestFirst,
} from "../sections/shared/experienceDates";

describe("urlUtils", () => {
  describe("sanitizeExternalUrl & isValidHttpsUrl", () => {
    it("allows valid https URLs and trims surrounding whitespace", () => {
      expect(sanitizeExternalUrl("https://example.com/path?a=1#hash")).toBe(
        "https://example.com/path?a=1#hash"
      );
      expect(sanitizeExternalUrl("  https://github.com/Sriram-Dee  ")).toBe(
        "https://github.com/Sriram-Dee"
      );
      expect(isValidHttpsUrl("https://tunefor2.com/")).toBe(true);
    });

    it.each([
      "http://verify.skilljar.com/c/k7y6p5tyd9gr",
      "javascript:alert(1)",
      "JAVASCRIPT:alert(1)",
      "  javascript:void(0)",
      "data:text/html,<script>alert(1)</script>",
      "blob:https://updated-portfolio.vercel.app/487bc0c3",
      "vbscript:msgbox(1)",
      "file:///etc/passwd",
      "//evil.com/phish",
      "not a url",
      "https://",
      "",
      null,
      undefined,
      123,
    ])("rejects unsafe or malformed URL: %s", (badUrl) => {
      expect(sanitizeExternalUrl(badUrl)).toBeNull();
      expect(isValidHttpsUrl(badUrl)).toBe(false);
    });
  });

  describe("sanitizeTelHref", () => {
    it("normalizes valid phone numbers into tel: hrefs", () => {
      expect(sanitizeTelHref("+91 8667286277")).toBe("tel:+918667286277");
      expect(sanitizeTelHref("+1 (555) 123-4567")).toBe("tel:+15551234567");
      expect(sanitizeTelHref("9876543210")).toBe("tel:9876543210");
    });

    it.each([
      "",
      "   ",
      "+",
      "12",
      "javascript:alert(1)",
      "tel:javascript:alert(1)",
      "call-me-now",
      null,
      undefined,
    ])("rejects invalid phone input: %s", (badPhone) => {
      expect(sanitizeTelHref(badPhone)).toBeNull();
    });
  });

  describe("sanitizeWhatsAppHref", () => {
    it("normalizes valid phone numbers into https://wa.me/ hrefs", () => {
      expect(sanitizeWhatsAppHref("+91 8667286277")).toBe(
        "https://wa.me/918667286277"
      );
      expect(sanitizeWhatsAppHref("+1 (555) 123-4567")).toBe(
        "https://wa.me/15551234567"
      );
    });

    it.each([
      "",
      "12345",
      "+1234567890123456789",
      "javascript:alert(1)",
      null,
      undefined,
    ])("rejects invalid WhatsApp phone input: %s", (badPhone) => {
      expect(sanitizeWhatsAppHref(badPhone)).toBeNull();
    });
  });

  describe("sanitizeMailtoHref", () => {
    it("returns mailto: href for valid email and rejects header injection", () => {
      expect(sanitizeMailtoHref("sriram@example.com")).toBe(
        "mailto:sriram@example.com"
      );
      expect(sanitizeMailtoHref("bad\r\nBcc:evil@x.com")).toBeNull();
      expect(sanitizeMailtoHref("not-an-email")).toBeNull();
    });
  });
});

describe("safeText (renderSafeLines)", () => {
  it("renders multi-line text and • bullets cleanly without dangerouslySetInnerHTML", () => {
    const input =
      "Led MERN platform redesign.\n• Cut load time by 45%\n• Added automated tests";
    const { container } = render(<div>{renderSafeLines(input)}</div>);

    expect(screen.getByText("Led MERN platform redesign.")).toBeInTheDocument();
    expect(screen.getByText("Cut load time by 45%")).toBeInTheDocument();
    expect(screen.getByText("Added automated tests")).toBeInTheDocument();
    expect(container.textContent).toContain("•");
    expect(container.querySelectorAll("li")).toHaveLength(2);
  });

  it("renders HTML/script tags as escaped plain text without script injection", () => {
    const xss =
      'Summary\n• <script>alert("xss")</script>\n<img src=x onerror=alert(1) />';
    const { container } = render(<div>{renderSafeLines(xss)}</div>);

    expect(container.querySelector("script")).toBeNull();
    expect(container.querySelector("img")).toBeNull();
    expect(
      screen.getByText('<script>alert("xss")</script>')
    ).toBeInTheDocument();
    expect(
      screen.getByText("<img src=x onerror=alert(1) />")
    ).toBeInTheDocument();
  });

  it("returns null for empty, null, or non-string input", () => {
    expect(renderSafeLines("")).toBeNull();
    expect(renderSafeLines("   \n  ")).toBeNull();
    expect(renderSafeLines(null)).toBeNull();
    expect(renderSafeLines(undefined)).toBeNull();
  });
});

describe("optimizeImage & buildCloudinarySrcSet", () => {
  const cloudinaryUrl =
    "https://res.cloudinary.com/demo/image/upload/v1700000000/portfolio/hero.png";

  it("injects f_auto,q_auto,w_<width>,c_limit for res.cloudinary.com URLs", () => {
    expect(optimizeImage(cloudinaryUrl, { width: 800 })).toBe(
      "https://res.cloudinary.com/demo/image/upload/f_auto,q_auto,w_800,c_limit/v1700000000/portfolio/hero.png"
    );
    expect(optimizeImage(cloudinaryUrl)).toBe(
      "https://res.cloudinary.com/demo/image/upload/f_auto,q_auto,c_limit/v1700000000/portfolio/hero.png"
    );
  });

  it("passes safe non-Cloudinary https URLs cleanly without altering them", () => {
    const externalHttps = "https://images.example.com/college-logo.png";
    expect(optimizeImage(externalHttps, { width: 400 })).toBe(externalHttps);
  });

  it("does not treat a spoofed cloudinary substring in path as Cloudinary", () => {
    const spoofed =
      "https://evil.example.com/res.cloudinary.com/image/upload/v1/a.png";
    expect(optimizeImage(spoofed, { width: 400 })).toBe(spoofed);
  });

  it.each([
    "blob:https://updated-portfolio-nine-self.vercel.app/487bc0c3-8edd-4262-a9c0-b5fbfe603388",
    "javascript:alert(1)",
    "data:image/svg+xml,<svg onload=alert(1)/>",
    "http://res.cloudinary.com/demo/image/upload/sample.jpg",
    "not-a-url",
    "",
    null,
    undefined,
  ])("rejects unsafe or invalid image URL: %s", (badUrl) => {
    expect(optimizeImage(badUrl, { width: 800 })).toBe("");
    expect(buildCloudinarySrcSet(badUrl, [400, 800])).toBe("");
  });

  it("builds responsive srcset for Cloudinary URLs and empty string for non-Cloudinary", () => {
    expect(buildCloudinarySrcSet(cloudinaryUrl, [400, 800])).toBe(
      "https://res.cloudinary.com/demo/image/upload/f_auto,q_auto,w_400,c_limit/v1700000000/portfolio/hero.png 400w, " +
        "https://res.cloudinary.com/demo/image/upload/f_auto,q_auto,w_800,c_limit/v1700000000/portfolio/hero.png 800w"
    );
    expect(
      buildCloudinarySrcSet("https://example.com/logo.png", [400, 800])
    ).toBe("");
  });
});

describe("experienceDates", () => {
  describe("parseExperiencePeriod", () => {
    it("parses month-year ranges, Present/Current, and year-only ranges", () => {
      const janToAug = parseExperiencePeriod("Jan 2023 - Aug 2023");
      expect(janToAug.startDate.getUTCFullYear()).toBe(2023);
      expect(janToAug.startDate.getUTCMonth()).toBe(0);
      expect(janToAug.endDate.getUTCFullYear()).toBe(2023);
      expect(janToAug.endDate.getUTCMonth()).toBe(7);
      expect(janToAug.isPresent).toBe(false);

      const marToPresent = parseExperiencePeriod("March 2024 – Present");
      expect(marToPresent.startDate.getUTCFullYear()).toBe(2024);
      expect(marToPresent.startDate.getUTCMonth()).toBe(2);
      expect(marToPresent.isPresent).toBe(true);
      expect(marToPresent.endDate).toBeNull();

      const yearRange = parseExperiencePeriod("2022 - 2024");
      expect(yearRange.startDate.getUTCFullYear()).toBe(2022);
      expect(yearRange.startDate.getUTCMonth()).toBe(0);
      expect(yearRange.endDate.getUTCFullYear()).toBe(2024);
      expect(yearRange.isPresent).toBe(false);

      const currentRole = parseExperiencePeriod("Sep 2024 - Current");
      expect(currentRole.isPresent).toBe(true);
      expect(currentRole.startDate.getUTCMonth()).toBe(8);
    });
  });

  describe("computeYearsOfExperience", () => {
    it("computes N+ years from earliest enabled entry start date", () => {
      const entries = [
        { role: "Junior SWE", period: "March 2024 – Present", enabled: true },
        { role: "Trainee", period: "Jan 2023 - Aug 2023" }, // missing enabled => true
        { role: "Old Internship", period: "2019 - 2020", enabled: false },
      ];

      expect(
        computeYearsOfExperience(entries, new Date("2026-12-13T00:00:00Z"))
      ).toBe("3+ years");
      expect(
        computeYearsOfExperience(entries, new Date("2025-12-01T00:00:00Z"))
      ).toBe("2+ years");
    });

    it("returns null safely when all entries are disabled or unparseable", () => {
      expect(
        computeYearsOfExperience(
          [{ role: "Disabled", period: "2020 - 2021", enabled: false }],
          new Date("2026-12-13T00:00:00Z")
        )
      ).toBeNull();
      expect(
        computeYearsOfExperience(
          [{ role: "Unknown", period: "TBD", enabled: true }],
          new Date("2026-12-13T00:00:00Z")
        )
      ).toBeNull();
      expect(computeYearsOfExperience([], new Date())).toBeNull();
    });
  });

  describe("sortExperienceNewestFirst", () => {
    it("filters disabled entries and sorts Present/Current first, then latest end/start date", () => {
      const input = [
        { id: "old", period: "Jan 2021 - Dec 2021", enabled: true },
        { id: "hidden", period: "Jan 2026 - Present", enabled: false },
        { id: "mid", period: "Jan 2023 - Aug 2023" },
        { id: "current-older", period: "Jan 2022 - Current", enabled: true },
        { id: "current-newer", period: "March 2024 – Present", enabled: true },
        { id: "recent-ended", period: "2022 - 2024", enabled: true },
      ];

      const sorted = sortExperienceNewestFirst(input);
      expect(sorted.map((item) => item.id)).toEqual([
        "current-newer",
        "current-older",
        "recent-ended",
        "mid",
        "old",
      ]);
      // Does not mutate input
      expect(input[0].id).toBe("old");
    });
  });
});
