import { expect, test } from "vite-plus/test";
import { QueryClient, QueryClientProvider } from "@tanstack/svelte-query";
import { createRawSnippet } from "svelte";
import QueryProbe from "./QueryProbe.svelte";
import { mount, unmount } from "svelte";

test("Svelte Query resolves data in the actual Kit browser configuration", async () => {
  const query = new QueryClient();
  const target = document.createElement("div");
  document.body.append(target);
  const children = createRawSnippet(() => ({
    render: () => "<div></div>",
    setup: (element) => {
      const component = mount(QueryProbe, { target: element });
      return () => {
        void unmount(component);
      };
    },
  }));
  const provider = mount(QueryClientProvider, { target, props: { client: query, children } });
  try {
    await expect.poll(() => target.textContent).toContain("Query browser qualification");
  } finally {
    await unmount(provider);
    target.remove();
    query.clear();
  }
});
