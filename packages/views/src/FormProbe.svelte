<script lang="ts">
  import { createForm } from "@tanstack/svelte-form";

  let { onAccepted }: { onAccepted: (name: string) => void } = $props();

  const form = createForm(() => ({
    defaultValues: { name: "" },
    onSubmit: ({ value }) => onAccepted(value.name),
  }));
</script>

<form
  onsubmit={(event) => {
    event.preventDefault();
    void form.handleSubmit();
  }}
>
  <form.Field
    name="name"
    validators={{
      onChange: ({ value }) => (value.trim().length >= 3 ? undefined : "Name is too short"),
    }}
  >
    {#snippet children(field)}
      <label for="qualification-name">Guest name</label>
      <input
        id="qualification-name"
        value={field.state.value}
        oninput={(event) => field.handleChange(event.currentTarget.value)}
        onblur={field.handleBlur}
      />
      {#if field.state.meta.errors.length}
        <p role="alert">{field.state.meta.errors.join(", ")}</p>
      {/if}
    {/snippet}
  </form.Field>
  <button type="submit">Accept name</button>
</form>
