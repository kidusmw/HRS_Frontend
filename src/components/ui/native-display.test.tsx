import { render, screen, fireEvent } from "@testing-library/react";
import { describe, expect, it, vi } from "vite-plus/test";
import { Badge, badgeVariants } from "./badge";
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardAction,
  CardContent,
  CardFooter,
} from "./card";
import { Label } from "./label";

describe("native display primitive contracts", () => {
  it("keeps badge variants, slots and caller classes", () => {
    render(
      <Badge variant="outline" className="bg-red-500" aria-invalid="true">
        Pending
      </Badge>,
    );
    const badge = screen.getByText("Pending");
    expect(badge.getAttribute("data-slot")).toBe("badge");
    expect(badge.getAttribute("aria-invalid")).toBe("true");
    expect(badge.classList.contains("bg-red-500")).toBe(true);
    expect(badgeVariants({ variant: "default" })).not.toBe(badgeVariants({ variant: "outline" }));
    expect(badgeVariants()).toBe(badgeVariants({ variant: "default" }));
  });

  it("preserves badge asChild link and click forwarding", () => {
    const click = vi.fn();
    render(
      <Badge asChild variant="secondary">
        <a href="#details" onClick={click}>
          Details
        </a>
      </Badge>,
    );
    const link = screen.getByRole("link", { name: "Details" });
    expect(link.getAttribute("data-slot")).toBe("badge");
    fireEvent.click(link);
    expect(click).toHaveBeenCalledOnce();
  });

  it("preserves every card slot and caller classes", () => {
    render(
      <Card data-testid="card" className="p-0">
        <CardHeader>
          <CardTitle>Title</CardTitle>
          <CardDescription>Description</CardDescription>
          <CardAction>Action</CardAction>
        </CardHeader>
        <CardContent>Content</CardContent>
        <CardFooter>Footer</CardFooter>
      </Card>,
    );
    const card = screen.getByTestId("card");
    expect(card.classList.contains("p-0")).toBe(true);
    expect(card.getAttribute("data-slot")).toBe("card");
    for (const slot of ["header", "title", "description", "action", "content", "footer"]) {
      expect(card.querySelector('[data-slot="card-' + slot + '"]')).not.toBeNull();
    }
  });

  it("keeps label association and disabled control semantics", () => {
    render(
      <div className="group" data-disabled="true">
        <input id="room" disabled className="peer" />
        <Label htmlFor="room" className="text-xs">
          Room
        </Label>
      </div>,
    );
    const input = screen.getByLabelText("Room") as HTMLInputElement;
    expect(input.disabled).toBe(true);
    const label = screen.getByText("Room");
    expect(label.getAttribute("for")).toBe("room");
    expect(label.getAttribute("data-slot")).toBe("label");
    expect(label.classList.contains("text-xs")).toBe(true);
  });
});
