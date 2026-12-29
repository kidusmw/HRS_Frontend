import { expect, test } from "vitest";
import { foundationViewSchema } from "./view";

test("validates the portable foundation view contract", () => {
  expect(foundationViewSchema.parse({ title: "Hotel" })).toEqual({ title: "Hotel" });
  expect(foundationViewSchema.safeParse({ title: "" }).success).toBe(false);
  expect(foundationViewSchema.safeParse({ title: 42 }).success).toBe(false);
});
