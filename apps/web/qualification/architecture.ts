import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { parse } from "svelte/compiler";

const root = fileURLToPath(new URL("../../../", import.meta.url));
const scopes = {
  contracts: "packages/contracts",
  views: "packages/views",
  web: "apps/web",
};
type Scope = keyof typeof scopes;
type SharedScope = Exclude<Scope, "web">;
type AstRecord = Record<string, unknown>;
type Manifest = {
  name: string;
  exports?: Record<string, unknown>;
  dependencies?: Record<string, string>;
  devDependencies?: Record<string, string>;
  peerDependencies?: Record<string, string>;
};

function record(value: unknown): AstRecord | undefined {
  return value !== null && typeof value === "object" ? (value as AstRecord) : undefined;
}

const allowedShared = {
  contracts: ["zod"],
  views: [
    "@internationalized/date",
    "@stayfinder/contracts",
    "@tanstack/svelte-form",
    "@tanstack/svelte-table",
    "bits-ui",
    "svelte",
  ],
};
const networkAndStorage = [
  "fetch",
  "XMLHttpRequest",
  "WebSocket",
  "EventSource",
  "localStorage",
  "sessionStorage",
  "indexedDB",
  "caches",
  "cookieStore",
  "sendBeacon",
  "cookie",
];
const forbiddenGlobals: Record<Scope, Set<string>> = {
  contracts: new Set([
    ...networkAndStorage,
    "window",
    "document",
    "navigator",
    "location",
    "history",
    "globalThis",
    "self",
  ]),
  views: new Set([...networkAndStorage, "globalThis"]),
  web: new Set<string>(),
};
const manifests = Object.fromEntries(
  Object.entries(scopes).map(([scope, dir]) => [
    scope,
    JSON.parse(fs.readFileSync(path.join(root, dir, "package.json"), "utf8")) as Manifest,
  ]),
) as Record<Scope, Manifest>;

function within(parent: string, child: string): boolean {
  const relative = path.relative(parent, child);
  return (
    relative === "" ||
    (!relative.startsWith(".." + path.sep) && relative !== ".." && !path.isAbsolute(relative))
  );
}

function packageName(specifier: string): string {
  const parts = specifier.split("/");
  const first = parts[0] ?? "";
  return first.startsWith("@") ? parts.slice(0, 2).join("/") : first;
}

function publicExport(scope: SharedScope, specifier: string): boolean {
  const name = manifests[scope].name;
  return Object.hasOwn(manifests[scope].exports ?? {}, "." + specifier.slice(name.length));
}

function serverPath(file: string): boolean {
  return /(?:^|\/)server(?:\/|$)|(?:^|\/)\+server\.|(?:^|\/)\+[^/]+\.server\.|\.server\.|\.remote\./.test(
    file,
  );
}

function importViolation(scope: Scope, file: string, specifier: string): string | null {
  if (specifier.startsWith(".")) {
    const destination = path.resolve(root, path.dirname(file), specifier);
    const sourceRoot = path.join(root, scopes[scope], "src");
    if (!within(sourceRoot, destination)) return "relative import escapes source scope";
    if (scope === "web" && serverPath(specifier)) return "server module import";
    return null;
  }
  if (
    specifier.startsWith("/") ||
    specifier.includes("\\") ||
    specifier.split("/").includes("..")
  ) {
    return "nonportable or escaping import";
  }
  if (scope === "web") {
    if (specifier === "$app/server" || specifier.startsWith("$app/server/")) {
      return "server or private environment import";
    }
    if (specifier.startsWith("$app/")) return null;
    if (specifier === "$lib" || specifier.startsWith("$lib/")) {
      return serverPath(specifier) ? "server module import" : null;
    }
    if (["$env/static/public", "$env/dynamic/public"].includes(specifier)) return null;
    if (specifier.startsWith("$env/")) {
      return "server or private environment import";
    }
  }
  const name = packageName(specifier);
  if (name === "@stayfinder/contracts") {
    if (scope === "contracts") return "use relative imports within contracts";
    if (
      scope === "views" &&
      specifier !== "@stayfinder/contracts/view" &&
      !specifier.startsWith("@stayfinder/contracts/view/")
    ) {
      return "views may consume only public view contracts";
    }
    return publicExport("contracts", specifier) ? null : "nonpublic contract import";
  }
  if (name === "@stayfinder/views") {
    return scope === "web" && publicExport("views", specifier)
      ? null
      : "nonpublic or reverse view dependency";
  }
  const manifest = manifests[scope];
  const declared = {
    ...manifest.dependencies,
    ...manifest.peerDependencies,
    ...(scope === "web" ? manifest.devDependencies : {}),
  };
  if (!Object.hasOwn(declared, name)) return "undeclared dependency";
  if (scope !== "web" && !allowedShared[scope].includes(name)) return "forbidden shared dependency";
  return null;
}

