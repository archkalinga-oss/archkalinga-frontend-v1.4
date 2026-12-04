"use client";
import { decodeDisplayText } from "@/shared/lib/normalize-text";

import type { TaskBundleInput } from "@/features/tasks/api/task-bundle-api";
export function ScheduleSummary({
  value,
}: {
  value: Pick<
    TaskBundleInput["task"],
    | "durationDays"
    | "earliestStartDate"
    | "manualStartDate"
    | "manualFinishDate"
  >;
}) {
  return (
    <dl className="wizard-schedule flex flex-wrap gap-y-3 gap-x-6 m-0 [&_dt]:text-[12px] [&_dt]:text-[#687386] [&_dd]:mt-1 [&_dd]:mr-0 [&_dd]:mb-0 [&_dd]:ml-0">
      {value.durationDays !== undefined && (
        <div>
          <dt>Duration</dt>
          <dd>{value.durationDays} days</dd>
        </div>
      )}
      {value.earliestStartDate && (
        <div>
          <dt>Earliest start</dt>
          <dd>{decodeDisplayText(value.earliestStartDate)}</dd>
        </div>
      )}
      {value.manualStartDate && (
        <div>
          <dt>Manual start</dt>
          <dd>{decodeDisplayText(value.manualStartDate)}</dd>
        </div>
      )}
      {value.manualFinishDate && (
        <div>
          <dt>Manual finish</dt>
          <dd>{decodeDisplayText(value.manualFinishDate)}</dd>
        </div>
      )}
    </dl>
  );
}
