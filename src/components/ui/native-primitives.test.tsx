import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vite-plus/test";
import { Separator } from "./separator";
import { Skeleton } from "./skeleton";

describe("native primitive public contracts", () => {
  it("preserves skeleton markup, custom classes, and attributes", () => {
    render(<Skeleton data-testid="loading" className="h-4 w-24" aria-label="Loading" />);
    const element = screen.getByTestId("loading");
    expect(element.tagName).toBe("DIV");
    expect(element.getAttribute("data-slot")).toBe("skeleton");
    expect(element.getAttribute("aria-label")).toBe("Loading");
    expect(element.classList.contains("h-4")).toBe(true);
    expect(element.classList.contains("w-24")).toBe(true);
  });

  it("preserves the default decorative horizontal separator", () => {
    render(<Separator data-testid="divider" />);
    const element = screen.getByTestId("divider");
    expect(element.getAttribute("role")).toBe("none");
    expect(element.getAttribute("data-orientation")).toBe("horizontal");
    expect(element.getAttribute("data-slot")).toBe("separator");
  });

  it("preserves the accessible vertical separator and caller overrides", () => {
    render(<Separator orientation="vertical" decorative={false} className="h-6 w-2" />);
    const element = screen.getByRole("separator");
    expect(element.getAttribute("aria-orientation")).toBe("vertical");
    expect(element.getAttribute("data-orientation")).toBe("vertical");
    expect(element.classList.contains("h-6")).toBe(true);
    expect(element.classList.contains("w-2")).toBe(true);
  });
});
