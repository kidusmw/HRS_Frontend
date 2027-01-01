<script lang="ts">
  import "@stayfinder/views/theme.css";
  import { page } from "$app/state";
  import { onMount } from "svelte";
  import type { Snippet } from "svelte";

  let { children }: { children: Snippet } = $props();
  let theme = $state<"light" | "dark">("light");
  let experience = $state<"marketplace" | "partner" | "console">("marketplace");
  let ready = $state(false);
  let routeExperience = $derived.by(() => {
    const id = page.route.id;
    if (id?.startsWith("/(marketplace)/")) return "marketplace";
    if (id?.startsWith("/(partner)/")) return "partner";
    if (id?.startsWith("/(console)/")) return "console";
    return null;
  });

  onMount(() => {
    theme = window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
    try {
      const preference = localStorage.getItem("stayfinder-theme");
      if (preference === "light" || preference === "dark") theme = preference;
    } catch {
      // Storage may be unavailable; the current-session preference still works.
    }
    ready = true;
  });

  $effect(() => {
    if (!ready) return;
    document.documentElement.dataset.theme = theme;
    document.documentElement.dataset.experience = routeExperience ?? experience;
    try {
      localStorage.setItem("stayfinder-theme", theme);
    } catch {
      // Persistence is optional; never prevent rendering.
    }
  });
</script>

<header class="shell-header">
  <nav aria-label="Foundation navigation">
    <a href="/" data-sveltekit-reload>StayFinder</a>
    <a href="/foundation">Gallery</a>
    <a href="/foundation/console">Console preview</a>
    <a href="/foundation/partner">Partner preview</a>
    <a href="/foundation/marketplace">Marketplace preview</a>
  </nav>
  <div class="preferences">
    {#if routeExperience === null}
      <div class="preference">
        <label for="foundation-experience">Experience preview</label>
        <select id="foundation-experience" bind:value={experience}>
          <option value="marketplace">Marketplace</option>
          <option value="partner">Partner</option>
          <option value="console">Console</option>
        </select>
      </div>
    {/if}
    <div class="preference">
      <label for="foundation-theme">Theme</label>
      <select id="foundation-theme" bind:value={theme}>
        <option value="light">Light</option>
        <option value="dark">Dark</option>
      </select>
    </div>
  </div>
</header>
<main id="main-content">
  {@render children()}
</main>

<style>
  :global(body) {
    margin: 0;
    background: var(--sf-background);
    color: var(--sf-text);
    font-family: system-ui, sans-serif;
    line-height: 1.5;
  }
  :global(a) {
    color: var(--sf-brand);
  }
  :global(:focus-visible) {
    outline: 2px solid var(--sf-focus);
    outline-offset: 3px;
  }
  .shell-header {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: var(--sf-space);
    padding: var(--sf-space);
    background: var(--sf-surface);
    border-block-end: 1px solid var(--sf-border);
  }
  nav,
  .preferences {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: var(--sf-space);
  }
  nav a:first-child {
    font-weight: 700;
  }
  .preference {
    display: grid;
    gap: 0.25rem;
    font-size: 0.875rem;
  }
  select {
    color: var(--sf-text);
    background: var(--sf-surface);
    border: 1px solid var(--sf-border);
    border-radius: var(--sf-radius);
    font: inherit;
    min-block-size: 2.75rem;
    padding-inline: 0.5rem;
  }
  main {
    max-inline-size: 72rem;
    margin-inline: auto;
    padding: var(--sf-space);
  }
</style>
