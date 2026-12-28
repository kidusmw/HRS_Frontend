<script lang="ts">
  import {
    columnFilteringFeature,
    createFilteredRowModel,
    createSortedRowModel,
    createTable,
    filterFn_includesString,
    rowSortingFeature,
    sortFn_text,
    tableFeatures,
  } from "@tanstack/svelte-table";
  import type { ColumnDef } from "@tanstack/svelte-table";

  type Entry = { name: string };

  const features = tableFeatures({
    columnFilteringFeature,
    filteredRowModel: createFilteredRowModel(),
    filterFns: { includesString: filterFn_includesString },
    rowSortingFeature,
    sortedRowModel: createSortedRowModel(),
    sortFns: { text: sortFn_text },
  });
  const columns: Array<ColumnDef<typeof features, Entry>> = [
    { accessorKey: "name", header: "Guest", filterFn: "includesString", sortFn: "text" },
  ];
  let data = $state<Entry[]>([{ name: "Zara" }, { name: "Ada" }, { name: "Mira" }]);
  const table = createTable({
    features,
    columns,
    get data() {
      return data;
    },
  });
</script>

<label for="qualification-filter">Filter guests</label>
<input
  id="qualification-filter"
  oninput={(event) => table.getColumn("name")?.setFilterValue(event.currentTarget.value)}
/>
<button type="button" onclick={() => table.setSorting([{ id: "name", desc: false }])}>
  Sort ascending
</button>
<button type="button" onclick={() => (data = [...data, { name: "Amara" }])}>Add row</button>
<table>
  <caption>
    Qualification guests
  </caption>
  <thead>
    <tr>
      <th scope="col">Guest</th>
    </tr>
  </thead>
  <tbody>
    {#each table.getRowModel().rows as row (row.id)}
      <tr>
        <td>{row.original.name}</td>
      </tr>
    {/each}
  </tbody>
</table>