function literal(value: unknown): string | null {
  const node = record(value);
  if (node?.type === "Literal" && typeof node.value === "string") return node.value;
  if (node?.type === "TSLiteralType") return literal(node.literal);
  return null;
}

function checkSource(scope: Scope, file: string, source: string): string[] {
  const violations: string[] = [];
  const report = (message: string) => violations.push(file + ": " + message);
  if (scope === "web" && serverPath(file.slice(scopes.web.length + 1)))
    report("server-side file is prohibited");
  if (scope === "contracts" && file.endsWith(".svelte"))
    report("contracts cannot contain Svelte components");
  let ast: unknown;
  try {
    ast = parse(
      file.endsWith(".svelte") ? source : '<script lang="ts">\n' + source + "\n</script>",
      {
        modern: true,
      },
    );
  } catch (error) {
    report("cannot parse source: " + (error instanceof Error ? error.message : String(error)));
    return violations;
  }
  const seen = new WeakSet<object>();
  function checkImport(node: unknown) {
    const specifier = literal(node);
    if (specifier === null) {
      report("nonliteral import cannot be verified");
      return;
    }
    const violation = importViolation(scope, file, specifier);
    if (violation) report(violation + ": " + specifier);
  }
  function visit(value: unknown): void {
    const node = record(value);
    if (!node || seen.has(node)) return;
    seen.add(node);
    if (
      node.type === "ImportDeclaration" ||
      node.type === "ExportNamedDeclaration" ||
      node.type === "ExportAllDeclaration"
    ) {
      if (node.source) checkImport(node.source);
    }
    if (node.type === "ImportExpression") checkImport(node.source);
    if (node.type === "TSImportType") checkImport(node.source ?? node.argument ?? node.parameter);
    if (node.type === "CallExpression" && record(node.callee)?.type === "Import") {
      checkImport(Array.isArray(node.arguments) ? node.arguments[0] : undefined);
    }
    if (node.type === "Identifier" && node.name === "require")
      report("CommonJS require is prohibited");
    if (node.type === "TSImportEqualsDeclaration") report("TypeScript import equals is prohibited");
    if (
      node.type === "Identifier" &&
      typeof node.name === "string" &&
      forbiddenGlobals[scope].has(node.name)
    ) {
      report("forbidden shared browser/network identifier: " + node.name);
    }
    const property = literal(node.property);
    if (
      node.type === "MemberExpression" &&
      node.computed &&
      property !== null &&
      forbiddenGlobals[scope].has(property)
    ) {
      report("forbidden shared browser/network property: " + property);
    }
    if (
      scope !== "web" &&
      node.type === "MemberExpression" &&
      record(node.object)?.type === "MetaProperty" &&
      record(record(node.object)?.meta)?.name === "import"
    ) {
      report("import.meta access is prohibited in shared source");
    }
    for (const child of Object.values(node)) {
      if (Array.isArray(child)) child.forEach(visit);
      else visit(child);
    }
  }
  visit(ast);
  return [...new Set(violations)];
}

function scan(scope: Scope): string[] {
  const violations: string[] = [];
  let count = 0;
  const manifest = manifests[scope];
  if (scope !== "web") {
    for (const name of Object.keys({ ...manifest.dependencies, ...manifest.peerDependencies })) {
      if (!allowedShared[scope].includes(name))
        violations.push(scopes[scope] + ": forbidden manifest dependency: " + name);
    }
  }
  function walk(dir: string): void {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const absolute = path.join(dir, entry.name);
      const file = path.relative(root, absolute);
      if (entry.isSymbolicLink()) violations.push(file + ": source symlinks are prohibited");
      else if (entry.isDirectory()) walk(absolute);
      else if (/\.(?:[cm]?[jt]sx?|svelte)$/.test(entry.name)) {
        count += 1;
        violations.push(...checkSource(scope, file, fs.readFileSync(absolute, "utf8")));
      }
    }
  }
  walk(path.join(root, scopes[scope], "src"));
  assert.ok(count > 0, scope + " must contain scanned source");
  console.log(scope + ": scanned " + count + " source files");
  return violations;
}

