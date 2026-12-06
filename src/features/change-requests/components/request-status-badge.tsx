import { requestStatusLabels } from "../enums/change-request";

const tones = {
  OPEN: "bg-blue-50 text-blue-800 ring-blue-200",
  ESCALATED: "bg-violet-50 text-violet-800 ring-violet-200",
  AWAITING_WORK: "bg-amber-50 text-amber-900 ring-amber-200",
  RESOLUTION_PROPOSED: "bg-teal-50 text-teal-800 ring-teal-200",
  RESOLVED: "bg-emerald-50 text-emerald-800 ring-emerald-200",
  CLOSED: "bg-slate-100 text-slate-700 ring-slate-200",
};
export function RequestStatusBadge({
  status,
}: {
  status: keyof typeof requestStatusLabels;
}) {
  return (
    <span
      className={`inline-flex shrink-0 items-center rounded-full px-3 py-1 text-xs font-medium ring-1 ring-inset ${tones[status]}`}
    >
      {requestStatusLabels[status]}
    </span>
  );
}
