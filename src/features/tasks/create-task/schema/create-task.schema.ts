import { z } from "zod";
export const createTaskSchema = z.object({
  title: z.string().trim().min(1, "Enter a task title").max(300),
  description: z.string().max(20000),
});

export type CreateTaskFormValues = z.infer<typeof createTaskSchema>;
