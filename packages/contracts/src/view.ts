import { z } from "zod";

export const foundationViewSchema = z.object({
  title: z.string().min(1),
});

export type FoundationView = z.infer<typeof foundationViewSchema>;
