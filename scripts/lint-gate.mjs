import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { relative, resolve, sep } from "node:path";
import process from "node:process";
import { pathToFileURL } from "node:url";

const baselinePath = "quality/lint-baseline.json";
const initialBase = "0b593b09c93acd91fc87bf025fcaacc7b134d761";
const hash = (value) => createHash("sha256").update(value).digest("hex");

export function key(entry) {
  return JSON.stringify([entry.path, entry.rule, entry.severity, entry.message, entry.anchor]);
}

export function indexEntries(entries) {
  if (!Array.isArray(entries)) throw new Error("Invalid baseline entries");
  const result = new Map();
  for (const entry of entries) {
    if (
      !entry ||
      typeof entry.path !== "string" ||
      !entry.path ||
      typeof entry.rule !== "string" ||
      !entry.rule ||
      !["error", "warning"].includes(entry.severity) ||
      typeof entry.message !== "string" ||
      !/^[0-9a-f]{64}$/.test(entry.anchor) ||
      !Number.isSafeInteger(entry.count) ||
      entry.count < 1
    ) {
      throw new Error("Invalid lint baseline entry");
    }
    const id = key(entry);
    if (result.has(id)) throw new Error("Duplicate lint baseline entry");
    result.set(id, entry);
  }
  return result;
}

export function differences(current, baseline) {
  const now = indexEntries(current);
  const allowed = indexEntries(baseline);
  const additions = [];
  const removed = [];
  for (const [id, entry] of now) {
    const count = entry.count - (allowed.get(id)?.count ?? 0);
    if (count > 0) additions.push({ ...entry, count });
  }
  for (const [id, entry] of allowed) {
    const count = entry.count - (now.get(id)?.count ?? 0);
    if (count > 0) removed.push({ ...entry, count });
  }
  return { additions, removed };
}

export function inventory(report, root, readSource = readFileSync) {
  if (
    !report ||
    !Array.isArray(report.diagnostics) ||
    !Number.isSafeInteger(report.number_of_files) ||
    report.number_of_files < 1 ||
    !Number.isSafeInteger(report.number_of_rules) ||
    report.number_of_rules < 1
  ) {
    throw new Error("Invalid or empty lint scan");
  }
  const entries = new Map();
  const sources = new Map();
  for (const diagnostic of report.diagnostics) {
    const { filename, code, severity, message, labels } = diagnostic;
    const line = labels?.[0]?.span?.line;
    if (
      typeof filename !== "string" ||
      typeof code !== "string" ||
      !code ||
      !["error", "warning"].includes(severity) ||
      typeof message !== "string" ||
      !Number.isSafeInteger(line) ||
      line < 1
    ) {
      throw new Error("Unrecognized lint diagnostic");
    }
    const absolute = resolve(root, filename);
    const path = relative(root, absolute).split(sep).join("/");
    if (!path || path === ".." || path.startsWith("../")) {
      throw new Error("Diagnostic outside repository: " + filename);
    }
    if (!sources.has(path)) {
      sources.set(path, readSource(absolute, "utf8").split(/\r?\n/));
    }
    const sourceLine = sources.get(path)[line - 1];
    if (typeof sourceLine !== "string") throw new Error("Invalid lint source location");
    const entry = {
      path,
      rule: code,
      severity,
      message,
      anchor: hash(sourceLine.trim()),
      count: 1,
    };
    const id = key(entry);
    if (entries.has(id)) entries.get(id).count += 1;
    else entries.set(id, entry);
  }
  const ordered = [...entries.entries()].sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0));
  return {
    version: 1,
    ruleCount: report.number_of_rules,
    entries: ordered.map(([, value]) => value),
  };
}

function readBaseline(text) {
  const baseline = JSON.parse(text);
  if (
    baseline.version !== 1 ||
    !Number.isSafeInteger(baseline.ruleCount) ||
    baseline.ruleCount < 1
  ) {
    throw new Error("Invalid lint baseline schema");
  }
  indexEntries(baseline.entries);
  return baseline;
}

function totals(entries) {
  return entries.reduce(
    (result, entry) => {
      result[entry.severity] += entry.count;
      return result;
    },
    { error: 0, warning: 0 },
  );
}

function show(label, entries) {
  for (const entry of entries) {
    console.error(
      label +
        ": " +
        entry.path +
        " " +
        entry.rule +
        " " +
        entry.severity +
        " ×" +
        entry.count +
        " — " +
        entry.message,
    );
  }
}

function main() {
  const root = process.cwd();
  const run = spawnSync("bun", ["run", "vp", "lint", ".", "--format", "json"], {
    cwd: root,
    encoding: "utf8",
    maxBuffer: 16 * 1024 * 1024,
  });
  if (run.error || ![0, 1].includes(run.status)) {
    throw new Error("Lint invocation failed: " + (run.error?.message ?? run.stderr));
  }
  const current = inventory(JSON.parse(run.stdout), root);
  const count = totals(current.entries);
  if ((run.status === 1 && count.error === 0) || (run.status === 0 && count.error > 0)) {
    throw new Error("Lint exit code disagrees with diagnostics");
  }
  if (process.argv[2] === "--capture") {
    console.log(JSON.stringify(current, null, 2));
    return;
  }
  if (process.argv.length !== 2) throw new Error("Unknown lint gate argument");
  const baseline = readBaseline(readFileSync(baselinePath, "utf8"));
  if (current.ruleCount < baseline.ruleCount) throw new Error("Lint rule count decreased");
  const comparison = differences(current.entries, baseline.entries);
  show("NEW", comparison.additions);
  show("STALE baseline entry; remove after fixing", comparison.removed);
  if (comparison.additions.length || comparison.removed.length) process.exitCode = 1;

  const base = process.env.LINT_BASE_REF;
  if (base) {
    if (!/^[0-9a-f]{40}$/.test(base)) throw new Error("Invalid PR base SHA");
    const parent = spawnSync("git", ["show", base + ":" + baselinePath], {
      cwd: root,
      encoding: "utf8",
      maxBuffer: 16 * 1024 * 1024,
    });
    if (parent.status !== 0) {
      if (base !== initialBase) throw new Error("Cannot read protected PR base baseline");
      console.log("Initial baseline introduction; independent review required.");
    } else {
      const prior = readBaseline(parent.stdout);
      const increase = differences(baseline.entries, prior.entries).additions;
      show("BASELINE GROWTH", increase);
      if (increase.length || baseline.ruleCount < prior.ruleCount) process.exitCode = 1;
    }
  }
  console.log("Tracked lint debt: " + count.error + " errors, " + count.warning + " warnings.");
  if (!process.exitCode)
    console.log("Lint regression gate passed; existing findings remain visible.");
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  try {
    main();
  } catch (error) {
    console.error(error);
    process.exitCode = 1;
  }
}
