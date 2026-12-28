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
  if (errors.length) throw new Error(errors.join("\n"));
} finally {
  await browser.close();
}
