import { z } from "zod";

export const checklistCreationConstraints = {
  title: 1000,
  description: 10000,
  deliverableName: 160,
  deliverableDescription: 4000,
  deliverables: 25,
} as const;

// Each stage validates only what its existing submission boundary validated.
// Length/count constraints remain native/collection controls, not a second final bundle validator.
export const checklistCreationSchema = z.object({
  title: z.string().trim().min(1, "Enter a checklist title."),
  deliverables: z.array(
    z.object({
      name: z
        .string()
        .trim()
        .min(1, "Enter a name for each deliverable or remove the empty row."),
    }),
  ),
});
export type ChecklistCreationFormValues = z.infer<
  typeof checklistCreationSchema
>;
