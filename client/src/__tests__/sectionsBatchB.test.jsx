import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ThemeProvider } from "../theme/ThemeProvider";
import Education from "../sections/Education";
import Honors from "../sections/Honors";
import Contact from "../sections/Contact";
import Footer from "../sections/Footer";

vi.mock("@/interactions/CharacterRunner", () => ({
  default: function MockCharacterRunner() {
    return <div data-testid="character-runner-slot">Sriram Runner Game</div>;
  },
}));

describe("Education section (SC-09)", () => {
  const sampleEducation = [
    {
      id: "edu-1",
      degree: "Master of Computer Applications",
      institution: "Madras University",
      location: "Chennai, India",
      period: "2025 - Present",
      grade: "9.1 CGPA",
      description: "Focused on software systems.\n• Distributed computing\n• <script>alert(1)</script>",
      logo: "https://res.cloudinary.com/dkqmcnyvo/image/upload/v1764417295/portfolio/mo3y7zwtmgxnhwwy2beh.jpg",
      enabled: true,
    },
    {
      id: "edu-2",
      degree: "Bachelor of Commerce",
      institution: "St. Joseph's College",
      location: "Cuddalore, India",
      period: "2017 - 2020",
      grade: "",
      description: "Core commerce coursework.",
      logo: "blob:https://example.com/broken-logo",
    },
    {
      id: "edu-3",
      degree: "Hidden Diploma",
      institution: "Disabled Institute",
      period: "2016 - 2017",
      enabled: false,
    },
  ];

  it("returns null when settings.showEducation is false or omitted", () => {
    const { container: c1 } = render(
      <Education education={sampleEducation} settings={{ showEducation: false }} />
    );
    expect(c1.firstChild).toBeNull();

    const { container: c2 } = render(
      <Education education={sampleEducation} settings={{}} />
    );
    expect(c2.firstChild).toBeNull();
  });

  it("renders enabled education cards, optimized logo, fallback icon, and safe description without outer <section>", () => {
    const { container } = render(
      <Education
        education={sampleEducation}
        settings={{ showEducation: true }}
        headingId="education-heading"
      />
    );

    expect(container.querySelector("section")).toBeNull();

    const heading = screen.getByRole("heading", { level: 2, name: /education/i });
    expect(heading).toHaveAttribute("id", "education-heading");

    expect(screen.getByText("Master of Computer Applications")).toBeInTheDocument();
    expect(screen.getByText("Bachelor of Commerce")).toBeInTheDocument();
    expect(screen.queryByText("Hidden Diploma")).not.toBeInTheDocument();

    expect(screen.getByText("9.1 CGPA")).toBeInTheDocument();
    expect(screen.getByText("Chennai, India")).toBeInTheDocument();
    expect(screen.getByText("Distributed computing")).toBeInTheDocument();
    expect(screen.getByText("<script>alert(1)</script>")).toBeInTheDocument();
    expect(container.querySelector("script")).toBeNull();

    const logoImg = screen.getByRole("img", { name: "Madras University logo" });
    expect(logoImg).toHaveAttribute(
      "src",
      expect.stringContaining("/upload/f_auto,q_auto,")
    );
    expect(logoImg).toHaveAttribute("width");
    expect(logoImg).toHaveAttribute("height");
    expect(logoImg).toHaveAttribute("loading", "lazy");

    // blob: logo must be suppressed (no broken image element rendered for St. Joseph's College)
    expect(
      screen.queryByRole("img", { name: "St. Joseph's College logo" })
    ).not.toBeInTheDocument();
  });
});

