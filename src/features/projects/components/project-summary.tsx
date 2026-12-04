"use client";
import { decodeDisplayText } from "@/shared/lib/normalize-text";

import { userMessage } from "@/shared/lib/user-message";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import {
  ChartNoAxesCombined,
  ListChecks,
  CalendarDays,
  GitBranch,
} from "lucide-react";
import { parseLocalDate } from "@/features/scheduling/utils/gantt-adapter";
import styles from "./project-summary.module.css";
import { useEffect } from "react";
import { loadProjectSummary } from "../thunks/project-thunks";
export function ProjectSummary({ projectId }: { projectId: string }) {
  const dispatch = useAppDispatch();
  const summary = useAppSelector((s) => s.projects.summary);
  const schedule = useAppSelector((s) => s.scheduling);
  const projection = schedule.projection;
  const items = projection?.items ?? [];
  const finish = items.reduce<string | undefined>(
    (latest, item) =>
      !latest || item.earlyFinish > latest ? item.earlyFinish : latest,
    undefined,
  );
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
              "Your project summary couldn’t be loaded. Please try again.",
            )
          : "Loading project summary…"}
      </p>
    );
  const progress = summary.projectPercent;
  return (
    <section className={styles.cards} aria-label="Project summary">
      <article className={styles.card}>
        <div className={styles.label}>
          <ListChecks size={16} aria-hidden="true" />
          <span>Visible tasks</span>
        </div>
        <strong>{summary.total}</strong>
        <p>Accessible project tasks</p>
      </article>
      <article className={styles.card}>
        <div className={styles.label}>
          <ChartNoAxesCombined size={16} aria-hidden="true" />
          <span>Overall progress</span>
        </div>
        <strong>
          {decodeDisplayText(
            progress === undefined ? "Unavailable" : `${Math.round(progress)}%`,
          )}
        </strong>
        {progress !== undefined && (
          <progress
            aria-label="Overall project progress"
            value={progress}
            max={100}
            className={styles.progress}
          />
        )}
        <p>Across all contributing work</p>
      </article>
      <article className={styles.card}>
        <div className={styles.label}>
          <CalendarDays size={16} aria-hidden="true" />
          Scheduled finish
        </div>
        <strong className={styles.date}>
          {finish
            ? new Intl.DateTimeFormat("en-GB", {
                day: "numeric",
                month: "short",
                year: "numeric",
              }).format(parseLocalDate(finish))
            : schedule.loading
              ? "Loading…"
              : "Unavailable"}
        </strong>
        <p className={projection?.hasMore ? styles.caveat : undefined}>
          {projection?.hasMore
            ? "Latest finish in loaded work · partial schedule"
            : "Across scheduled work"}
        </p>
      </article>
      <article className={styles.card}>
        <div className={styles.label}>
          <GitBranch size={16} aria-hidden="true" />
          Critical work
        </div>
        <strong>
          {projection
            ? items.filter((item) => item.critical).length
            : schedule.loading
              ? "…"
              : "—"}
        </strong>
        <p className={projection?.hasMore ? styles.caveat : undefined}>
          {projection?.hasMore
            ? "Critical items loaded · partial schedule"
            : "Items on the critical path"}
        </p>
      </article>
    </section>
  );
}
