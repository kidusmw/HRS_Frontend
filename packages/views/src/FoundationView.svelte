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
      <Dialog.Content class="stayfinder-foundation-dialog">
        <Dialog.Title>Foundation details</Dialog.Title>
        <Dialog.Description>Portable view compatibility check.</Dialog.Description>
        <Dialog.Close>Close details</Dialog.Close>
      </Dialog.Content>
    </Dialog.Portal>
  </Dialog.Root>
</section>

<style>
  section {
    padding: var(--sf-space, 1rem);
  }
  :global(.stayfinder-foundation-dialog) {
    background: var(--sf-surface, #ffffff);
    color: var(--sf-text, #17212b);
    border: 1px solid var(--sf-border, #a9b4c0);
    border-radius: var(--sf-radius, 0.5rem);
    padding: var(--sf-space, 1rem);
  }
</style>
