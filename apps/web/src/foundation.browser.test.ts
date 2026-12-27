import "vite-plus/test/browser";
import { expect, test } from "vite-plus/test";
import { render } from "vitest-browser-svelte";
import FoundationView from "@stayfinder/views/foundation";
import { foundationViewSchema } from "@stayfinder/contracts/view";

test("portable view and Bits UI dialog render in the actual Kit browser setup", async () => {
  const screen = await render(FoundationView, {
    model: foundationViewSchema.parse({ title: "Qualification view" }),
  });
  await expect.element(screen.getByRole("heading", { name: "Qualification view" })).toBeVisible();
  await screen.getByRole("button", { name: "Open details" }).click();
  await expect.element(screen.getByRole("dialog")).toBeVisible();
  await screen.getByRole("button", { name: "Close details" }).click();
  await expect.element(screen.getByRole("dialog")).not.toBeInTheDocument();
});

test("invalid portable view contract is rejected", () => {
  expect(foundationViewSchema.safeParse({ title: "" }).success).toBe(false);
});
