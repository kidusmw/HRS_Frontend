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
    "navigation",
    "top",
    "parent",
    "frames",
    "opener",
  ]),
  views: new Set([
    ...networkAndStorage,
    "globalThis",
    "self",
    "location",
    "history",
    "navigation",
    "top",
    "parent",
    "frames",
    "opener",
  ]),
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

type BindingScope = { parent?: BindingScope; bindings: Set<string>; functionScope: boolean };

function childScope(parent?: BindingScope, functionScope = false): BindingScope {
  return { parent, bindings: new Set<string>(), functionScope };
}

function bound(scope: BindingScope | undefined, name: string): boolean {
  for (let current = scope; current; current = current.parent) {
    if (current.bindings.has(name)) return true;
  }
  return false;
}

function propertyName(node: AstRecord): string | null {
  const property = record(node.property);
  if (!node.computed && property?.type === "Identifier" && typeof property.name === "string")
    return property.name;
  return literal(node.property);
}

function isIdentifierReference(
  node: AstRecord,
  parent: AstRecord | undefined,
  key: string,
): boolean {
  if (!parent) return true;
  if (parent.type === "MemberExpression" && key === "property" && !parent.computed) return false;
  if (parent.type === "TSQualifiedName" && key === "right") return false;
  if (
    [
      "Property",
      "PropertyDefinition",
      "MethodDefinition",
      "TSPropertySignature",
      "TSMethodSignature",
      "TSAbstractPropertyDefinition",
      "TSAbstractMethodDefinition",
    ].includes(String(parent.type)) &&
    key === "key" &&
    !parent.computed
  )
    return parent.type === "Property" && parent.shorthand === true && parent.key === parent.value;
  if (
    [
      "ImportSpecifier",
      "ImportDefaultSpecifier",
      "ImportNamespaceSpecifier",
      "ExportSpecifier",
    ].includes(String(parent.type))
  )
    return false;
  if (
    ["LabeledStatement", "BreakStatement", "ContinueStatement"].includes(String(parent.type)) &&
    key === "label"
  )
    return false;
  if (
    [
      "TSTypeAliasDeclaration",
      "TSInterfaceDeclaration",
      "TSEnumDeclaration",
      "TSModuleDeclaration",
    ].includes(String(parent.type)) &&
    key === "id"
  )
    return false;
  if (parent.type === "TSTypeParameter" && key === "name") return false;
  if (parent.type === "MetaProperty") return false;
  return true;
}

const domRoots = new Set(["window", "document", "navigator"]);
const forbiddenDomProperties = new Set([
  ...networkAndStorage,
  ...domRoots,
  "globalThis",
  "self",
  "top",
  "parent",
  "frames",
  "opener",
  "location",
  "history",
  "navigation",
  "open",
  "defaultView",
  "serviceWorker",
  "postMessage",
]);

function attributeExpression(attribute: AstRecord | undefined): AstRecord | undefined {
  if (!attribute) return undefined;
  const value =
    Array.isArray(attribute.value) && attribute.value.length === 1
      ? record(attribute.value[0])
      : record(attribute.value);
  return value?.type === "ExpressionTag" ? record(value.expression) : undefined;
}

function attributeText(attribute: AstRecord | undefined): string | null {
  if (!attribute) return null;
  const value =
    Array.isArray(attribute.value) && attribute.value.length === 1
      ? record(attribute.value[0])
      : record(attribute.value);
  if (value?.type === "Text" && typeof value.data === "string") return value.data;
  return literal(attributeExpression(attribute));
}

function cancelsNativeSubmit(attribute: AstRecord | undefined): boolean {
  if (attribute?.type === "OnDirective" && Array.isArray(attribute.modifiers))
    return attribute.modifiers.includes("preventDefault");
  const handler = attributeExpression(attribute);
  if (!handler || !["ArrowFunctionExpression", "FunctionExpression"].includes(String(handler.type)))
    return false;
  const parameter = Array.isArray(handler.params) ? record(handler.params[0]) : undefined;
  if (parameter?.type !== "Identifier" || typeof parameter.name !== "string") return false;
  const body = record(handler.body);
  const first =
    body?.type === "BlockStatement" && Array.isArray(body.body) ? record(body.body[0]) : undefined;
  const call = first?.type === "ExpressionStatement" ? record(first.expression) : body;
  const callee = record(call?.callee);
  const receiver = record(callee?.object);
  return (
    call?.type === "CallExpression" &&
    call.optional !== true &&
    callee?.type === "MemberExpression" &&
    callee.optional !== true &&
    propertyName(callee) === "preventDefault" &&
    receiver?.type === "Identifier" &&
    receiver.name === parameter.name
  );
}

