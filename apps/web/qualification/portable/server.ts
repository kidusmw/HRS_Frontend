import { render } from "svelte/server";
import { foundationViewSchema } from "@stayfinder/contracts/view";
import Fixture from "./Fixture.svelte";

export function renderFixture(title: string) {
  const model = foundationViewSchema.parse({ title });
  const result = render(Fixture, {
    props: {
      model,
      onAccepted: () => {
        throw new Error("Submission must not occur during server rendering");
      },
    },
  });
  return { model, head: result.head, body: result.body };
}
