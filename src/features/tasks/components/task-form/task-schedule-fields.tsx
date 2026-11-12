"use client";
import { DatePicker } from "@/shared/ui/date-picker";
import { Input } from "@/shared/ui/input";
import type { TaskBundleInput } from "../../api/task-bundle-api";
import {
  taskScheduleConstraints,
  taskScheduleSchema,
} from "../../schemas/task-schedule.schema";
type Schedule = Pick<
  TaskBundleInput["task"],
  | "durationDays"
  | "earliestStartDate"
  | "manualStartDate"
  | "manualFinishDate"
  | "manualScheduleReason"
>;
export function TaskScheduleFields({
  value,
  onChange,
  taskPlanning = false,
}: {
  value: Schedule;
  taskPlanning?: boolean;
  onChange: (value: Schedule) => void;
}) {
  return (
    <div className="form-grid grid grid-cols-[1fr_1fr] gap-4.5 [@media(max-width:600px)]:grid-cols-[1fr]">
      <label>
        Duration (days)
        <Input
          type="number"
          min={taskScheduleConstraints.minimumDuration}
          max={taskScheduleConstraints.maximumDuration}
          step={taskScheduleConstraints.step}
          value={value.durationDays ?? ""}
          onChange={(e) =>
            onChange({
              ...value,
              durationDays: taskScheduleSchema.shape.durationDays.parse(
                e.target.value,
              ),
            })
          }
        />
      </label>
      <label>
        Earliest start
        <DatePicker
          value={value.earliestStartDate ?? ""}
          onValueChange={(date) =>
            onChange({
              ...value,
              earliestStartDate: date || null,
            })
          }
        />
      </label>
      {(["manualStartDate", "manualFinishDate"] as const).map((key) => (
        <label key={key}>
          {key === "manualStartDate" ? "Manual start" : "Manual finish"}
          <DatePicker
            value={value[key] ?? ""}
            onValueChange={(date) =>
              onChange({ ...value, [key]: date || null })
            }
          />
        </label>
      ))}
      {taskPlanning && (
        <label>
          Schedule justification (when required)
          <Input
            maxLength={2000}
            value={value.manualScheduleReason ?? ""}
            onChange={(event) =>
              onChange({
                ...value,
                manualScheduleReason: event.target.value || undefined,
              })
            }
          />
        </label>
      )}
    </div>
  );
}