describe("Honors section (SC-09)", () => {
  const sampleAchievements = [
    {
      id: "ach-award",
      type: "award",
      name: "Rising Star Award",
      issuer: "Hema's Enterprise Pvt Ltd",
      date: "2025-03-16",
      description: "Outstanding delivery.\n• Zero downtime launch",
      image: "https://res.cloudinary.com/dkqmcnyvo/image/upload/v1764419825/portfolio/p9bh0dmiovtbesf18m8n.jpg",
      link: "https://verify.example.com/award/123",
      enabled: true,
    },
    {
      id: "ach-cert-explicit",
      type: "certification",
      name: "Frontend Development",
      issuer: "Login-360",
      date: "2024-02-16",
      description: "",
      image: "https://res.cloudinary.com/dkqmcnyvo/image/upload/v1788009781/portfolio/sw499t3saidge7r3tdxv.jpg",
      link: "http://verify.skilljar.com/c/insecure",
      enabled: true,
    },
    {
      id: "ach-cert-default-type",
      name: "Claude Code in Action",
      issuer: "Anthropic Education",
      date: "2026-02-15",
      image: "blob:https://example.com/bad-cert-img",
      link: "javascript:alert(1)",
    },
    {
      id: "ach-disabled",
      type: "award",
      name: "Disabled Achievement",
      issuer: "Hidden Org",
      enabled: false,
    },
  ];

  it("uses only achievements, ignores legacy awards/certifications arrays, and splits Awards vs Certifications", () => {
    const legacyData = {
      awards: ["Legacy Award Should Never Show"],
      certifications: ["Legacy Cert Should Never Show"],
      achievements: sampleAchievements,
    };

    const { container } = render(
      <Honors
        achievements={sampleAchievements}
        data={legacyData}
        headingId="honors-heading"
      />
    );

    expect(container.querySelector("section")).toBeNull();
    const mainHeading = screen.getByRole("heading", {
      level: 2,
      name: /honors/i,
    });
    expect(mainHeading).toHaveAttribute("id", "honors-heading");

    expect(
      screen.queryByText("Legacy Award Should Never Show")
    ).not.toBeInTheDocument();
    expect(
      screen.queryByText("Legacy Cert Should Never Show")
    ).not.toBeInTheDocument();
    expect(screen.queryByText("Disabled Achievement")).not.toBeInTheDocument();

    const awardsHeading = screen.getByRole("heading", { level: 3, name: /^awards$/i });
    const certsHeading = screen.getByRole("heading", {
      level: 3,
      name: /^certifications$/i,
    });

    const awardsGroup = awardsHeading.closest("[data-group='awards']");
    const certsGroup = certsHeading.closest("[data-group='certifications']");

    expect(within(awardsGroup).getByText("Rising Star Award")).toBeInTheDocument();
    expect(
      within(certsGroup).getByText("Frontend Development")
    ).toBeInTheDocument();
    expect(
      within(certsGroup).getByText("Claude Code in Action")
    ).toBeInTheDocument();

    expect(screen.getByText("Zero downtime launch")).toBeInTheDocument();
  });

  it("renders Verify link only for valid https: URLs with rel=noopener noreferrer", () => {
    render(
      <Honors achievements={sampleAchievements} headingId="honors-heading" />
    );

    const verifyLinks = screen.getAllByRole("link", { name: /verify/i });
    expect(verifyLinks).toHaveLength(1);
    expect(verifyLinks[0]).toHaveAttribute(
      "href",
      "https://verify.example.com/award/123"
    );
    expect(verifyLinks[0]).toHaveAttribute("target", "_blank");
    expect(verifyLinks[0]).toHaveAttribute("rel", "noopener noreferrer");
  });

  it("opens accessible lightbox modal on thumbnail click, closes on Escape, and returns focus", async () => {
    render(
      <Honors achievements={sampleAchievements} headingId="honors-heading" />
    );

    const triggerButton = screen.getByRole("button", {
      name: /rising star award/i,
    });
    triggerButton.focus();
    fireEvent.click(triggerButton);

    const dialog = screen.getByRole("dialog");
    expect(dialog).toHaveAttribute("aria-modal", "true");
    expect(within(dialog).getByText("Rising Star Award")).toBeInTheDocument();

    const closeBtn = within(dialog).getByRole("button", { name: /close/i });
    await waitFor(() => {
      expect(document.activeElement).toBe(closeBtn);
    });

    fireEvent.keyDown(document, { key: "Escape" });

    await waitFor(() => {
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    });
    expect(document.activeElement).toBe(triggerButton);
  });
});

