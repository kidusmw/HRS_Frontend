import { expect, test } from "vite-plus/test";
import { BaseTransport, initializeFaro } from "@grafana/faro-web-sdk";
import type { TransportItem } from "@grafana/faro-web-sdk";

class MemoryTransport extends BaseTransport {
  readonly name = "stayfinder-qualification-memory";
  readonly version = "1.0.0";
  readonly items: TransportItem[] = [];

  async send(item: TransportItem): Promise<void> {
    this.items.push(structuredClone(item));
  }
}

test("Faro sends only allowlisted synthetic events to a local memory transport", async () => {
  const transport = new MemoryTransport();
  const app = { name: "stayfinder-qualification", version: "1.0.0", environment: "test" };
  const secret = "synthetic-sensitive-value";
  const faro = initializeFaro({
    app,
    isolate: true,
    preventGlobalExposure: true,
    instrumentations: [],
    transports: [transport],
    batching: { enabled: false },
    beforeSend: (item) => {
      if (item.type !== "event" || !("name" in item.payload)) {
        return null;
      }
      if (item.payload.name !== "qualification") {
        return null;
      }
      return {
        type: item.type,
        meta: { app },
        payload: {
          name: "qualification",
          timestamp: new Date().toISOString(),
          attributes: { route: "foundation", outcome: "success" },
        },
      };
    },
  });
  try {
    faro.api.pushEvent("unapproved", { token: secret });
    faro.api.pushError(new Error(secret));
    faro.api.pushLog([secret]);
    faro.api.pushEvent("qualification", { token: secret, route: secret });
    await expect.poll(() => transport.items.length).toBe(1);
    const item = transport.items[0];
    expect(item?.meta).toEqual({ app });
    expect(item?.payload).toMatchObject({
      name: "qualification",
      attributes: { route: "foundation", outcome: "success" },
    });
    expect(JSON.stringify(transport.items)).not.toContain(secret);
    faro.pause();
    faro.api.pushEvent("qualification", { token: "paused-synthetic-value" });
    expect(transport.items).toHaveLength(1);
  } finally {
    faro.pause();
  }
});
