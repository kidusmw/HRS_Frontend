import assert from "node:assert/strict";
import { test } from "node:test";
import { inventory, differences, indexEntries } from "./lint-gate.mjs";

const report = (diagnostics) => ({ number_of_files: 2, number_of_rules: 10, diagnostics });
const finding = (line, overrides = {}) => ({
  filename: "src/example.ts",
  code: "typescript(no-explicit-any)",
  severity: "error",
  message: "Unexpected any",
  labels: [{ span: { line } }],
  ...overrides,
});
const scan = (diagnostics, source) =>
  inventory(report(diagnostics), process.cwd(), () => source).entries;

test("identical diagnostics pass, including harmless line shifts", () => {
  const baseline = scan([finding(1)], "const a: any = 0;");
  const current = scan([finding(2)], "// comment\nconst a: any = 0;");
  assert.deepEqual(differences(current, baseline), { additions: [], removed: [] });
});

test("a new error cannot be hidden by deleting an unrelated one", () => {
  const baseline = scan([finding(1)], "const a: any = 0;");
  const current = scan([finding(1)], "const b: any = 0;");
  const diff = differences(current, baseline);
  assert.equal(diff.additions.length, 1);
  assert.equal(diff.removed.length, 1);
});

test("warning, severity change, and duplicate occurrences are detected", () => {
  const baseline = scan([finding(1)], "const a: any = 0;");
  const current = scan(
    [finding(1), finding(1), finding(1, { severity: "warning" })],
    "const a: any = 0;",
  );
  assert.equal(differences(current, baseline).additions.length, 2);
});

test("fixed findings require baseline shrinkage", () => {
  const baseline = scan([finding(1)], "const a: any = 0;");
  assert.equal(differences([], baseline).removed.length, 1);
  assert.equal(differences([], baseline).additions.length, 0);
});

test("invalid scans, invalid entries and external paths fail closed", () => {
  assert.throws(() => inventory({ diagnostics: [] }, process.cwd()));
  assert.throws(() => scan([finding(1, { filename: "../outside.ts" })], "x"));
  assert.throws(() => scan([finding(3)], "x"));
  assert.throws(() => indexEntries([{ count: 0 }]));
});
