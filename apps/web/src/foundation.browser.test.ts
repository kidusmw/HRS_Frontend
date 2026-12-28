import { expect, test } from "vite-plus/test";
import { render } from "vitest-browser-svelte";
import FoundationView from "@stayfinder/views/foundation";
import { foundationViewSchema } from "@stayfinder/contracts/view";

function isVisible(element: Element | null): boolean {
  if (!element?.isConnected) return false;
  const { width, height } = element.getBoundingClientRect();
  return width > 0 && height > 0 && element.checkVisibility({ visibilityProperty: true });
}

test("portable view and Bits UI dialog render in the actual Kit browser setup", async () => {
  const screen = await render(FoundationView, {
    model: foundationViewSchema.parse({ title: "Qualification view" }),
  });
  await expect
    .poll(() => isVisible(screen.getByRole("heading", { name: "Qualification view" }).query()))
    .toBe(true);
  await screen.getByRole("button", { name: "Open details" }).click();
  await expect.poll(() => isVisible(screen.getByRole("dialog").query())).toBe(true);
  await screen.getByRole("button", { name: "Close details" }).click();
  await expect.poll(() => screen.getByRole("dialog").query()).toBeNull();
});

test("invalid portable view contract is rejected", () => {
  expect(foundationViewSchema.safeParse({ title: "" }).success).toBe(false);
});
