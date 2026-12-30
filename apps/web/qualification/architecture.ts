import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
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
  optionalDependencies?: Record<string, string>;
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
  "open",
];
// Node ambient types may be present for tooling and third-party declarations,
// but shared browser-portable source must not use Node runtime globals.
const nodeRuntimeGlobals = new Set([
  "process",
  "Buffer",
  "global",
  "__dirname",
  "__filename",
  "setImmediate",
]);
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
    // Browser-only constructors and facilities are not portable contract values.
    "Image",
    "Audio",
    "DOMParser",
    "MutationObserver",
    "IntersectionObserver",
    "ResizeObserver",
    "FileReader",
    "Worker",
    "SharedWorker",
    "ServiceWorker",
    "BroadcastChannel",
    "Notification",
    "screen",
    "requestAnimationFrame",
    "cancelAnimationFrame",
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

// Public exports establish visibility, not dependency ownership.
// Workspace source imports require a direct runtime declaration in the consumer.
function workspaceDeclared(scope: Scope, name: string): boolean {
  const manifest = manifests[scope];
  return Object.hasOwn(
    { ...manifest.dependencies, ...manifest.peerDependencies, ...manifest.optionalDependencies },
    name,
  );
}

function publicExport(scope: SharedScope, specifier: string): boolean {
  const name = manifests[scope].name;
  return Object.hasOwn(manifests[scope].exports ?? {}, "." + specifier.slice(name.length));
}

