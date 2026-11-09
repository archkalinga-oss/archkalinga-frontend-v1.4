import { z } from "zod";

export const creationNameMaximumLength = 160;
export const projectDescriptionMaximumLength = 10000;

// Keep the draft untrimmed. Only the request mapping trims names; native controls retain
// their existing validation messages and the shared DatePicker owns civil-date validity.
export const createWorkspaceSchema = z.object({
  name: z
    .string()
    .max(creationNameMaximumLength)
    .refine((value) => !!value.trim()),
});
export const createProjectSchema = createWorkspaceSchema.extend({
  description: z.string().max(projectDescriptionMaximumLength),
  start: z.string(),
  finish: z.string(),
});
export type CreateWorkspaceFormValues = z.infer<typeof createWorkspaceSchema>;
export type CreateProjectFormValues = z.infer<typeof createProjectSchema>;
