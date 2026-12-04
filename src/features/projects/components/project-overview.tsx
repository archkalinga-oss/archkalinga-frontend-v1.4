"use client";
import { decodeDisplayText } from "@/shared/lib/normalize-text";

import { userMessage } from "@/shared/lib/user-message";

import { useAppDispatch, useAppSelector } from "@/store/hooks";
import dynamic from "next/dynamic";
import { Suspense, useEffect } from "react";
import { loadProjectTasks } from "@/features/tasks/thunks/task-thunks";
import styles from "./project-overview.module.css";
import { ProjectSummary } from "./project-summary";
const GanttWorkspace = dynamic(
  () => import("@/features/scheduling/components/gantt-workspace"),
  { ssr: false, loading: () => <p>Loading timeline…</p> },
);

export function ProjectOverview({ projectId }: { projectId: string }) {
  const dispatch = useAppDispatch();
  const taskVersion = useAppSelector((s) => s.tasks.version);
  useEffect(() => {
    const request = dispatch(loadProjectTasks({ projectId }));
    return () => request.abort();
  }, [dispatch, projectId, taskVersion]);
  const { current, error } = useAppSelector((s) => s.projects);
  return (
    <div className={styles.dashboard}>
      {error && (
        <p
          role="alert"
          className="error [padding:12px_15px] [background:#fff0ef] [color:#a33e3b] [border:1px_solid_#f5d8d5] [border-radius:7px] [overflow-wrap:anywhere]"
        >
          {userMessage(
            error,
            "We couldn’t load the latest project information. Please try again.",
          )}
        </p>
      )}
      <header className={styles.header}>
        <p className={styles.eyebrow}>Project dashboard</p>
        <h1>{decodeDisplayText(current?.name ?? "Project workspace")}</h1>
        {current?.description && (
          <p className={styles.description}>
            {decodeDisplayText(current.description)}
          </p>
        )}
      </header>
      <section aria-labelledby="summary-heading">
        <h2 id="summary-heading" className="sr-only">
          Project summary
        </h2>
        <ProjectSummary projectId={projectId} />
      </section>
      <section
        id="timeline"
        aria-label="Project timeline"
        className={styles.timeline}
      >
        <Suspense fallback={<p>Loading timeline…</p>}>
          <GanttWorkspace key={projectId} projectId={projectId} />
        </Suspense>
      </section>
    </div>
  );
}
