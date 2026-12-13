import { render, screen } from "@testing-library/react";

function SmokeBadge({ label }) {
  return <span data-testid="smoke-badge">{label}</span>;
}

describe("Client test runner smoke check", () => {
  it("renders a React 19 component in jsdom with jest-dom matchers", () => {
    render(<SmokeBadge label="vitest-ready" />);
    expect(screen.getByTestId("smoke-badge")).toHaveTextContent("vitest-ready");
  });
});
