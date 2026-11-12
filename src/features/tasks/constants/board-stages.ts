import { ChecklistStage } from "../enums/checklist-stage";
export const boardStages = [
  {
    id: ChecklistStage.Todo,
    label: "To do",
    dot: "bg-slate-500",
    badge: "bg-slate-200/75 text-slate-800",
  },
  {
    id: ChecklistStage.InProgress,
    label: "In progress",
    dot: "bg-blue-600",
    badge: "bg-blue-100 text-blue-900",
  },
  {
    id: ChecklistStage.InReview,
    label: "In review",
    dot: "bg-violet-600",
    badge: "bg-violet-100 text-violet-900",
  },
  {
    id: ChecklistStage.Done,
    label: "Done",
    dot: "bg-emerald-600",
    badge: "bg-emerald-100 text-emerald-900",
  },
] as const;
