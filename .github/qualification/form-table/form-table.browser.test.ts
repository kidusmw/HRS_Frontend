import { expect, test, vi } from "vite-plus/test";
import { render } from "vitest-browser-svelte";
import FormProbe from "@stayfinder/views/form-probe";
import TableProbe from "@stayfinder/views/table-probe";

test("portable form validates and submits through a host callback", async () => {
  const onAccepted = vi.fn<(name: string) => void>();
  const screen = await render(FormProbe, { onAccepted });
  await screen.getByRole("textbox", { name: "Guest name" }).fill("Al");
  await screen.getByRole("button", { name: "Accept name" }).click();
  await expect
    .poll(() => screen.getByRole("alert").query()?.textContent)
    .toContain("Name is too short");
  expect(onAccepted).not.toHaveBeenCalled();
  await screen.getByRole("textbox", { name: "Guest name" }).fill("Alice");
  await screen.getByRole("button", { name: "Accept name" }).click();
  await expect.poll(() => onAccepted.mock.calls).toEqual([["Alice"]]);
});

test("portable table sorts, filters and tracks Svelte data changes", async () => {
  const screen = await render(TableProbe);
  const rows = () =>
    Array.from(screen.getByRole("table").query()?.querySelectorAll("tbody td") ?? []).map(
      (cell) => cell.textContent,
    );
  expect(rows()).toEqual(["Zara", "Ada", "Mira"]);
  await screen.getByRole("button", { name: "Sort ascending" }).click();
  await expect.poll(rows).toEqual(["Ada", "Mira", "Zara"]);
  await screen.getByRole("textbox", { name: "Filter guests" }).fill("ra");
  await expect.poll(rows).toEqual(["Mira", "Zara"]);
  await screen.getByRole("button", { name: "Add row" }).click();
  await expect.poll(rows).toEqual(["Amara", "Mira", "Zara"]);
});
