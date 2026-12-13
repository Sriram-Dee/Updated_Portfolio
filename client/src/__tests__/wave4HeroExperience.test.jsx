import { act, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import Hero from "@/sections/Hero";
import Experience from "@/sections/Experience";
import { PhoneOnCable } from "@/interactions/PhoneOnCable";
import * as choreography from "@/descent/descentRegistry";
import { CHARACTER_PHONE_ANCHOR } from "@/descent/characterContract";

describe("Wave 4: Hero (SC-02), Phone Hero Detach (IN-02) & Experience (SC-08)", () => {
  describe("SC-02: Hero section", () => {
    it("renders Archivo Black h1, default tagline fallback, optimized avatar, safe social links, and HeroCharacterSlot with PhoneOnCable", () => {
      const { container } = render(
        <Hero
          headingId="hero-heading"
          profile={{
            name: "Sriram R",
            title: "Junior Fullstack Developer",
            avatar:
              "https://res.cloudinary.com/demo/image/upload/v1/avatar.png",
            github: "https://github.com/Sriram-Dee",
            linkedin: "https://linkedin.com/in/sriram",
            twitter: "javascript:alert(1)",
            location: "Cuddalore, India",
          }}
        />,
      );

      const h1 = screen.getByRole("heading", { level: 1, name: "Sriram R" });
      expect(h1).toHaveAttribute("id", "hero-heading");
      expect(h1.className).toContain("font-display");

      expect(
        screen.getByText("I build MERN apps and AI-assisted tools."),
      ).toBeInTheDocument();

      const avatar = screen.getByRole("img", { name: "Sriram R portrait" });
      expect(avatar).toHaveAttribute("width", "96");
      expect(avatar).toHaveAttribute("height", "96");
      expect(avatar.getAttribute("src")).toContain("f_auto,q_auto");

      const ghLink = screen.getByRole("link", { name: /github profile/i });
      expect(ghLink).toHaveAttribute("rel", "noopener noreferrer");
      expect(
        screen.queryByRole("link", { name: /twitter profile/i }),
      ).toBeNull();

      expect(container.innerHTML).not.toContain("/noise.svg");
      expect(container.innerHTML).not.toContain("ext-transparent");

      const anchor = container.querySelector('[data-phone-anchor="true"]');
      expect(anchor).not.toBeNull();
      expect(anchor.style.left).toBe(`${CHARACTER_PHONE_ANCHOR.xPct}%`);
      expect(anchor.style.top).toBe(`${CHARACTER_PHONE_ANCHOR.yPct}%`);

      expect(screen.getByTestId("phone-hit-target")).toHaveAttribute(
        "aria-label",
        expect.stringContaining("SR"),
      );
    });

    it("renders custom profile.tagline when provided", () => {
      render(
        <Hero
          profile={{
            name: "Sriram R",
            tagline: "Shipping clean full-stack systems.",
          }}
        />,
      );
      expect(
        screen.getByText("Shipping clean full-stack systems."),
      ).toBeInTheDocument();
    });
  });

  describe("IN-02: PhoneOnCable Hero detach visibility", () => {
    it("marks detached and stops active physics loop when hero seated pose hides", () => {
      let detachCallback = null;
      const subSpy = vi
        .spyOn(choreography, "subscribeHeroSeatedVisibility")
        .mockImplementation((cb) => {
          detachCallback = cb;
          cb({ visible: true, opacity: 1 });
          return () => {
            detachCallback = null;
          };
        });

      const cancelSpy = vi.spyOn(window, "cancelAnimationFrame");

      render(<PhoneOnCable profileName="Sriram R" heroDetachControlled />);
      const wrapper = screen.getByTestId("phone-on-cable-wrapper");
      expect(wrapper).toHaveAttribute("data-hero-detached", "false");

      // Nudge with keyboard to start rAF loop, then detach hero
      const hitTarget = screen.getByTestId("phone-hit-target");
      hitTarget.dispatchEvent(
        new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true }),
      );

      act(() => {
        detachCallback?.({ visible: false, opacity: 0 });
      });

      expect(wrapper).toHaveAttribute("data-hero-detached", "true");
      expect(cancelSpy).toHaveBeenCalled();

      subSpy.mockRestore();
      cancelSpy.mockRestore();
    });
  });

  describe("SC-08: Experience section", () => {
    it("computes stops dynamically from enabled entries (missing enabled = true) newest-first with SVG data path", () => {
      const { container } = render(
        <Experience
          headingId="experience-heading"
          experience={[
            {
              id: "exp-old",
              role: "Developer Trainee",
              company: "Start Co",
              period: "Jan 2023 - Aug 2023",
              description: "Built tools\n• API work",
            },
            {
              id: "exp-hidden",
              role: "Hidden Role",
              company: "Secret Co",
              period: "2022 - 2023",
              enabled: false,
            },
            {
              id: "exp-now",
              role: "Junior Software Engineer",
              company: "Current Co",
              period: "March 2024 – Present",
              technologies: ["React", "Node.js"],
              enabled: true,
            },
          ]}
        />,
      );

      expect(
        screen.getByRole("heading", { level: 2, name: "Experience" }),
      ).toHaveAttribute("id", "experience-heading");

      const stops = container.querySelectorAll("[data-experience-stop]");
      expect(stops).toHaveLength(2);
      expect(stops[0]).toHaveTextContent("Junior Software Engineer");
      expect(stops[1]).toHaveTextContent("Developer Trainee");
      expect(screen.queryByText("Hidden Role")).toBeNull();

      expect(
        container.querySelector('[data-experience-path="true"]'),
      ).not.toBeNull();
      expect(screen.getByText("API work")).toBeInTheDocument();
      expect(screen.getByText("React")).toBeInTheDocument();
    });

    it("renders empty state when no enabled entries exist", () => {
      render(
        <Experience
          experience={[
            { id: "e1", role: "Disabled", company: "X", period: "2023", enabled: false },
          ]}
        />,
      );
      expect(
        screen.getByText(/experience entries will appear here/i),
      ).toBeInTheDocument();
    });
  });
});
