<script lang="ts">
  import { page } from "$app/state";
</script>

<svelte:head>
  <title>{page.status === 404 ? "Page not found" : "Something went wrong"} | StayFinder</title>
</svelte:head>

<section>
  <h1>{page.status === 404 ? "Page not found" : "Something went wrong"}</h1>
  <p>{page.status === 404 ? "This address does not match an available page." : "The application could not load this page."}</p>
  <a href="/">Return to foundation home</a>
</section>