function serverPath(file: string): boolean {
  return /(?:^|\/)server(?:\/|$)|(?:^|\/)\+server(?:\.|$)|\.server(?:\.|$)|\.remote(?:\.|$)/.test(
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
    if (
      specifier === "$app/server" ||
      specifier.startsWith("$app/server/") ||
      specifier === "$app/env/private" ||
      specifier.startsWith("$app/env/private/")
    ) {
      return "server or private environment import";
    }
    if (specifier.startsWith("$app/")) return null;
    if (
      specifier === "$lib" ||
      specifier.startsWith("$lib/") ||
      specifier === "#lib" ||
      specifier.startsWith("#lib/")
    ) {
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
    if (!publicExport("contracts", specifier)) return "nonpublic contract import";
    return workspaceDeclared(scope, name) ? null : "undeclared dependency";
  }
  if (name === "@stayfinder/views") {
    if (scope !== "web" || !publicExport("views", specifier))
      return "nonpublic or reverse view dependency";
    return workspaceDeclared(scope, name) ? null : "undeclared dependency";
  }
  const manifest = manifests[scope];
  // Test-runner imports are permitted only in ordinary colocated test files.
  if (
    scope !== "web" &&
    name === "vitest" &&
    /\.(?:test|spec)\.[jt]s$/.test(file) &&
    Object.hasOwn(manifest.devDependencies ?? {}, name)
  )
    return null;
  const declared = {
    ...manifest.dependencies,
    ...manifest.peerDependencies,
    ...manifest.optionalDependencies,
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
  if (parent.type === "TSTypeReference" && key === "typeName") return false;
  if (parent.type === "TSQualifiedName") return false;
  if (parent.type === "TSTypeQuery" && key === "exprName") return false;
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

// A static architectural lint: host-supplied destinations and forwarded attributes
// are legitimate presentation inputs. This does not prove their runtime values.
function checkViewElement(node: AstRecord, report: (message: string) => void): void {
  if (node.type === "HtmlTag") report("raw HTML requires host or explicit architecture review");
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
  if (["a", "area"].includes(name)) {
    for (const key of ["href", "xlink:href"]) {
      const link = attributeText(attr(key));
      if (link !== null && !/^(?:#|https?:\/\/|mailto:|tel:)/i.test(link))
        report("literal native link navigation belongs to the host");
    }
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
    const submit =
      attr("onsubmit") ??
      attributes.find((item) => item.type === "OnDirective" && item.name === "submit");
    if (attributeText(method)?.toLowerCase() !== "dialog" && !submit && !hasSpread)
      report("native form requires a submit handler or forwarded host props");
    // Handler implementation is not a syntactic shape requirement. Tests and review
    // must establish default cancellation and host-owned submission.
  }
}

function checkStyle(scope: Scope, file: string, source: string): string[] {
  if (scope === "web") return [];
  const violations: string[] = [];
  const css = source.replace(/\/\*[\s\S]*?\*\//g, " ");
  // A quoted import need not have whitespace after the at-keyword.
  for (const match of css.matchAll(
    /@import(?=[\s"'])\s*(?:url\(\s*)?(?:"([^"]+)"|'([^']+)'|([^\s;)]+))/gi,
  )) {
    const specifier = match[1] ?? match[2] ?? match[3] ?? "";
    const destination = path.resolve(root, path.dirname(file), specifier);
    if (
      !specifier.startsWith(".") ||
      specifier.includes("\\") ||
      !within(path.join(root, scopes[scope], "src"), destination)
    )
      violations.push(file + ": shared CSS import escapes source scope: " + specifier);
  }
  return violations;
}

function checkSource(scope: Scope, file: string, source: string): string[] {
  const violations: string[] = [];
  const report = (message: string) => violations.push(file + ": " + message);
  if (scope === "web" && serverPath(file.slice(scopes.web.length + 1)))
    report("server-side file is prohibited");
  if (scope === "contracts" && file.endsWith(".svelte"))
    report("contracts cannot contain Svelte components");
  if (file.endsWith(".css")) return [...violations, ...checkStyle(scope, file, source)];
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
  const style = record(record(record(ast)?.css)?.content)?.styles;
  if (typeof style === "string") violations.push(...checkStyle(scope, file, style));
  // Resolve local value bindings before checking references, including references before declarations.
  const rootScope = childScope(undefined, true);
  const frames = new WeakMap<object, BindingScope>();
  const bindingNodes = new WeakSet<object>();
  const collected = new WeakSet<object>();
  // Track only locally evident DOM provenance. This is a lint, not type inference
  // or a runtime proof of arbitrary object identity.
  const declarations = new WeakMap<BindingScope, Map<string, AstRecord>>();
  const initializers = new WeakMap<AstRecord, AstRecord>();
  const nativeBindings = new WeakSet<AstRecord>();
  const nativeReferences: { expression: AstRecord; frame: BindingScope }[] = [];
  const assignments: { target: AstRecord; source: AstRecord; frame: BindingScope }[] = [];
  const assignedSources = new WeakMap<AstRecord, AstRecord[]>();
  const functions = new WeakMap<AstRecord, AstRecord>();
  const actions: { name: string; frame: BindingScope }[] = [];
  function declaration(frame: BindingScope | undefined, name: string): AstRecord | undefined {
    for (let current = frame; current; current = current.parent) {
      if (current.bindings.has(name)) return declarations.get(current)?.get(name);
    }
    return undefined;
  }
  function declare(value: unknown, frame: BindingScope, runtime = true): void {
    const node = record(value);
    if (!node) return;
    if (node.type === "Identifier" && typeof node.name === "string") {
      bindingNodes.add(node);
      if (runtime) {
        frame.bindings.add(node.name);
        let entries = declarations.get(frame);
        if (!entries) {
          entries = new Map<string, AstRecord>();
          declarations.set(frame, entries);
        }
        entries.set(node.name, node);
      }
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
      // Template fragments have independent lexical bindings, including snippets
      // and const tags. A branch's declarations must never shadow a sibling.
      "Fragment",
      "EachBlock",
      "SnippetBlock",
    ].includes(String(node.type));
    const frame = isFunction || isBlock ? childScope(inherited, isFunction) : inherited;
    frames.set(node, frame);
    if (
      [
        "TSFunctionType",
        "TSConstructorType",
        "TSMethodSignature",
        "TSCallSignatureDeclaration",
        "TSConstructSignatureDeclaration",
        "TSDeclareFunction",
      ].includes(String(node.type))
    ) {
      const parameters = node.params ?? node.parameters;
      if (Array.isArray(parameters))
        for (const parameter of parameters) declare(parameter, frame, false);
    }
    if (isFunction) {
      declare(node.id, node.type === "FunctionDeclaration" ? inherited : frame);
      const identifier = record(node.id);
      if (identifier?.type === "Identifier") functions.set(identifier, node);
      if (Array.isArray(node.params))
        for (const parameter of node.params) declare(parameter, frame);
    }
    if (node.type === "VariableDeclarator") {
      let target = frame;
      if (parent?.kind === "var")
        while (!target.functionScope && target.parent) target = target.parent;
      declare(node.id, target);
      const identifier = record(node.id);
      const initializer = record(node.init);
      if (identifier?.type === "Identifier" && initializer) {
        initializers.set(identifier, initializer);
        if (["ArrowFunctionExpression", "FunctionExpression"].includes(String(initializer.type)))
          functions.set(identifier, initializer);
      }
    }
    if (node.type === "AssignmentExpression" && node.operator === "=") {
      const target = record(node.left);
      const source = record(node.right);
      if (target && source) assignments.push({ target, source, frame });
    }
    if (node.type === "ForOfStatement") {
      const left = record(node.left);
      const source = record(node.right);
      if (source && left?.type === "VariableDeclaration" && Array.isArray(left.declarations)) {
        for (const entry of left.declarations) {
          const target = record(record(entry)?.id);
          if (target) assignments.push({ target, source, frame });
        }
      } else if (source && left) assignments.push({ target: left, source, frame });
    }
    if (parent?.type === "RegularElement") {
      if (node.type === "BindDirective" && node.name === "this") {
        const expression = record(node.expression);
        if (expression) nativeReferences.push({ expression, frame });
      }
      if (node.type === "UseDirective" && typeof node.name === "string")
        actions.push({ name: node.name, frame });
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
    const awaitThen = node.type === "AwaitBlock" ? childScope(frame) : frame;
    const awaitCatch = node.type === "AwaitBlock" ? childScope(frame) : frame;
    if (node.type === "AwaitBlock") {
      declare(node.value, awaitThen);
      declare(node.error, awaitCatch);
    }
    for (const [key, child] of Object.entries(node)) {
      const next =
        node.type === "EachBlock" && ["expression", "fallback"].includes(key)
          ? inherited
          : node.type === "AwaitBlock" && ["value", "then"].includes(key)
            ? awaitThen
            : node.type === "AwaitBlock" && ["error", "catch"].includes(key)
              ? awaitCatch
              : frame;
      if (Array.isArray(child)) for (const entry of child) collect(entry, next, node);
      else collect(child, next, node);
    }
  }
  const component = record(ast);
  if (component) {
    // The module can supply bindings to the instance, not the reverse.
    // Markup sees the instance and module, with its own nested fragment scopes.
    const instanceScope = childScope(rootScope, true);
    for (const [key, child] of Object.entries(component)) {
      const frame = key === "instance" || key === "fragment" ? instanceScope : rootScope;
      if (Array.isArray(child)) for (const entry of child) collect(entry, frame, component);
      else collect(child, frame, component);
    }
  }
  for (const { expression, frame } of nativeReferences) {
    if (expression.type === "Identifier" && typeof expression.name === "string") {
      const binding = declaration(frame, expression.name);
      if (binding) nativeBindings.add(binding);
    }
  }
  for (const { target, source, frame } of assignments) {
    if (target.type === "Identifier" && typeof target.name === "string") {
      const binding = declaration(frame, target.name);
      if (binding) {
        const sources = assignedSources.get(binding) ?? [];
        sources.push(source);
        assignedSources.set(binding, sources);
      }
    }
  }
  for (const { name, frame } of actions) {
    const binding = declaration(frame, name);
    const fn = binding && functions.get(binding);
    const parameter = Array.isArray(fn?.params) ? record(fn.params[0]) : undefined;
    if (parameter?.type === "Identifier") nativeBindings.add(parameter);
  }
  function domType(value: unknown): boolean {
    const node = record(value);
    if (!node) return false;
    if (node.type === "TSTypeAnnotation") return domType(node.typeAnnotation);
    if (node.type === "TSTypeReference") {
      const name = record(node.typeName)?.name;
      return (
        typeof name === "string" &&
        (/^HTML.*Element$/.test(name) ||
          [
            "Element",
            "HTMLElement",
            "HTMLCollection",
            "HTMLFormControlsCollection",
            "NodeList",
          ].includes(name))
      );
    }
    return (
      ["TSUnionType", "TSIntersectionType"].includes(String(node.type)) &&
      Array.isArray(node.types) &&
      node.types.some(domType)
    );
  }
  function nativeDom(
    value: unknown,
    frame: BindingScope,
    visiting = new Set<AstRecord>(),
  ): boolean {
    const node = record(value);
    if (!node || visiting.has(node)) return false;
    visiting.add(node);
    const nextFrame = frames.get(node) ?? frame;
    if (node.type === "Identifier" && typeof node.name === "string") {
      if (!bound(nextFrame, node.name))
        return domRoots.has(node.name) || node.name === "HTMLFormElement";
      const binding = declaration(nextFrame, node.name);
      return (
        !!binding &&
        (nativeBindings.has(binding) ||
          domType(binding.typeAnnotation) ||
          nativeDom(initializers.get(binding), nextFrame, visiting) ||
          (assignedSources.get(binding) ?? []).some((source) =>
            nativeDom(source, nextFrame, new Set(visiting)),
          ))
      );
    }
    if (
      ["TSAsExpression", "TSTypeAssertion", "TSNonNullExpression", "ChainExpression"].includes(
        String(node.type),
      )
    )
      return domType(node.typeAnnotation) || nativeDom(node.expression, nextFrame, visiting);
    if (node.type === "MemberExpression") {
      // Reserve the native form-owner member when used as a submission receiver.
      // Ordinary host callbacks named submit remain allowed on non-DOM objects.
      return propertyName(node) === "form" || nativeDom(node.object, nextFrame, visiting);
    }
    if (node.type === "CallExpression") {
      const callee = record(node.callee);
      return (
        callee?.type === "MemberExpression" &&
        [
          "querySelector",
          "querySelectorAll",
          "getElementById",
          "getElementsByTagName",
          "createElement",
          "closest",
          "item",
          "namedItem",
        ].includes(propertyName(callee) ?? "") &&
        nativeDom(callee.object, nextFrame, visiting)
      );
    }
    return false;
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
      if (scope !== "web" && nodeRuntimeGlobals.has(node.name))
        report("forbidden shared Node runtime identifier: " + node.name);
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
        nativeDom(receiver, frame)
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

function scan(
  scope: Scope,
  sourceDir = path.join(root, scopes[scope], "src"),
  manifest = manifests[scope],
  quiet = false,
): string[] {
  const violations: string[] = [];
  let count = 0;
  if (scope !== "web") {
    for (const name of Object.keys({
      ...manifest.dependencies,
      ...manifest.peerDependencies,
      ...manifest.optionalDependencies,
    })) {
      if (!allowedShared[scope].includes(name))
        violations.push(scopes[scope] + ": forbidden manifest dependency: " + name);
    }
  }
  function walk(dir: string): void {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const absolute = path.join(dir, entry.name);
      const file = [
        scopes[scope],
        "src",
        ...path.relative(sourceDir, absolute).split(path.sep),
      ].join("/");
      if (entry.isSymbolicLink()) violations.push(file + ": source symlinks are prohibited");
      else if (entry.isDirectory()) walk(absolute);
      else if (/\.(?:[cm]?[jt]sx?|svelte|css)$/.test(entry.name)) {
        count += 1;
        violations.push(...checkSource(scope, file, fs.readFileSync(absolute, "utf8")));
      }
    }
  }
  walk(sourceDir);
  assert.ok(count > 0, scope + " must contain scanned source");
  if (!quiet) console.log(scope + ": scanned " + count + " source files");
  return violations;
}

function selfTestWalker(): void {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), "stayfinder-architecture-"));
  const manifest = manifests.views;
  try {
    assert.throws(() => scan("views", directory, manifest, true), /must contain scanned source/);
    const nested = path.join(directory, "nested");
    fs.mkdirSync(nested);
    fs.writeFileSync(path.join(nested, "ok.ts"), "export const ok = true;");
    assert.deepEqual(scan("views", directory, manifest, true), []);
    fs.writeFileSync(path.join(nested, "bad.ts"), 'fetch("/api");');
    fs.writeFileSync(
      path.join(nested, "bad.css"),
      '@import "../../../../apps/legacy/src/index.css";',
    );
    fs.symlinkSync(path.join(nested, "ok.ts"), path.join(directory, "alias.ts"), "file");
    const invalid = scan(
      "views",
      directory,
      {
        ...manifest,
        dependencies: { ...manifest.dependencies, "forbidden-dep": "1.0.0" },
        optionalDependencies: { "forbidden-optional": "1.0.0" },
        peerDependencies: { ...manifest.peerDependencies, "forbidden-peer": "1.0.0" },
      },
      true,
    );
    for (const expected of [
      "nested/bad.ts: forbidden shared browser/network identifier",
      "nested/bad.css: shared CSS import escapes",
      "alias.ts: source symlinks are prohibited",
      "forbidden manifest dependency: forbidden-dep",
      "forbidden manifest dependency: forbidden-optional",
      "forbidden manifest dependency: forbidden-peer",
    ])
      assert.ok(
        invalid.some((message) => message.includes(expected)),
        JSON.stringify({ expected, invalid }),
      );
    // Declared dependencies still need to satisfy the shared-library allowlist.
    manifests.views = {
      ...manifest,
      dependencies: { ...manifest.dependencies, "forbidden-dep": "1.0.0" },
    };
    assert.ok(
      checkSource("views", "packages/views/src/probe.ts", 'import x from "forbidden-dep";').some(
        (message) => message.includes("forbidden shared dependency"),
      ),
    );
    assert.ok(
      checkSource("views", "packages/views/src/probe.ts", "const =").some((message) =>
        message.includes("cannot parse source"),
      ),
    );
  } finally {
    manifests.views = manifest;
    fs.rmSync(directory, { recursive: true, force: true });
  }
  console.log("Architecture walker, manifest and parse-failure self-tests passed");
}

function selfTestWorkspaceDeclarations(): void {
  const edges: [Scope, string, string][] = [
    ["views", "@stayfinder/contracts", "@stayfinder/contracts/view"],
    ["web", "@stayfinder/contracts", "@stayfinder/contracts/view"],
    ["web", "@stayfinder/views", "@stayfinder/views/foundation"],
  ];
  let count = 0;
  for (const [scope, name, specifier] of edges) {
    const original = manifests[scope];
    const file = scopes[scope] + "/src/dependency-probe.ts";
    const samples = [
      'import value from "' + specifier + '";',
      'import type { Value } from "' + specifier + '";',
      'export * from "' + specifier + '";',
      'export const load = () => import("' + specifier + '");',
      'type Value = import("' + specifier + '").Value;',
    ];
    const without = (entries: Record<string, string> | undefined) =>
      Object.fromEntries(Object.entries(entries ?? {}).filter(([key]) => key !== name));
    try {
      for (const source of samples) assert.deepEqual(checkSource(scope, file, source), []);
      manifests[scope] = {
        ...original,
        dependencies: without(original.dependencies),
        peerDependencies: without(original.peerDependencies),
        optionalDependencies: without(original.optionalDependencies),
        devDependencies: without(original.devDependencies),
      };
      for (const source of samples) {
        assert.deepEqual(checkSource(scope, file, source), [
          file + ": undeclared dependency: " + specifier,
        ]);
        count++;
      }
      // A development-only declaration is not sufficient for application source.
      manifests[scope].devDependencies = { ...original.devDependencies, [name]: "workspace:*" };
      for (const source of samples) {
        assert.deepEqual(checkSource(scope, file, source), [
          file + ": undeclared dependency: " + specifier,
        ]);
        count++;
      }
      for (const field of ["dependencies", "peerDependencies", "optionalDependencies"] as const) {
        manifests[scope][field] = { [name]: "workspace:*" };
        for (const source of samples) {
          assert.deepEqual(checkSource(scope, file, source), []);
          count++;
        }
        manifests[scope][field] = {};
      }
    } finally {
      manifests[scope] = original;
    }
  }
  console.log("Workspace dependency declaration self-tests: " + count + " cases passed");
}

function selfTestNodeRuntime(): void {
  const probes = [
    ["process", "process.env.API_URL"],
    ["Buffer", 'Buffer.from("stayfinder").toString("base64")'],
    ["global", "global"],
    ["__dirname", "__dirname"],
    ["__filename", "__filename"],
    ["setImmediate", "setImmediate(() => {})"],
  ];
  let count = 0;
  for (const scope of ["contracts", "views"] as const) {
    const file = scopes[scope] + "/src/node-runtime-probe.ts";
    for (const [name, expression] of probes) {
      assert.deepEqual(checkSource(scope, file, "export const value = " + expression + ";"), [
        file + ": forbidden shared Node runtime identifier: " + name,
      ]);
      assert.deepEqual(
        checkSource(
          scope,
          file,
          "export function value(" + name + ": string) { return " + name + "; }",
        ),
        [],
      );
      assert.deepEqual(
        checkSource(scope, file, "export const value = { " + name + ': "label" };'),
        [],
      );
      count += 3;
    }
  }
  console.log("Shared Node runtime self-tests: " + count + " cases passed");
}

function selfTest() {
  const cases: [Scope, string, string, string][] = [
    [
      "views",
      "packages/views/src/r06-form-probe.ts",
      "export function send(b: HTMLButtonElement) { b.form?.requestSubmit(); }",
      "native form submission belongs to the host: requestSubmit",
    ],
    [
      "views",
      "packages/views/src/r06-form-probe.ts",
      'export function send(root: HTMLDivElement) { root.querySelector("form")?.submit(); }',
      "native form submission belongs to the host: submit",
    ],
    [
      "views",
      "packages/views/src/r06-form-probe.ts",
      "for (const f of document.forms) f.submit();",
      "native form submission belongs to the host: submit",
    ],
    [
      "views",
      "packages/views/src/r06-form-probe.ts",
      'document.forms.namedItem("pay")?.submit();',
      "native form submission belongs to the host: submit",
    ],
    [
      "views",
      "packages/views/src/r06-form-probe.ts",
      "document.forms[0]?.requestSubmit();",
      "native form submission belongs to the host: requestSubmit",
    ],
    [
      "views",
      "packages/views/src/r06-form-probe.ts",
      'let form; form = document.querySelector("form"); form?.submit();',
      "native form submission belongs to the host: submit",
    ],
    [
      "views",
      "packages/views/src/r06-form-probe.ts",
      "let f; const form = document.forms[0]; f = form; f.requestSubmit();",
      "native form submission belongs to the host: requestSubmit",
    ],
    [
      "views",
      "packages/views/src/r06-form-probe.ts",
      "export function send(button: { form: { submit: () => void } }) { button.form.submit(); }",
      "native form submission belongs to the host: submit",
    ],
    [
      "views",
      "packages/views/src/R06FormProbe.svelte",
      '<script lang="ts">function send(node) { node.submit(); }</script><form use:send onsubmit={(event) => event.preventDefault()}></form>',
      "native form submission belongs to the host: submit",
    ],
    [
      "views",
      "packages/views/src/R06FormProbe.svelte",
      '<script lang="ts">const send = (node) => node.requestSubmit();</script><form use:send onsubmit={(event) => event.preventDefault()}></form>',
      "native form submission belongs to the host: requestSubmit",
    ],
    [
      "views",
      "packages/views/src/R06FormProbe.svelte",
      '<script lang="ts">let root; function send() { root.querySelector("form")?.submit(); }</script><div bind:this={root}></div>',
      "native form submission belongs to the host: submit",
    ],
    [
      "views",
      "packages/views/src/r06-form-probe.ts",
      "export function send(node: unknown) { (node as HTMLInputElement).form?.submit(); }",
      "native form submission belongs to the host: submit",
    ],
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
      "packages/views/src/probe.ts",
      'document.querySelector("form")?.submit();',
      "native form submission belongs to the host: submit",
    ],
    [
      "views",
      "packages/views/src/probe.ts",
      'const form = document.querySelector("form"); const alias = form; alias?.["submit"]();',
      "native form submission belongs to the host: submit",
    ],
    [
      "views",
      "packages/views/src/probe.ts",
      "export function send(form: HTMLFormElement) { form.requestSubmit(); }",
      "native form submission belongs to the host: requestSubmit",
    ],
    [
      "views",
      "packages/views/src/probe.ts",
      'const send = (document.getElementById("booking") as HTMLFormElement).submit;',
      "native form submission belongs to the host: submit",
    ],
    [
      "views",
      "packages/views/src/probe.ts",
      'HTMLFormElement.prototype.submit.call(document.querySelector("form"));',
      "native form submission belongs to the host: submit",
    ],
    [
      "views",
      "packages/views/src/Probe.svelte",
      '<script lang="ts">let form; function send() { form?.submit(); }</script><form bind:this={form} onsubmit={(event) => event.preventDefault()}></form>',
      "native form submission belongs to the host: submit",
    ],
    [
      "views",
      "packages/views/src/Probe.svelte",
      '<a href="/console">Console</a>',
      "literal native link navigation belongs to the host",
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
      "native form requires a submit handler",
    ],
    [
      "views",
      "packages/views/src/Probe.svelte",
      '<button formaction="/api/bookings">Save</button>',
      "native form transport belongs to the host",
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
    [
      "views",
      "packages/views/src/probe.ts",
      'open("/console");',
      "forbidden shared browser/network identifier",
    ],
    [
      "views",
      "packages/views/src/Probe.svelte",
      '<script lang="ts">let { html }: { html: string } = $props();</script>{@html html}',
      "raw HTML requires",
    ],
    [
      "views",
      "packages/views/src/probe.css",
      '@import "../../../apps/legacy/src/index.css";',
      "shared CSS import escapes",
    ],
    [
      "views",
      "packages/views/src/Probe.svelte",
      '<style>@import url("../../../apps/legacy/src/index.css");</style>',
      "shared CSS import escapes",
    ],
    [
      "views",
      "packages/views/src/Probe.svelte",
      '<a href="javascript:alert(1)">Bad</a>',
      "literal native link",
    ],
    [
      "views",
      "packages/views/src/Probe.svelte",
      '<a href={"/admin"}>Admin</a>',
      "literal native link",
    ],
    [
      "views",
      "packages/views/src/Probe.svelte",
      '<iframe src="/admin"></iframe>',
      "native document navigation",
    ],
    [
      "views",
      "packages/views/src/probe.ts",
      'import x from "/host";',
      "nonportable or escaping import",
    ],
    [
      "views",
      "packages/views/src/probe.ts",
      'import x from "@stayfinder/contracts/view/internal";',
      "nonpublic contract import",
    ],
    [
      "contracts",
      "packages/contracts/src/probe.ts",
      'import x from "@stayfinder/contracts/view";',
      "use relative imports",
    ],
    [
      "web",
      "apps/web/src/lib/probe.ts",
      'import x from "#lib/server/auth";',
      "server module import",
    ],
    [
      "web",
      "apps/web/src/lib/probe.ts",
      'import x from "$app/env/private";',
      "server or private environment import",
    ],
    ["web", "apps/web/src/lib/probe.ts", 'import x from "./auth.server";', "server module import"],
    [
      "views",
      "packages/views/src/Probe.svelte",
      '<script lang="ts">const p = Promise.resolve("x");</script>{#await p then location}<p>{location}</p>{/await}<p>{location.href}</p>',
      "forbidden shared browser/network identifier",
    ],
    [
      "contracts",
      "packages/contracts/src/Probe.svelte",
      "<p>Not allowed</p>",
      "contracts cannot contain Svelte components",
    ],
    ["web", "apps/web/src/lib/probe.ts", 'import x from "./auth.remote";', "server module import"],
    ["web", "apps/web/src/routes/probe.ts", 'import x from "./+server";', "server module import"],
    [
      "views",
      "packages/views/src/probe.ts",
      'export const load = () => import("ky");',
      "undeclared dependency",
    ],
    [
      "views",
      "packages/views/src/probe.ts",
      'import sdk = require("ky");',
      "TypeScript import equals",
    ],
    [
      "web",
      "apps/web/src/lib/probe.ts",
      'import x from "@stayfinder/views/private";',
      "nonpublic or reverse view dependency",
    ],
    [
      "web",
      "apps/web/src/lib/probe.ts",
      'import x from "undeclared-test-package";',
      "undeclared dependency",
    ],
    [
      "web",
      "apps/web/src/lib/probe.ts",
      'import x from "$lib/server/auth";',
      "server module import",
    ],
    [
      "views",
      "packages/views/src/probe.ts",
      'import x from "bits-ui/../host";',
      "nonportable or escaping import",
    ],
    [
      "views",
      "packages/views/src/Probe.svelte",
      '<meta http-equiv="refresh" content="0; url=/admin">',
      "native document navigation",
    ],
    [
      "views",
      "packages/views/src/Probe.svelte",
      '<input formaction="/api" type="submit">',
      "native form transport",
    ],
    [
      "views",
      "packages/views/src/Probe.svelte",
      '<form method="post" action="/api" onsubmit={() => {}}></form>',
      "native form transport",
    ],
    [
      "views",
      "packages/views/src/probe.ts",
      'type Props = { callback: (fetch: string) => void }; fetch("/api");',
      "forbidden shared browser/network identifier",
    ],
    [
      "views",
      "packages/views/src/Probe.svelte",
      '<script lang="ts">const p = Promise.resolve("x");</script>{#await p then location}<p>{location}</p>{:catch error}<p>{location.href}</p>{/await}',
      "forbidden shared browser/network identifier",
    ],
    [
      "views",
      "packages/views/src/Probe.svelte",
      '<script module lang="ts">const result = fetch("/api");</script><script lang="ts">const fetch = (value: string) => value;</script><p>{fetch("label")}</p>',
      "forbidden shared browser/network identifier: fetch",
    ],
    [
      "views",
      "packages/views/src/Probe.svelte",
      '<script lang="ts">let show = true;</script>{#if show}{#snippet fetch()}<p>local</p>{/snippet}{@render fetch()}{/if}<button onclick={() => fetch("/api")}>Load</button>',
      "forbidden shared browser/network identifier: fetch",
    ],
    [
      "views",
      "packages/views/src/Probe.svelte",
      '{#if true}{#snippet open()}<p>local</p>{/snippet}{@render open()}{:else}<button onclick={() => open("/console")}>Open</button>{/if}',
      "forbidden shared browser/network identifier: open",
    ],
    [
      "contracts",
      "packages/contracts/src/probe.ts",
      "export const image = new Image();",
      "forbidden shared browser/network identifier: Image",
    ],
    [
      "contracts",
      "packages/contracts/src/probe.ts",
      "export const observer = new MutationObserver(() => {});",
      "forbidden shared browser/network identifier: MutationObserver",
    ],
    [
      "views",
      "packages/views/src/probe.css",
      '@import"../../../apps/legacy/src/index.css";',
      "shared CSS import escapes",
    ],
    [
      "views",
      "packages/views/src/Probe.svelte",
      '<style>@import/**/"../../../apps/legacy/src/index.css";</style>',
      "shared CSS import escapes",
    ],
    [
      "views",
      "packages/views/src/probe.css",
      '@import/**/url("../../../apps/legacy/src/index.css");',
      "shared CSS import escapes",
    ],
    [
      "contracts",
      "packages/contracts/src/probe.ts",
      'import { test } from "vitest";',
      "undeclared dependency",
    ],
    [
      "views",
      "packages/views/src/probe.ts",
      'import { test } from "vitest";',
      "undeclared dependency",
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
      "views",
      "packages/views/src/r06-form-probe.ts",
      "export function save(form: { submit: () => void }) { form.submit(); }",
    ],
    [
      "views",
      "packages/views/src/r06-form-probe.ts",
      "function factory() { return { submit() {} }; } export function save() { factory().submit(); }",
    ],
    [
      "views",
      "packages/views/src/r06-form-probe.ts",
      "let actions; actions = { submit() {} }; actions.submit();",
    ],
    [
      "views",
      "packages/views/src/r06-form-probe.ts",
      "let form; form = document.forms[0]; export function save(form: { submit: () => void }) { form.submit(); }",
    ],
    [
      "views",
      "packages/views/src/r06-form-probe.ts",
      "export function save(actions: { submit: () => void }[]) { for (const item of actions) item.submit(); }",
    ],
    [
      "views",
      "packages/views/src/R06FormProbe.svelte",
      '<script lang="ts">let { actions }: { actions: { submit: () => void } } = $props(); function action(node: HTMLFormElement) { actions.submit(); }</script><form use:action onsubmit={(event) => event.preventDefault()}></form>',
    ],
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
    [
      "views",
      "packages/views/src/Probe.svelte",
      '<script lang="ts">let { ...rest } = $props();</script><button {...rest}>Save</button>',
    ],
    [
      "views",
      "packages/views/src/Probe.svelte",
      '<script lang="ts">import { Dialog } from "bits-ui";</script><Dialog.Trigger>{#snippet child({ props })}<button {...props}>Open</button>{/snippet}</Dialog.Trigger>',
    ],
    [
      "views",
      "packages/views/src/Probe.svelte",
      '<script lang="ts">let { href }: { href: string } = $props();</script><a {href} target="_blank" rel="noopener">Hotel</a>',
    ],
    [
      "views",
      "packages/views/src/Probe.svelte",
      '<a href="https://example.com">Website</a><a href="mailto:help@example.com">Email</a><a href="tel:+123456789">Phone</a>',
    ],
    [
      "views",
      "packages/views/src/Probe.svelte",
      '<script lang="ts">let { onSave }: { onSave: () => void } = $props(); function submit(event: SubmitEvent) { event.preventDefault(); onSave(); }</script><form onsubmit={submit}><button>Save</button></form>',
    ],
    [
      "views",
      "packages/views/src/Probe.svelte",
      '<script lang="ts">let { busy }: { busy: boolean } = $props();</script><form onsubmit={(event) => { event.preventDefault(); if (busy) return; }}><button>Save</button></form>',
    ],
    [
      "views",
      "packages/views/src/Probe.svelte",
      '<script lang="ts">let { ...rest } = $props();</script><form {...rest}><button>Save</button></form>',
    ],
    [
      "views",
      "packages/views/src/probe.ts",
      "export type Props = { cb: (location: string) => void; method(history: string): void };",
    ],
    [
      "views",
      "packages/views/src/Probe.svelte",
      '<script lang="ts">const p = Promise.resolve("x");</script>{#await p then history}<p>{history}</p>{:catch location}<p>{location}</p>{/await}',
    ],
    ["web", "apps/web/src/lib/probe.ts", 'import x from "#lib/format";'],
    [
      "views",
      "packages/views/src/Probe.svelte",
      '<script module lang="ts">const fetch = (value: string) => value;</script><script lang="ts">const label = fetch("label");</script><p>{fetch(label)}</p>',
    ],
    [
      "views",
      "packages/views/src/Probe.svelte",
      '<script lang="ts">let show = true;</script>{#if show}{#snippet fetch()}<p>local</p>{/snippet}{@render fetch()}{/if}',
    ],
    [
      "contracts",
      "packages/contracts/src/probe.ts",
      "export function image(Image: string) { return { Image }; }",
    ],
    ["views", "packages/views/src/probe.css", '@import"./tokens.css";'],
    ["views", "packages/views/src/probe.css", '@import "./tokens.css";'],
    ["views", "packages/views/src/Probe.svelte", '<style>@import "./tokens.css";</style>'],
    [
      "views",
      "packages/views/src/probe.ts",
      "export function save(actions: { submit: () => void }) { actions.submit(); }",
    ],
    [
      "views",
      "packages/views/src/probe.ts",
      'export function save(actions: { submit: () => void }) { actions["submit"](); }',
    ],
    [
      "views",
      "packages/views/src/probe.ts",
      'const form = document.querySelector("form"); export function save(form: { submit: () => void }) { form.submit(); }',
    ],
    [
      "views",
      "packages/views/src/probe.ts",
      "export function save(actions: { requestSubmit: () => void }) { actions.requestSubmit(); }",
    ],
    [
      "views",
      "packages/views/src/Probe.svelte",
      '<script lang="ts">let { actions }: { actions: { submit: () => void } } = $props();</script><form onsubmit={(event) => { event.preventDefault(); actions.submit(); }}><button>Save</button></form>',
    ],
    [
      "views",
      "packages/views/src/probe.ts",
      "export function open(value: string) { return value; }",
    ],
    ["contracts", "packages/contracts/src/probe.test.ts", 'import { test } from "vitest";'],
    ["views", "packages/views/src/probe.spec.ts", 'import { test } from "vitest";'],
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
selfTestWalker();
selfTestWorkspaceDeclarations();
selfTestNodeRuntime();
const violations = (Object.keys(scopes) as Scope[]).flatMap((scope) => scan(scope));
if (violations.length) {
  console.error(violations.join("\n"));
  process.exitCode = 1;
} else {
  console.log("Architecture source scan passed");
}
