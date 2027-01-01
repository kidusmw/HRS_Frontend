<script lang="ts">
  import { page } from "$app/state";

  let notFound = $derived(page.status === 404);
  let title = $derived(notFound ? "Page not found" : "Something went wrong");
</script>

<svelte:head>
  <title>{title} | StayFinder</title>
</svelte:head>

<section>
  <h1>{title}</h1>
  {#if notFound}
    <p>This address does not match an available page.</p>
  {:else}
    <p>The application could not load this page.</p>
  {/if}
  <a href="/" data-sveltekit-reload>Return to foundation home</a>
</section>
