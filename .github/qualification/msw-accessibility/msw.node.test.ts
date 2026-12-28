import { createServer } from "node:http";
import { expect, test, vi } from "vite-plus/test";
import { http, HttpResponse } from "msw/http";
import { setupServer } from "msw/node";

test("MSW Node intercepts a JSON contract and rejects unhandled requests", async () => {
  let networkCalls = 0;
  const origin = createServer((_request, response) => {
    networkCalls += 1;
    response.writeHead(200).end("unexpected network access");
  });
  await new Promise<void>((resolve) => origin.listen(0, "127.0.0.1", resolve));
  const address = origin.address();
  if (!address || typeof address === "string") {
    origin.close();
    throw new Error("Qualification origin did not bind");
  }
  const url = `http://127.0.0.1:${address.port}/qualification`;
  let calls = 0;
  const server = setupServer(
    http.get(url, () => {
      calls += 1;
      return HttpResponse.json({ title: "Mocked qualification" });
    }),
  );
  const diagnostics = vi.spyOn(console, "error");
  try {
    server.listen({ onUnhandledFrame: "error" });
    const response = await fetch(url);
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ title: "Mocked qualification" });
    expect(calls).toBe(1);
    await expect(fetch(url + "/unexpected")).rejects.toThrow();
    expect(diagnostics.mock.calls.flat().join(" ")).toContain("matching request handler");
    expect(networkCalls).toBe(0);
  } finally {
    diagnostics.mockRestore();
    server.close();
    await new Promise<void>((resolve, reject) => {
      origin.close((error) => (error ? reject(error) : resolve()));
    });
  }
});
