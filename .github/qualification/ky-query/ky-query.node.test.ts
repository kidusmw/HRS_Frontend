import { expect, test } from "vite-plus/test";
import { QueryClient } from "@tanstack/query-core";
import ky, { HTTPError } from "ky";
import { http, HttpResponse } from "msw/http";
import { setupServer } from "msw/node";
import { foundationViewSchema } from "@stayfinder/contracts/view";

const url = "https://stayfinder.invalid/qualification/query";
const transport = ky.create({ retry: 0 });

function client() {
  return new QueryClient({
    defaultOptions: {
      queries: {
        retry: (count, error) =>
          count < 2 && error instanceof HTTPError && error.response.status >= 500,
        retryDelay: 0,
        refetchOnWindowFocus: false,
        refetchOnReconnect: false,
      },
      mutations: { retry: false },
    },
  });
}

test("Query owns bounded read retries; Ky does not retry", async () => {
  let calls = 0;
  let status = 503;
  const server = setupServer(
    http.get(url, () => {
      calls += 1;
      if (status === 200 || (status === 503 && calls === 3)) {
        return HttpResponse.json({ title: "Recovered" });
      }
      return new HttpResponse(null, { status });
    }),
    http.post(url, () => {
      calls += 1;
      return new HttpResponse(null, { status: 503 });
    }),
  );
  const query = client();
  server.listen({ onUnhandledFrame: "error" });
  try {
    const queryFn = async ({ signal }: { signal: AbortSignal }) =>
      foundationViewSchema.parse(await transport.get(url, { signal }).json());
    expect(await query.fetchQuery({ queryKey: ["transient"], queryFn })).toEqual({
      title: "Recovered",
    });
    expect(calls).toBe(3);

    calls = 0;
    status = 502;
    await expect(query.fetchQuery({ queryKey: ["persistent"], queryFn })).rejects.toThrow();
    expect(calls).toBe(3);

    for (const code of [401, 403, 409, 419, 422]) {
      calls = 0;
      status = code;
      await expect(query.fetchQuery({ queryKey: [code], queryFn })).rejects.toThrow();
      expect(calls).toBe(1);
    }

    calls = 0;
    status = 503;
    await expect(transport.get(url)).rejects.toThrow();
    expect(calls).toBe(1);

    calls = 0;
    await expect(transport.post(url)).rejects.toThrow();
    expect(calls).toBe(1);

    calls = 0;
    status = 200;
    expect(await query.fetchQuery({ queryKey: ["success"], queryFn })).toEqual({
      title: "Recovered",
    });
    expect(calls).toBe(1);
  } finally {
    query.clear();
    server.close();
  }
});

test("malformed successful payloads are not retried", async () => {
  let calls = 0;
  const server = setupServer(
    http.get(url, () => {
      calls += 1;
      return HttpResponse.json({ title: "" });
    }),
  );
  const query = client();
  server.listen({ onUnhandledFrame: "error" });
  try {
    await expect(
      query.fetchQuery({
        queryKey: ["invalid"],
        queryFn: async ({ signal }) =>
          foundationViewSchema.parse(await transport.get(url, { signal }).json()),
      }),
    ).rejects.toThrow();
    expect(calls).toBe(1);
  } finally {
    query.clear();
    server.close();
  }
});