function checkViewElement(node: AstRecord, report: (message: string) => void): void {
  if (node.type === "SvelteElement") {
    report("dynamic native element requires host or explicitly reviewed presentation component");
    return;
  }
  if (node.type !== "RegularElement" || typeof node.name !== "string") return;
  const name = node.name.toLowerCase();
  const attributes = Array.isArray(node.attributes)
    ? node.attributes.map(record).filter((item): item is AstRecord => item !== undefined)
    : [];
  const attr = (key: string) =>
    attributes.find(
      (item) =>
        item.type === "Attribute" &&
        typeof item.name === "string" &&
        item.name.toLowerCase() === key,
    );
  const hasSpread = attributes.some((item) => item.type === "SpreadAttribute");
  if (["form", "button", "input", "a", "area"].includes(name) && hasSpread)
    report("spread attributes on native navigation or submit controls cannot be verified");
  if (["a", "area"].includes(name)) {
    for (const key of ["href", "xlink:href"]) {
      const link = attr(key);
      if (link && !attributeText(link)?.startsWith("#"))
        report("native link navigation belongs to the host");
    }
    const target = attr("target");
    if (target && attributeText(target) !== "_self")
      report("native link target belongs to the host");
  }
  if (["base", "iframe"].includes(name) || (name === "meta" && attr("http-equiv")))
    report("native document navigation belongs to the host");
  if (["form", "button", "input"].includes(name)) {
    for (const key of ["action", "formaction", "formmethod", "formtarget", "target"]) {
      if (attr(key)) report("native form transport belongs to the host: " + key);
    }
  }
  if (name === "form") {
    const method = attr("method");
    if (method && attributeText(method)?.toLowerCase() !== "dialog")
      report("native form transport belongs to the host: method");
    const submit =
      attr("onsubmit") ??
      attributes.find((item) => item.type === "OnDirective" && item.name === "submit");
    if (attributeText(method)?.toLowerCase() !== "dialog" && !cancelsNativeSubmit(submit))
      report(
        "native form must synchronously prevent default submission before invoking host callback",
      );
  }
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
  // Resolve local value bindings before checking references, including references before declarations.
  const rootScope = childScope(undefined, true);
  const frames = new WeakMap<object, BindingScope>();
  const bindingNodes = new WeakSet<object>();
  const collected = new WeakSet<object>();
  function declare(value: unknown, frame: BindingScope, runtime = true): void {
    const node = record(value);
    if (!node) return;
    if (node.type === "Identifier" && typeof node.name === "string") {
      bindingNodes.add(node);
      if (runtime) frame.bindings.add(node.name);
    } else if (node.type === "ObjectPattern" && Array.isArray(node.properties)) {
      for (const property of node.properties) {
        const item = record(property);
        declare(item?.type === "RestElement" ? item.argument : item?.value, frame, runtime);
      }
    } else if (node.type === "ArrayPattern" && Array.isArray(node.elements)) {
      for (const element of node.elements) declare(element, frame, runtime);
    } else if (node.type === "AssignmentPattern") declare(node.left, frame, runtime);
    else if (node.type === "RestElement") declare(node.argument, frame, runtime);
    else if (node.type === "TSParameterProperty") declare(node.parameter, frame, runtime);
  }
  function collect(value: unknown, inherited: BindingScope, parent?: AstRecord): void {
    const node = record(value);
    if (!node || collected.has(node)) return;
    collected.add(node);
    const isFunction = [
      "FunctionDeclaration",
      "FunctionExpression",
      "ArrowFunctionExpression",
    ].includes(String(node.type));
    const isBlock = [
      "BlockStatement",
      "CatchClause",
      "ForStatement",
      "ForInStatement",
      "ForOfStatement",
      "SwitchStatement",
      "EachBlock",
      "SnippetBlock",
    ].includes(String(node.type));
    const frame = isFunction || isBlock ? childScope(inherited, isFunction) : inherited;
    frames.set(node, frame);
    if (isFunction) {
      declare(node.id, node.type === "FunctionDeclaration" ? inherited : frame);
      if (Array.isArray(node.params))
        for (const parameter of node.params) declare(parameter, frame);
    }
    if (node.type === "VariableDeclarator") {
      let target = frame;
      if (parent?.kind === "var")
        while (!target.functionScope && target.parent) target = target.parent;
      declare(node.id, target);
    }
    if (node.type === "ClassDeclaration" || node.type === "TSEnumDeclaration")
      declare(node.id, frame);
    if (node.type === "ImportDeclaration" && Array.isArray(node.specifiers)) {
      for (const specifier of node.specifiers) {
        const item = record(specifier);
        declare(item?.local, frame, node.importKind !== "type" && item?.importKind !== "type");
      }
    }
    if (node.type === "CatchClause") declare(node.param, frame);
    if (node.type === "EachBlock") {
      declare(node.context, frame);
      if (typeof node.index === "string") frame.bindings.add(node.index);
    }
    if (node.type === "SnippetBlock") {
      declare(node.expression, inherited);
      if (Array.isArray(node.parameters))
        for (const parameter of node.parameters) declare(parameter, frame);
    }
    for (const [key, child] of Object.entries(node)) {
      const next =
        node.type === "EachBlock" && ["expression", "fallback"].includes(key) ? inherited : frame;
      if (Array.isArray(child)) for (const entry of child) collect(entry, next, node);
      else collect(child, next, node);
    }
  }
  collect(ast, rootScope);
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
  function visit(value: unknown, parent?: AstRecord, key = ""): void {
    const node = record(value);
    if (!node || seen.has(node)) return;
    seen.add(node);
    const frame = frames.get(node) ?? rootScope;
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
    if (node.type === "TSImportEqualsDeclaration") report("TypeScript import equals is prohibited");
    if (
      node.type === "Identifier" &&
      typeof node.name === "string" &&
      !bindingNodes.has(node) &&
      isIdentifierReference(node, parent, key) &&
      !bound(frame, node.name)
    ) {
      if (node.name === "require") report("CommonJS require is prohibited");
      if (forbiddenGlobals[scope].has(node.name))
        report("forbidden shared browser/network identifier: " + node.name);
      if (
        scope === "views" &&
        domRoots.has(node.name) &&
        !(parent?.type === "MemberExpression" && key === "object")
      )
        report("shared DOM root may not be aliased or passed through: " + node.name);
    }
    if (node.type === "MemberExpression") {
      const receiver = record(node.object);
      const property = propertyName(node);
      if (
        scope === "views" &&
        receiver?.type === "Identifier" &&
        typeof receiver.name === "string" &&
        domRoots.has(receiver.name) &&
        !bound(frame, receiver.name)
      ) {
        if (property === null) report("dynamic shared DOM property cannot be verified");
        else if (forbiddenDomProperties.has(property))
          report("forbidden shared browser/network property: " + property);
      }
      if (
        scope === "views" &&
        ["submit", "requestSubmit"].includes(property ?? "") &&
        parent?.type === "CallExpression" &&
        key === "callee"
      )
        report("native form submission belongs to the host: " + property);
      if (
        scope !== "web" &&
        receiver?.type === "MetaProperty" &&
        record(receiver.meta)?.name === "import"
      )
        report("import.meta access is prohibited in shared source");
    }
    if (scope === "views") checkViewElement(node, report);
    for (const [childKey, child] of Object.entries(node)) {
      if (Array.isArray(child)) for (const entry of child) visit(entry, node, childKey);
      else visit(child, node, childKey);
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
    [
      "views",
      "packages/views/src/probe.ts",
      'window.location.href = "/console";',
      "forbidden shared browser/network property",
    ],
    [
      "views",
      "packages/views/src/probe.ts",
      'history.pushState({}, "", "/console");',
      "forbidden shared browser/network identifier",
    ],
    [
      "views",
      "packages/views/src/probe.ts",
      'window.open("/console");',
      "forbidden shared browser/network property",
    ],
    [
      "views",
      "packages/views/src/probe.ts",
      'const browser = window; browser.location.assign("/console");',
      "shared DOM root may not be aliased",
    ],
    [
      "views",
      "packages/views/src/probe.ts",
      'const key = "location"; window[key];',
      "dynamic shared DOM property",
    ],
    [
      "views",
      "packages/views/src/probe.ts",
      'document.defaultView?.location.assign("/console");',
      "forbidden shared browser/network property",
    ],
    [
      "views",
      "packages/views/src/probe.ts",
      'const form = document.querySelector("form"); form?.requestSubmit();',
      "native form submission belongs to the host",
    ],
    [
      "views",
      "packages/views/src/Probe.svelte",
      '<a href="/console">Console</a>',
      "native link navigation belongs to the host",
    ],
    [
      "views",
      "packages/views/src/Probe.svelte",
      '<script lang="ts">const dest = "/console";</script><a href={dest}>Console</a>',
      "native link navigation belongs to the host",
    ],
    [
      "views",
      "packages/views/src/Probe.svelte",
      '<form action="/api/bookings" method="post"><button>Save</button></form>',
      "native form transport belongs to the host",
    ],
    [
      "views",
      "packages/views/src/Probe.svelte",
      "<form><button>Save</button></form>",
      "native form must synchronously prevent default",
    ],
    [
      "views",
      "packages/views/src/Probe.svelte",
      '<form onsubmit={(event) => { alert("save"); event.preventDefault(); }}><button>Save</button></form>',
      "native form must synchronously prevent default",
    ],
    [
      "views",
      "packages/views/src/Probe.svelte",
      '<button formaction="/api/bookings">Save</button>',
      "native form transport belongs to the host",
    ],
    [
      "views",
      "packages/views/src/Probe.svelte",
      '<script lang="ts">const attrs = { href: "/console" };</script><a {...attrs}>Console</a>',
      "spread attributes on native navigation",
    ],
    [
      "contracts",
      "packages/contracts/src/probe.ts",
      "function sample(location: string) { return location; } export const browser = location.href;",
      "forbidden shared browser/network identifier",
    ],
    [
      "views",
      "packages/views/src/probe.ts",
      'function sample(fetch: string) { return fetch; } export const load = () => fetch("/api");',
      "forbidden shared browser/network identifier",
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
    [
      "contracts",
      "packages/contracts/src/probe.ts",
      'import { z } from "zod"; export const hotel = z.object({ location: z.string(), cookie: z.string() }); export type Hotel = { location: string; history: string[] };',
    ],
    [
      "contracts",
      "packages/contracts/src/probe.ts",
      "export function label(location: string) { return { location }; } export const name = (hotel: { location: string }) => hotel.location;",
    ],
    [
      "contracts",
      "packages/contracts/src/probe.ts",
      'export const get = (data: { fetch: string }) => data["fetch"];',
    ],
    [
      "views",
      "packages/views/src/probe.ts",
      "export const read = (hotel: { location: string; history: string[] }) => hotel.location + hotel.history.length;",
    ],
    [
      "views",
      "packages/views/src/Probe.svelte",
      '<script lang="ts">let { location }: { location: string } = $props();</script><p>{location}</p>',
    ],
    [
      "views",
      "packages/views/src/Probe.svelte",
      '<script lang="ts">import { onMount } from "svelte"; onMount(() => { document.querySelector("button")?.focus(); window.innerWidth; });</script>',
    ],
    [
      "views",
      "packages/views/src/Probe.svelte",
      '<script lang="ts">let { onSave }: { onSave: () => void } = $props();</script><form onsubmit={(event) => { event.preventDefault(); onSave(); }}><button type="submit">Save</button></form>',
    ],
    [
      "views",
      "packages/views/src/Probe.svelte",
      '<a href="#details">Details</a><section id="details">Details</section>',
    ],
    [
      "views",
      "packages/views/src/Probe.svelte",
      '<script lang="ts">const hotels = ["A", "B"];</script>{#each hotels as location}<p>{location}</p>{/each}',
    ],
  ];
  for (const [scope, file, source] of positiveCases) {
    assert.deepEqual(checkSource(scope, file, source), []);
  }
  console.log(
    "Architecture self-test: " +
      cases.length +
      " negative and " +
      positiveCases.length +
      " positive cases passed",
  );
}

selfTest();
const violations = (Object.keys(scopes) as Scope[]).flatMap(scan);
if (violations.length) {
  console.error(violations.join("\n"));
  process.exitCode = 1;
} else {
  console.log("Architecture source scan passed");
}
