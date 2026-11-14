import { z } from "zod";
export const mindmapSchema = z.object({
  direction: z.enum(["LR", "TB"]).optional(),
  viewport: z
    .object({
      x: z.number(),
      y: z.number(),
      zoom: z.number().positive(),
    })
    .optional(),
});
