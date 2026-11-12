"use client";
import { userMessage } from "@/shared/lib/user-message";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { ChartNoAxesCombined, ListChecks } from "lucide-react";
import { useEffect } from "react";
import { loadProjectSummary } from "../thunks/project-thunks";
export function ProjectSummary({ projectId }: { projectId: string }) {
  const dispatch = useAppDispatch();
  const summary = useAppSelector((s) => s.projects.summary);
  const error = useAppSelector((s) => s.projects.error);
  const taskVersion = useAppSelector((s) => s.tasks.version);
  useEffect(() => {
    const pending = dispatch(loadProjectSummary(projectId));
    return () => pending.abort();
  }, [dispatch, projectId, taskVersion]);
  if (!summary)
    return (
      <p role={error ? "alert" : "status"} className="text-sm text-slate-500">
        {error
          ? userMessage(
              error,
              "Your project overview couldn’t be loaded. Please try again.",
            )
          : "Loading project overview…"}
      </p>
    );
  const progress = summary.projectPercent;
  return (
    <section
      className="connected-summary grid grid-cols-2 gap-4.5 [@media(max-width:650px)]:grid-cols-[1fr] [@media(max-width:650px)]:gap-3"
      aria-label="Project overview"
    >
      <article className="project-metric bg-white bg-none border border-solid border-(--border) rounded-[10px] pt-5.75 pr-6 pb-5.75 pl-6 min-w-0 [&_strong]:block [&_strong]:mt-4 [&_strong]:text-[30px] [&_strong]:font-[650] [&_strong]:tracking-[-1px] [&_strong]:text-[#233044] [&_p]:mt-2 [&_p]:text-[12px] [&_p]:text-(--muted) [&_.progress-track]:mt-3.5 [&_.progress-track]:h-1.25 [&_.progress-track_span]:bg-[#537f70] [&_.progress-track_span]:bg-none [@media(max-width:650px)]:p-4.5">
        <div className="project-metric-heading flex items-center gap-2 text-(--muted) text-[12px]">
          <ListChecks size={16} aria-hidden="true" />
          <span>Visible tasks</span>
        </div>
        <strong>{summary.total}</strong>
        <p>Tasks you can access in this project.</p>
      </article>
      <article className="project-metric bg-white bg-none border border-solid border-(--border) rounded-[10px] pt-5.75 pr-6 pb-5.75 pl-6 min-w-0 [&_strong]:block [&_strong]:mt-4 [&_strong]:text-[30px] [&_strong]:font-[650] [&_strong]:tracking-[-1px] [&_strong]:text-[#233044] [&_p]:mt-2 [&_p]:text-[12px] [&_p]:text-(--muted) [&_.progress-track]:mt-3.5 [&_.progress-track]:h-1.25 [&_.progress-track_span]:bg-[#537f70] [&_.progress-track_span]:bg-none [@media(max-width:650px)]:p-4.5">
        <div className="project-metric-heading flex items-center gap-2 text-(--muted) text-[12px]">
          <ChartNoAxesCombined size={16} aria-hidden="true" />
          <span>Overall progress</span>
        </div>
        <strong>
          {progress === undefined ? "Unavailable" : `${Math.round(progress)}%`}
        </strong>
        {progress !== undefined && (
          <progress
            aria-label="Overall project progress"
            value={progress}
            max={100}
            className="block h-1.25 w-full overflow-hidden rounded-lg border-0 bg-[#eceef2] appearance-none [&::-webkit-progress-bar]:rounded-lg [&::-webkit-progress-bar]:bg-[#eceef2] [&::-webkit-progress-value]:rounded-lg [&::-webkit-progress-value]:bg-[#45bf80] [&::-moz-progress-bar]:rounded-lg [&::-moz-progress-bar]:bg-[#45bf80]"
          />
        )}
        <p>Includes all work contributing to this project.</p>
      </article>
    </section>
  );
}
