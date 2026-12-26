import { createRef } from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vite-plus/test";
import { Button, buttonVariants } from "./button";
import { Input } from "./input";
import { Textarea } from "./textarea";

describe("native form primitive contracts", () => {
  it("preserves button variants, size options, and the exported helper", () => {
    expect(buttonVariants()).toBe(buttonVariants({ variant: "default", size: "default" }));
    expect(buttonVariants({ variant: "outline" })).not.toBe(buttonVariants());
    expect(buttonVariants({ size: "icon-sm" })).not.toBe(buttonVariants({ size: "icon-lg" }));
    render(
      <Button className="w-full" type="submit">
        Save
      </Button>,
    );
    const button = screen.getByRole("button", { name: "Save" });
    expect(button.getAttribute("type")).toBe("submit");
    expect(button.getAttribute("data-slot")).toBe("button");
    expect(button.classList.contains("w-full")).toBe(true);
  });

  it("preserves asChild link semantics and click forwarding", () => {
    const click = vi.fn();
    render(
      <Button asChild variant="link">
        <a href="#details" onClick={click}>
          Details
        </a>
      </Button>,
    );
    const link = screen.getByRole("link", { name: "Details" });
    fireEvent.click(link);
    expect(click).toHaveBeenCalledOnce();
    expect(link.getAttribute("data-slot")).toBe("button");
  });

  it("preserves disabled behavior and button refs", () => {
    const click = vi.fn();
    const ref = createRef<HTMLButtonElement>();
    render(
      <Button disabled onClick={click} ref={ref}>
        Disabled
      </Button>,
    );
    const button = screen.getByRole("button");
    expect(ref.current).toBe(button);
    expect((button as HTMLButtonElement).disabled).toBe(true);
    fireEvent.click(button);
    expect(click).not.toHaveBeenCalled();
  });

  it("preserves input attributes, ref, value, and change events", () => {
    const change = vi.fn();
    const ref = createRef<HTMLInputElement>();
    render(
      <Input
        aria-label="Email"
        type="email"
        aria-invalid="true"
        className="h-12"
        ref={ref}
        onChange={change}
      />,
    );
    const input = screen.getByRole("textbox") as HTMLInputElement;
    expect(ref.current).toBe(input);
    expect(input.type).toBe("email");
    expect(input.getAttribute("aria-invalid")).toBe("true");
    expect(input.getAttribute("data-slot")).toBe("input");
    expect(input.classList.contains("h-12")).toBe(true);
    fireEvent.change(input, { target: { value: "guest@example.test" } });
    expect(input.value).toBe("guest@example.test");
    expect(change).toHaveBeenCalledOnce();
  });

  it("preserves textarea rows, ref and native disabled behavior", () => {
    const ref = createRef<HTMLTextAreaElement>();
    render(<Textarea aria-label="Notes" rows={4} disabled ref={ref} defaultValue="Notes" />);
    const field = screen.getByRole("textbox") as HTMLTextAreaElement;
    expect(ref.current).toBe(field);
    expect(field.rows).toBe(4);
    expect(field.value).toBe("Notes");
    expect(field.disabled).toBe(true);
    expect(field.getAttribute("data-slot")).toBe("textarea");
  });
});
