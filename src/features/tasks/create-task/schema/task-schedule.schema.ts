import { z } from "zod";

export const taskScheduleConstraints = {
  minimumDuration: "1",
  maximumDuration: "10000",
  step: "1",
} as const;

// These are form text conversions. The final command mapper retains backend-specific schedule rules.
export const taskScheduleSchema = z.object({
  durationDays: z
    .string()
    .transform((value) => (value ? Number(value) : undefined)),
  earliestStartDate: z.string().transform((value) => value || undefined),
});
export type TaskScheduleFormValues = z.input<typeof taskScheduleSchema>;
