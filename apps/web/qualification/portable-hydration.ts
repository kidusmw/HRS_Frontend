import assert from "node:assert/strict";
import { svelte } from "@sveltejs/vite-plugin-svelte";
import { chromium } from "playwright";
import { createServer } from "vite";

// Standalone Svelte tooling, not the SvelteKit application or a production SSR host.
const server = await createServer({
  configFile: false,
  plugins: [svelte()],
  appType: "custom",
  ssr: { noExternal: true },
  server: { host: "127.0.0.1", port: 4175, strictPort: true, hmr: false },
});
server.middlewares.use(async (req, res, next) => {
  const url = new URL(req.url ?? "/", "http://localhost");
  if (url.pathname !== "/portable") return next();
  try {
    const { renderFixture } = await server.ssrLoadModule("/qualification/portable/server.ts");
    const title = url.searchParams.has("second")
      ? "Second <guest> & stay"
      : "Portable server-rendered view";
    const { model, head, body } = renderFixture(title);
    const json = JSON.stringify(model).replaceAll("<", "\\u003c");
    const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><link rel="icon" href="data:,">${head}</head>
<body><main id="portable-root">${body}</main><output id="portable-output"></output>
<script type="application/json" id="portable-data">${json}</script>
<script type="module" src="/qualification/portable/client.ts"></script></body></html>`;
    const transformed = await server.transformIndexHtml(url.pathname, html);
    res.writeHead(200, { "content-type": "text/html; charset=utf-8" }).end(transformed);
  } catch (error) {
    console.error(error);
    res.writeHead(500).end("Portable rendering failed");
  }
});

try {
  await server.listen();
  const origin = "http://127.0.0.1:4175";
  const first = await fetch(origin + "/portable");
  const second = await fetch(origin + "/portable?second=1");
  assert.equal(first.status, 200);
  assert.equal(second.status, 200);
  const firstHtml = await first.text();
  const secondHtml = await second.text();
  assert.match(firstHtml, /Portable server-rendered view/);
  assert.match(secondHtml, /Second &lt;guest[\s\S]*&amp; stay/);
  assert.ok(!secondHtml.includes("<guest>"));
  assert.ok(!secondHtml.includes("Portable server-rendered view"));
  assert.ok(!firstHtml.includes("Second &lt;guest"));

  const browser = await chromium.launch();
  try {
    const page = await browser.newPage();
    const diagnostics: string[] = [];
    page.on("pageerror", (error) => diagnostics.push(error.message));
    page.on("console", (message) => {
      if (message.type() === "warning" || message.type() === "error") {
        diagnostics.push(message.text());
      }
    });
    let release!: () => void;
    const clientGate = new Promise<void>((resolve) => {
      release = resolve;
    });
    await page.route(/\/qualification\/portable\/client\.ts(?:\?|$)/, async (route) => {
      await clientGate;
      await route.continue();
    });
    try {
      await page.goto(origin + "/portable", { waitUntil: "commit" });
      const heading = page.getByRole("heading", { name: "Portable server-rendered view" });
      await heading.waitFor();
      const originalHeading = await heading.elementHandle();
      const input = page.getByRole("textbox", { name: "Guest name" });
      const originalInput = await input.elementHandle();
      const rows = page.locator("tbody td");
      await rows.last().waitFor();
      assert.deepEqual(await rows.allTextContents(), ["Zara", "Ada", "Mira"]);
      assert.equal(await page.locator("#portable-root[data-hydrated=true]").count(), 0);

      release();
      await page.locator("#portable-root[data-hydrated=true]").waitFor();
      assert.ok(await originalHeading.evaluate((el) => el === document.querySelector("h1")));
      assert.ok(
        await originalInput.evaluate((el) => el === document.getElementById("qualification-name")),
      );
      await page.getByRole("button", { name: "Open details" }).click();
      await page.getByRole("dialog").waitFor();
      await page.getByRole("button", { name: "Close details" }).click();
      await page.getByRole("dialog").waitFor({ state: "hidden" });

      await input.fill("Al");
      await page.getByRole("button", { name: "Accept name" }).click();
      await page.getByText("Name is too short", { exact: true }).waitFor();
      assert.equal(await page.locator("#portable-output").textContent(), "");
      await input.fill("Alice");
      await page.getByRole("button", { name: "Accept name" }).click();
      await page.getByText("1: Alice", { exact: true }).waitFor();

      await page.getByRole("button", { name: "Sort ascending" }).click();
      await page.waitForFunction(() => document.querySelector("tbody td")?.textContent === "Ada");
      assert.deepEqual(await rows.allTextContents(), ["Ada", "Mira", "Zara"]);
      await page.getByRole("textbox", { name: "Filter guests" }).fill("ra");
      await page.waitForFunction(() => document.querySelectorAll("tbody td").length === 2);
      assert.deepEqual(await rows.allTextContents(), ["Mira", "Zara"]);
      assert.deepEqual(diagnostics, []);
    } finally {
      release();
    }
  } finally {
    await browser.close();
  }
  console.log("Portable rendering and hydration passed: dialog, form callback, table and DOM reuse.");
} finally {
  await server.close();
}