describe("Contact section (SC-10)", () => {
  const originalFetch = globalThis.fetch;

  beforeEach(() => {
    globalThis.fetch = vi.fn();
  });

  afterEach(() => {
    globalThis.fetch = originalFetch;
    vi.restoreAllMocks();
  });

  const baseProfile = {
    name: "Sriram R",
    email: "sriram@example.com",
    phone: "+91 8667286277",
    hasPhone: true,
    location: "Cuddalore, India",
    github: "https://github.com/Sriram-Dee",
    linkedin: "https://www.linkedin.com/in/sriram-r",
  };

  it("renders metadata, Call me, and WhatsApp links without exposing phone digits in text or aria-label", () => {
    const { container } = render(
      <Contact profile={baseProfile} headingId="contact-heading" />
    );

    expect(container.querySelector("section")).toBeNull();
    expect(
      screen.getByRole("heading", { level: 2, name: /get in touch/i })
    ).toHaveAttribute("id", "contact-heading");

    const emailLink = screen.getByRole("link", { name: /sriram@example\.com/i });
    expect(emailLink).toHaveAttribute("href", "mailto:sriram@example.com");

    expect(screen.getByText("Cuddalore, India")).toBeInTheDocument();

    const githubLink = screen.getByRole("link", { name: /github/i });
    expect(githubLink).toHaveAttribute("href", "https://github.com/Sriram-Dee");
    expect(githubLink).toHaveAttribute("rel", "noopener noreferrer");

    const linkedinLink = screen.getByRole("link", { name: /linkedin/i });
    expect(linkedinLink).toHaveAttribute(
      "href",
      "https://www.linkedin.com/in/sriram-r"
    );
    expect(linkedinLink).toHaveAttribute("rel", "noopener noreferrer");

    // Phone privacy: digits MUST NOT appear in visible text or aria-label
    expect(container.textContent).not.toContain("8667286277");
    expect(container.textContent).not.toContain("+91");

    const whatsappLink = screen.getByRole("link", { name: "Chat on WhatsApp" });
    expect(whatsappLink).toHaveAttribute("href", "https://wa.me/918667286277");
    expect(whatsappLink).toHaveAttribute("target", "_blank");
    expect(whatsappLink).toHaveAttribute("rel", "noopener noreferrer");
    expect(whatsappLink.getAttribute("aria-label") || "").not.toContain("8667286277");

    const callLink = screen.getByRole("link", { name: "Call me" });
    expect(callLink).toHaveAttribute("href", "tel:+918667286277");
    expect(callLink.getAttribute("aria-label") || "").not.toContain("8667286277");
  });

  it("falls back to /api/contact/call and /api/contact/whatsapp when hasPhone is true and phone is omitted", () => {
    render(
      <Contact
        profile={{
          ...baseProfile,
          phone: undefined,
          hasPhone: true,
        }}
        headingId="contact-heading"
      />
    );

    const whatsappLink = screen.getByRole("link", { name: "Chat on WhatsApp" });
    expect(whatsappLink).toHaveAttribute("href", "/api/contact/whatsapp");
    expect(whatsappLink).toHaveAttribute("rel", "noopener noreferrer");

    const callLink = screen.getByRole("link", { name: "Call me" });
    expect(callLink).toHaveAttribute("href", "/api/contact/call");
  });

  it("includes hidden honeypot field, validates input, prevents duplicate submit, and announces status via aria-live", async () => {
    let resolveFetch;
    globalThis.fetch.mockImplementation(
      () =>
        new Promise((resolve) => {
          resolveFetch = resolve;
        })
    );

    const { container } = render(
      <Contact profile={baseProfile} headingId="contact-heading" />
    );

    const honeypot = container.querySelector('input[name="website"]');
    expect(honeypot).toBeInTheDocument();
    expect(honeypot).toHaveAttribute("tabindex", "-1");
    expect(honeypot).toHaveAttribute("autocomplete", "off");
    expect(honeypot).toHaveAttribute("aria-hidden", "true");

    const submitBtn = screen.getByRole("button", { name: /send message/i });
    const statusRegion = screen.getByRole("status");
    expect(statusRegion).toHaveAttribute("aria-live", "polite");

    // Empty submit triggers client validation without fetch
    fireEvent.click(submitBtn);
    expect(globalThis.fetch).not.toHaveBeenCalled();
    expect(statusRegion.textContent).toMatch(/please fill/i);

    fireEvent.change(screen.getByLabelText(/name/i), {
      target: { value: "Jane Doe" },
    });
    fireEvent.change(screen.getByLabelText(/email/i), {
      target: { value: "jane@example.com" },
    });
    fireEvent.change(screen.getByLabelText(/message/i), {
      target: { value: "Hello there!" },
    });

    fireEvent.click(submitBtn);
    expect(globalThis.fetch).toHaveBeenCalledTimes(1);
    expect(globalThis.fetch).toHaveBeenCalledWith(
      "/api/contact",
      expect.objectContaining({
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: "Jane Doe",
          email: "jane@example.com",
          message: "Hello there!",
          website: "",
        }),
      })
    );

    expect(submitBtn).toBeDisabled();

    resolveFetch({
      ok: true,
      json: async () => ({ success: true, message: "Message sent successfully" }),
    });

    await waitFor(() => {
      expect(statusRegion.textContent).toMatch(/message sent successfully/i);
    });
    expect(submitBtn).not.toBeDisabled();
    expect(screen.getByLabelText(/name/i)).toHaveValue("");

    // Server error path announces error inside aria-live region
    globalThis.fetch.mockResolvedValueOnce({
      ok: false,
      json: async () => ({ error: "Too many contact requests." }),
    });

    fireEvent.change(screen.getByLabelText(/name/i), {
      target: { value: "Jane Doe" },
    });
    fireEvent.change(screen.getByLabelText(/email/i), {
      target: { value: "jane@example.com" },
    });
    fireEvent.change(screen.getByLabelText(/message/i), {
      target: { value: "Second message" },
    });
    fireEvent.click(submitBtn);

    await waitFor(() => {
      expect(statusRegion.textContent).toMatch(/too many contact requests/i);
    });
  });
});

