import assert from "node:assert/strict";
import { readFile, readdir } from "node:fs/promises";
import { createServer } from "node:http";
import { extname, resolve, sep } from "node:path";
import { chromium } from "playwright";

// Qualification only: never use this server as a deployment proxy.
const legacy = resolve("../legacy/dist");
const web = resolve("build");
const legacyHtml = await readFile(resolve(legacy, "index.html"));
const webHtml = await readFile(resolve(web, "200.html"));
/** @type {Record<string, string>} */
const mime = {
  ".html": "text/html",
  ".js": "text/javascript",
  ".css": "text/css",
  ".json": "application/json",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".svg": "image/svg+xml",
  ".woff2": "font/woff2",
};
/** @param {string} path @param {string} prefix */
const under = (path, prefix) => path === prefix || path.startsWith(prefix + "/");
const backend = ["/api", "/sanctum", "/up", "/webhooks", "/payments/chapa"];
const server = createServer(async (req, res) => {
  let path;
  try {
    path = decodeURIComponent(new URL(req.url ?? "/", "http://localhost").pathname);
  } catch {
    res.writeHead(400).end();
    return;
  }
  if (path.includes("\\") || path.split("/").some((part) => part === ".." || part === ".")) {
    res.writeHead(400).end();
    return;
  }
  // API and backend/provider namespaces never fall through to either SPA.
  if (backend.some((prefix) => under(path, prefix))) {
    res
      .writeHead(503, { "content-type": "application/json", "x-trial-owner": "backend" })
      .end(JSON.stringify({ message: "Backend not connected in this trial" }));
    return;
  }
  if (req.method !== "GET" && req.method !== "HEAD") {
    res.writeHead(405).end();
    return;
  }
  const owner = under(path, "/foundation") || under(path, "/_app") ? "svelte" : "legacy";
  const root = owner === "svelte" ? web : legacy;
  const asset =
    under(path, "/_app") || under(path, "/assets") || under(path, "/images") || extname(path);
  try {
    if (asset) {
      const file = resolve(root, "." + path);
      if (!file.startsWith(root + sep)) {
        res.writeHead(403).end();
        return;
      }
      const bytes = await readFile(file);
      res
        .writeHead(200, {
          "content-type": mime[extname(file)] ?? "application/octet-stream",
          "x-trial-owner": owner,
        })
        .end(req.method === "HEAD" ? undefined : bytes);
    } else {
      res
        .writeHead(200, { "content-type": "text/html", "x-trial-owner": owner })
        .end(req.method === "HEAD" ? undefined : owner === "svelte" ? webHtml : legacyHtml);
    }
  } catch {
    res.writeHead(404, { "x-trial-owner": owner }).end();
  }
});
await new Promise((done) => server.listen(0, "127.0.0.1", () => done(undefined)));
const address = server.address();
assert.ok(address && typeof address !== "string");
const origin = "http://127.0.0.1:" + address.port;
try {
  // Derive the full declared legacy path inventory from source, not a second route list.
  const source = await readFile("../legacy/src/routes/paths.ts", "utf8");
  const legacyPaths = [...source.matchAll(/^\s*\w+:\s*'([^']+)'/gm)].map((match) =>
    match[1].replace(":id", "123"),
  );
  assert.equal(legacyPaths.length, 43);
  for (const path of legacyPaths) {
    const response = await fetch(origin + path + "?trial=1");
    assert.equal(response.status, 200, path);
    assert.equal(response.headers.get("x-trial-owner"), "legacy", path);
    assert.deepEqual(Buffer.from(await response.arrayBuffer()), legacyHtml, path);
  }
  for (const path of [
    "/foundation",
    "/foundation/console",
    "/foundation/partner",
    "/foundation/marketplace",
    "/foundation/missing-page",
  ]) {
    const response = await fetch(origin + path);
    assert.equal(response.status, 200, path);
    assert.equal(response.headers.get("x-trial-owner"), "svelte", path);
    assert.deepEqual(Buffer.from(await response.arrayBuffer()), webHtml, path);
  }
  for (const path of [
    "/api/login",
    "/api/auth/google/callback?code=synthetic",
    "/sanctum/csrf-cookie",
    "/up",
    "/api/webhooks/chapa",
    "/payments/chapa/verify",
  ]) {
    for (const method of ["GET", "POST"]) {
      const response = await fetch(origin + path, { method });
      assert.equal(response.status, 503, path);
      assert.equal(response.headers.get("x-trial-owner"), "backend", path);
      assert.match(response.headers.get("content-type") ?? "", /application\/json/);
      assert.equal((await response.json()).message, "Backend not connected in this trial");
    }
  }
  assert.equal((await fetch(origin + "/login", { method: "POST" })).status, 405);
  for (const path of ["/assets/missing.js", "/_app/missing.js", "/images/missing.png"]) {
    assert.equal((await fetch(origin + path)).status, 404, path);
  }
  const assets = await readdir(resolve(legacy, "assets"));
  const legacyJs = assets.find((name) => name.endsWith(".js"));
  assert.ok(legacyJs);
  const js = await fetch(origin + "/assets/" + legacyJs);
  assert.equal(js.headers.get("x-trial-owner"), "legacy");
  assert.equal(js.status, 200);
  assert.equal((await fetch(origin + "/images/Logo.png")).status, 200);

  const browser = await chromium.launch();
  try {
    const page = await browser.newPage();
    /** @type {string[]} */
    const errors = [];
    /** @type {string[]} */
    const svelteAssets = [];
    page.on("pageerror", (error) => errors.push(error.message));
    page.on("response", (response) => {
      if (new URL(response.url()).pathname.startsWith("/_app/") && response.status() === 200) {
        svelteAssets.push(response.url());
      }
    });
    // No external API calls, credentials, or real provider requests.
    await page.route("**/*", (route) => {
      if (new URL(route.request().url()).origin !== origin) return route.abort();
      return route.continue();
    });
    await page.goto(origin + "/foundation/console?trial=1");
    await page.getByRole("heading", { name: "Console foundation" }).waitFor();
    assert.equal(new URL(page.url()).search, "?trial=1");
    await page.reload();
    await page.getByRole("heading", { name: "Console foundation" }).waitFor();
    await page.getByRole("link", { name: "Gallery", exact: true }).click();
    await page.getByRole("heading", { name: "Foundation route" }).waitFor();
    await page.getByRole("link", { name: "Legacy sign-in (coexistence trial)" }).click();
    await page.getByRole("heading", { name: "Login to your account" }).waitFor();
    assert.equal(new URL(page.url()).pathname, "/login");
    assert.equal(await page.locator("#root").count(), 1);
    await page.reload();
    await page.getByRole("heading", { name: "Login to your account" }).waitFor();
    // Synthetic link in the actual legacy document; no production React UI changes.
    await page.evaluate(() => {
      const link = document.createElement("a");
      link.href = "/foundation/partner?trial=2";
      link.textContent = "Svelte preview trial";
      document.body.append(link);
    });
    await page.getByRole("link", { name: "Svelte preview trial" }).click();
    await page.getByRole("heading", { name: "Partner foundation" }).waitFor();
    assert.equal(new URL(page.url()).search, "?trial=2");
    assert.equal(await page.locator("#root").count(), 0);
    await page.goBack();
    await page.getByRole("heading", { name: "Login to your account" }).waitFor();
    await page.goForward();
    await page.getByRole("heading", { name: "Partner foundation" }).waitFor();
    const missing = await page.goto(origin + "/foundation/missing-page");
    assert.equal(missing?.status(), 200);
    await page.getByRole("heading", { name: "Page not found" }).waitFor();
    const unknown = await page.goto(origin + "/qualification-missing-legacy");
    assert.equal(unknown?.status(), 200);
    await page.getByRole("heading", { name: "Not Found Page" }).waitFor();
    assert.ok(svelteAssets.length > 0, "Svelte assets loaded");
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
  }
  console.log(
    "Coexistence trial passed: 43 legacy paths, preview routes, assets, backend exclusions and full navigation.",
  );
} finally {
  server.closeAllConnections();
  await new Promise((done) => server.close(done));
}
