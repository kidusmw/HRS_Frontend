<script lang="ts">
  import FoundationView from "@stayfinder/views/foundation";
  import FormProbe from "@stayfinder/views/form-probe";
  import TableProbe from "@stayfinder/views/table-probe";
  import type { FoundationView as ViewModel } from "@stayfinder/contracts/view";

  let { model, onAccepted }: { model: ViewModel; onAccepted: (name: string) => void } = $props();
</script>

<FoundationView {model} />
<FormProbe {onAccepted} />
<TableProbe />
