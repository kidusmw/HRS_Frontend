import { hydrate, tick } from "svelte";
import { foundationViewSchema } from "@stayfinder/contracts/view";
import Fixture from "./Fixture.svelte";

const target = document.getElementById("portable-root");
const data = document.getElementById("portable-data");
const output = document.getElementById("portable-output");
if (!target || !data || !output) throw new Error("Missing portable fixture elements");
const model = foundationViewSchema.parse(JSON.parse(data.textContent ?? ""));
let submissions = 0;
hydrate(Fixture, {
  target,
  props: {
    model,
    onAccepted: (name) => {
      submissions += 1;
      output.textContent = submissions + ": " + name;
    },
  },
});
await tick();
target.dataset.hydrated = "true";
