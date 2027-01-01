<script lang="ts">
  import FoundationView from "@stayfinder/views/foundation";
  import { foundationViewSchema } from "@stayfinder/contracts/view";
</script>

<svelte:head>
  <title>Foundation gallery | StayFinder</title>
</svelte:head>

<p>Internal component gallery. Experience previews do not grant access to product routes.</p>
<FoundationView model={foundationViewSchema.parse({ title: "Foundation route" })} />
<a href="/" data-sveltekit-reload>Home</a>
<a href="/login" data-sveltekit-reload>Legacy sign-in (coexistence trial)</a>
