import { expect, test } from "vite-plus/test";
import { render } from "vitest-browser-svelte";
import axe from "axe-core";
import FoundationView from "@stayfinder/views/foundation";
import { foundationViewSchema } from "@stayfinder/contracts/view";

test("axe checks the real Bits UI dialog and detects a deliberate violation", async () => {
  const screen = await render(FoundationView, {
    model: foundationViewSchema.parse({ title: "Accessibility qualification" }),
  });
  await screen.getByRole("button", { name: "Open details" }).click();
  const dialog = screen.getByRole("dialog").query();
  if (!dialog) throw new Error("Dialog was not mounted");
  const result = await axe.run(dialog);
  expect(result.violations.map((violation) => violation.id)).toEqual([]);
  const unnamed = document.createElement("button");
  dialog.append(unnamed);
  try {
    const broken = await axe.run(dialog, { runOnly: ["button-name"] });
    expect(broken.violations.map((violation) => violation.id)).toContain("button-name");
  } finally {
    unnamed.remove();
  }
  await screen.getByRole("button", { name: "Close details" }).click();
});
