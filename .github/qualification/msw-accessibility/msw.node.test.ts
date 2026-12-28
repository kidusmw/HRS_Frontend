import { expect, test } from "vite-plus/test";
import { http, HttpResponse } from "msw";
import { setupServer } from "msw/node";

test("MSW Node intercepts a JSON contract and rejects unhandled requests", async () => {
  const url = "https://stayfinder.invalid/qualification";
  let calls = 0;
  const server = setupServer(
    http.get(url, () => {
      calls += 1;
      return HttpResponse.json({ title: "Mocked qualification" });
    }),
  );
  server.listen({ onUnhandledRequest: "error" });
  try {
    const response = await fetch(url);
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ title: "Mocked qualification" });
    expect(calls).toBe(1);
    await expect(fetch(url + "/unexpected")).rejects.toThrow();
  } finally {
    server.close();
  }
});
