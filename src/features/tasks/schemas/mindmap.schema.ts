import { z } from "zod";
export const mindmapSchema = z.object({
  direction: z.enum(["LR", "TB"]).optional(),
  positions: z
    .object({
      LR: z
        .record(z.string(), z.object({ x: z.number(), y: z.number() }))
        .optional(),
      TB: z
        .record(z.string(), z.object({ x: z.number(), y: z.number() }))
        .optional(),
    })
    .optional(),
  viewport: z
    .object({
      x: z.number(),
      y: z.number(),
      zoom: z.number().positive(),
    })
    .optional(),
});