function selfTest() {
  const cases: [Scope, string, string, string][] = [
    [
      "contracts",
      "packages/contracts/src/probe.ts",
      'import type { X } from "@stayfinder/views/foundation";',
      "reverse view dependency",
    ],
    [
      "contracts",
      "packages/contracts/src/probe.ts",
      'type X = import("@stayfinder/views/foundation").X;',
      "reverse view dependency",
    ],
    [
      "contracts",
      "packages/contracts/src/probe.ts",
      "export const a = window.location;",
      "forbidden shared browser/network identifier",
    ],
    [
      "views",
      "packages/views/src/Probe.svelte",
      '<script lang="ts">import { goto } from "$app/navigation";</script>',
      "undeclared dependency",
    ],
    [
      "views",
      "packages/views/src/Probe.svelte",
      '<script module lang="ts">export { default } from "ky";</script>',
      "undeclared dependency",
    ],
    [
      "views",
      "packages/views/src/probe.ts",
      'export * from "@stayfinder/contracts/wire";',
      "only public view contracts",
    ],
    [
      "views",
      "packages/views/src/probe.ts",
      'export * from "../../../apps/web/src/routes/+page";',
      "relative import escapes source scope",
    ],
    [
      "views",
      "packages/views/src/Probe.svelte",
      '<button onclick={() => window["localStorage"].clear()}>Clear</button>',
      "forbidden shared browser/network property",
    ],
    [
      "views",
      "packages/views/src/probe.ts",
      'const name = "ky"; export const load = () => import(name);',
      "nonliteral import",
    ],
    [
      "views",
      "packages/views/src/probe.ts",
      'export const modules = import.meta.glob("./*.svelte");',
      "import.meta access",
    ],
    [
      "views",
      "packages/views/src/probe.ts",
      'export const sdk = require("@grafana/faro-web-sdk");',
      "CommonJS require",
    ],
    [
      "web",
      "apps/web/src/routes/test/+server.ts",
      "export const GET = () => new Response();",
      "server-side file",
    ],
    [
      "web",
      "apps/web/src/routes/test/+page.server.ts",
      "export const actions = {};",
      "server-side file",
    ],
    ["web", "apps/web/src/lib/test.remote.ts", "export const test = 1;", "server-side file"],
    [
      "web",
      "apps/web/src/lib/probe.ts",
      'import { env } from "$env/static/private";',
      "server or private environment import",
    ],
    [
      "web",
      "apps/web/src/lib/probe.ts",
      'import x from "$app/server";',
      "server or private environment import",
    ],
    [
      "web",
      "apps/web/src/lib/probe.ts",
      'import x from "$app/server/private";',
      "server or private environment import",
    ],
    [
      "web",
      "apps/web/src/lib/probe.ts",
      'import x from "../../../legacy/src/App";',
      "relative import escapes source scope",
    ],
  ];
  for (const [scope, file, source, expected] of cases) {
    const violations = checkSource(scope, file, source);
    assert.ok(
      violations.some((message) => message.includes(expected)),
      JSON.stringify({ file, expected, violations }),
    );
    assert.ok(
      !violations.some((message) => message.includes("cannot parse source")),
      JSON.stringify(violations),
    );
  }
  const positiveCases: [Scope, string, string][] = [
    [
      "contracts",
      "packages/contracts/src/probe.ts",
      'import { z } from "zod"; export const s = z.string();',
    ],
    [
      "views",
      "packages/views/src/Probe.svelte",
      '<script lang="ts">import { onMount } from "svelte"; import type { FoundationView } from "@stayfinder/contracts/view"; onMount(() => { document.title; });</script>',
    ],
    [
      "views",
      "packages/views/src/probe.ts",
      'import { createForm } from "@tanstack/svelte-form"; import { createTable } from "@tanstack/svelte-table";',
    ],
    [
      "web",
      "apps/web/src/routes/probe.ts",
      'import ky from "ky"; import { goto } from "$app/navigation"; import View from "@stayfinder/views/foundation";',
    ],
  ];
  for (const [scope, file, source] of positiveCases) {
    assert.deepEqual(checkSource(scope, file, source), []);
  }
  console.log("Architecture self-test: " + cases.length + " negative and 4 positive cases passed");
}

selfTest();
const violations = (Object.keys(scopes) as Scope[]).flatMap(scan);
if (violations.length) {
  console.error(violations.join("\n"));
  process.exitCode = 1;
} else {
  console.log("Architecture source scan passed");
}
