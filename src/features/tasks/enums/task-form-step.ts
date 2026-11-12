export const TaskFormStep = {
  Details: 0,
  Assignments: 1,
  Schedule: 2,
  Inputs: 3,
  Checklists: 4,
  Review: 5,
} as const;
export const taskFormStepLabels = [
  "Task details",
  "Assign members",
  "Schedule",
  "Input documents",
  "Checklists",
  "Review",
] as const;
