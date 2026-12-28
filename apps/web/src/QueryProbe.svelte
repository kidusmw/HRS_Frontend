<script lang="ts">
  import { createQuery } from "@tanstack/svelte-query";

  const query = createQuery(() => ({
    queryKey: ["qualification-browser"],
    queryFn: async () => "Query browser qualification",
    retry: false,
  }));
</script>

{#if query.isSuccess}
  <p>{query.data}</p>
{:else}
  <p>Query loading</p>
{/if}