describe("Footer section (SC-11)", () => {
  const profile = {
    name: "Sriram R",
    github: "https://github.com/Sriram-Dee",
    linkedin: "https://www.linkedin.com/in/sriram-r",
    other_portfolio: "https://legacy-should-not-render.example.com",
  };

  const links = {
    website_1: "https://tms.digifox.studio/",
    website_2: "https://tunefor2.com/",
    other_portfolio: "https://your-v1-portfolio.com",
  };

  it("renders inner <div> when embedded, social links without other_portfolio, copyright, theme toggle, and lazy CharacterRunner", async () => {
    const { container } = render(
      <ThemeProvider initialMode="dark">
        <Footer profile={profile} links={links} embedded />
      </ThemeProvider>
    );

    expect(container.querySelector("footer")).toBeNull();

    expect(screen.queryByText(/live sites/i)).toBeNull();
    expect(screen.getByRole("link", { name: /github/i })).toHaveAttribute(
      "href",
      "https://github.com/Sriram-Dee"
    );
    expect(screen.getByRole("link", { name: /linkedin/i })).toHaveAttribute(
      "href",
      "https://www.linkedin.com/in/sriram-r"
    );

    expect(
      container.innerHTML.includes("your-v1-portfolio.com")
    ).toBe(false);
    expect(
      container.innerHTML.includes("legacy-should-not-render")
    ).toBe(false);

    const currentYear = String(new Date().getFullYear());
    expect(screen.getByText(new RegExp(`${currentYear}.*Sriram R`))).toBeInTheDocument();

    const toggleBtn = screen.getByRole("button", { name: /switch to light mode/i });
    expect(toggleBtn.className).toContain("min-h-[44px]");
    expect(toggleBtn.className).toContain("min-w-[44px]");
    expect(document.documentElement.dataset.theme).toBe("dark");

    fireEvent.click(toggleBtn);
    expect(document.documentElement.dataset.theme).toBe("light");

    await waitFor(() => {
      expect(screen.getByTestId("character-runner-slot")).toBeInTheDocument();
    });
  });

  it("renders <footer> landmark when embedded is false", async () => {
    const { container } = render(
      <ThemeProvider initialMode="light">
        <Footer profile={profile} links={links} />
      </ThemeProvider>
    );

    expect(container.querySelector("footer")).toBeInTheDocument();
    await waitFor(() => {
      expect(screen.getByTestId("character-runner-slot")).toBeInTheDocument();
    });
  });
});
