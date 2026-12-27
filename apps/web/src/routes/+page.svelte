<script lang="ts">
  import FoundationView from "@stayfinder/views/foundation";
  import { foundationViewSchema } from "@stayfinder/contracts/view";
  import type { PageData } from "./$types";

  let { data }: { data: PageData } = $props();
</script>

<FoundationView model={foundationViewSchema.parse(data)} />
<a href="/foundation">Foundation route</a>
