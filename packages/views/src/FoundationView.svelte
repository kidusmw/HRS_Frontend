<script lang="ts">
  import { Dialog } from "bits-ui";
  import type { FoundationView } from "@stayfinder/contracts/view";

  let { model }: { model: FoundationView } = $props();
</script>

<section>
  <h1>{model.title}</h1>
  <Dialog.Root>
    <Dialog.Trigger>Open details</Dialog.Trigger>
    <Dialog.Portal>
      <Dialog.Overlay />
      <Dialog.Content>
        <Dialog.Title>Foundation details</Dialog.Title>
        <Dialog.Description>Portable view compatibility check.</Dialog.Description>
        <Dialog.Close>Close details</Dialog.Close>
      </Dialog.Content>
    </Dialog.Portal>
  </Dialog.Root>
</section>

<style>
  section {
    padding: 1rem;
  }
</style>
