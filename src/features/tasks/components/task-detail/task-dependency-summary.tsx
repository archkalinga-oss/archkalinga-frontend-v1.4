"use client";
import { useAppSelector } from "@/store/hooks";
import type { TaskBundleInput } from "../../api/task-bundle-api";
export function TaskDependencySummary({
  taskTitle,
  dependency,
}: {
  projectId: string;
  taskTitle: string;
  dependency: TaskBundleInput["taskDependencies"][number];
}) {
  const predecessor = useAppSelector(
    (s) => s.tasks.entities[dependency.predecessorTaskId],
  );
  return (
    <div className="min-w-0 flex-1">
      <strong className="block text-sm">
        {predecessor?.title ?? "Task on another page"} →{" "}
        {taskTitle || "New task"}
      </strong>
      <p className="mt-1 text-xs text-slate-500">
        {
          {
            FS: "Finish to start",
            SS: "Start to start",
            FF: "Finish to finish",
            SF: "Start to finish",
          }[dependency.type]
        }{" "}
        · {dependency.lagDays} days lag
      </p>
    </div>
  );
}
