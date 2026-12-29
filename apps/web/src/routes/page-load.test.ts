import { expect, test } from "vitest";
import { load } from "./+page";

test("foundation route exposes the title expected by the portable view", () => {
  expect(load).toBeTypeOf("function");
  // The route has no event dependencies; call through its declared load signature.
  expect(load({} as Parameters<typeof load>[0])).toEqual({ title: "StayFinder foundation" });
});
