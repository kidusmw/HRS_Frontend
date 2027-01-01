import assert from "node:assert/strict";
import { chromium } from "playwright";
const browser = await chromium.launch();
try {
  const page = await browser.newPage();
  /** @type {string[]} */
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  const url = process.argv[2];
  if (!url) throw new Error("Missing server URL");
  await page.goto(url);
  await page.getByRole("heading", { name: "StayFinder foundation" }).waitFor();
  await page.getByRole("button", { name: "Open details" }).click();
  await page.getByRole("dialog").waitFor();
  await page.getByRole("button", { name: "Close details" }).click();
  await page.getByRole("dialog").waitFor({ state: "hidden" });
  await page.getByRole("link", { name: "Foundation route" }).click();
  await page.getByRole("heading", { name: "Foundation route" }).waitFor();
  await page.reload();
  await page.getByRole("heading", { name: "Foundation route" }).waitFor();
  const expected = {
    marketplace: { light: "#126c71", dark: "#86c8cf" },
    partner: { light: "#345fa8", dark: "#94bafa" },
    console: { light: "#6553a5", dark: "#c2b1ff" },
  };
  for (const [experience, themes] of Object.entries(expected)) {
    const experienceSelect = page.getByRole("combobox", {
      name: "Experience preview",
      exact: true,
    });
    await experienceSelect.selectOption(experience);
    for (const [theme, brand] of Object.entries(themes)) {
      await page.getByRole("combobox", { name: "Theme", exact: true }).selectOption(theme);
      await page.waitForFunction(
        ([experience, theme]) =>
          document.documentElement.dataset.experience === experience &&
          document.documentElement.dataset.theme === theme,
        [experience, theme],
      );
      await page.getByRole("button", { name: "Open details" }).click();
      const dialog = page.getByRole("dialog");
      await dialog.waitFor();
      const actualBrand = await dialog.evaluate((el) =>
        getComputedStyle(el).getPropertyValue("--sf-brand").trim(),
      );
      assert.equal(actualBrand, brand);
      await page.getByRole("button", { name: "Close details" }).click();
      await dialog.waitFor({ state: "hidden" });
    }
  }
  await page.reload();
  await page.waitForFunction(() => document.documentElement.dataset.theme === "dark");
  await page.getByRole("link", { name: "Home", exact: true }).click();
  await page.getByRole("heading", { name: "StayFinder foundation" }).waitFor();
  await page.goBack();
  await page.getByRole("heading", { name: "Foundation route" }).waitFor();
  await page.goto(new URL("/foundation/missing-page", url).href);
  await page.getByRole("heading", { name: "Page not found" }).waitFor();
  await page.getByRole("link", { name: "Return to foundation home" }).click();
  await page.getByRole("heading", { name: "StayFinder foundation" }).waitFor();
  if (errors.length) throw new Error(errors.join("\n"));
} finally {
  await browser.close();
}
