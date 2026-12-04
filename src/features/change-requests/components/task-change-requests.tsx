"use client";
import { decodeDisplayText, normalizeText } from "@/shared/lib/normalize-text";
import { userMessage } from "@/shared/lib/user-message";
import { Button } from "@/shared/ui/button";

import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useChangeRequestForm } from "../hooks/use-change-request-form";
import { loadChangeRequests } from "../thunks/request-thunks";
import { loadProjectTasks } from "@/features/tasks/thunks/task-thunks";
import { requestStatusLabels } from "../enums/change-request";
import { Input } from "@/shared/ui/input";
import { SelectField } from "@/shared/ui/select-field";
import { ChangeRequestForm } from "./change-request-form";
export function TaskChangeRequests(props: {
  projectId: string;
  taskId?: string;
}) {
  return (
    <TaskChangeRequestsSession
      key={`${props.projectId}:${props.taskId}`}
      {...props}
    />
  );
}
function TaskChangeRequestsSession({
  projectId,
  taskId,
}: {
  projectId: string;
  taskId?: string;
}) {
  const dispatch = useAppDispatch();
  const state = useAppSelector((s) => s.requests);
  const requests = state.list.items.filter(
    (request) => !taskId || request.taskId === taskId,
  );
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<keyof typeof requestStatusLabels | "">(
    "",
  );
  const [taskFilter, setTaskFilter] = useState("");
  const [sortBy, setSortBy] = useState<"updatedAt" | "title">("updatedAt");
  const taskTree = useAppSelector((s) => s.tasks.tree);
  useEffect(() => {
    if (!taskId) {
      const pending = dispatch(loadProjectTasks({ projectId }));
      return () => pending.abort();
    }
  }, [dispatch, projectId, taskId]);
  const taskEntities = useAppSelector((s) => s.tasks.entities);
  const tasks = useMemo(() => Object.values(taskEntities), [taskEntities]);
  const filters = useMemo(
    () => ({
      taskId: taskId || taskFilter || undefined,
      search,
      status: status || undefined,
      sortBy,
      sortOrder: "desc" as const,
    }),
    [taskId, taskFilter, search, status, sortBy],
  );
  const draft = useChangeRequestForm(projectId, taskId ?? "");
  const { inputError, isFormOpen, toggleForm } = draft;
  useEffect(() => {
    const request = dispatch(loadChangeRequests({ projectId, ...filters }));
    return () => request.abort();
  }, [dispatch, projectId, filters, state.version]);
  return (
    <>
      <p className="text-sm text-slate-600">
        Raise a task change with its responsible reportee. Follow the same
        request as it moves up the reportee chain and its solution returns for
        confirmation.
      </p>
      <div className="mb-4 flex flex-wrap items-end gap-3">
        <label className="grid gap-2 text-sm">
          Search title or reason
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            type="search"
          />
        </label>
        <label className="grid gap-2 text-sm">
          Status
          <SelectField
            aria-label="Request status"
            value={status}
            onValueChange={(v) => setStatus(v as typeof status)}
            options={[
              { value: "", label: "All statuses" },
              ...Object.entries(requestStatusLabels).map(([value, label]) => ({
                value,
                label,
              })),
            ]}
          />
        </label>
        {!taskId && (
          <label className="grid gap-2 text-sm">
            Task
            <SelectField
              aria-label="Request task"
              value={taskFilter}
              onValueChange={setTaskFilter}
              options={[
                { value: "", label: "All accessible tasks" },
                ...tasks.map((task) => ({ value: task.id, label: task.title })),
              ]}
            />
          </label>
        )}
        {!taskId && taskTree.hasMore && (
          <Button
            type="button"
            variant="ghost"
            disabled={taskTree.loading}
            onClick={() =>
              void dispatch(
                loadProjectTasks({
                  projectId,
                  offset: taskTree.nextOffset ?? 0,
                }),
              )
            }
          >
            More task choices
          </Button>
        )}
        <label className="grid gap-2 text-sm">
          Sort by
          <SelectField
            aria-label="Request sort"
            value={sortBy}
            onValueChange={(v) => setSortBy(v as typeof sortBy)}
            options={[
              { value: "updatedAt", label: "Recently updated" },
              { value: "title", label: "Title" },
            ]}
          />
        </label>
        {taskId && (
          <>
            <Button type="button" variant="secondary" onClick={toggleForm}>
              Propose a change
            </Button>
            <Link
              className="text-sm text-emerald-800 underline"
              href={`/projects/${projectId}/change-requests`}
            >
              All project requests
            </Link>
          </>
        )}
      </div>
      {state.error && (
        <p
          role="alert"
          className="error [padding:12px_15px] [background:#fff0ef] [color:#a33e3b] [border:1px_solid_#f5d8d5] [border-radius:7px] [overflow-wrap:anywhere]"
        >
          {userMessage(
            state.error,
            "We couldn’t complete that update. Please try again.",
          )}
        </p>
      )}
      {inputError && (
        <p role="alert" className="text-sm text-red-700">
          {decodeDisplayText(inputError)}
        </p>
      )}
      {isFormOpen && <ChangeRequestForm draft={draft} />}
      {state.loading && <p>Loading requests…</p>}
      {requests.map((request) => (
        <article
          className="definition-row [border-bottom:1px_solid_#edf0f4] [padding:18px_0] [&:last-child]:border-0 [&_h3]:[margin:0_0_12px]"
          key={request.id}
        >
          <div className="checklist-heading flex justify-between [gap:15px]">
            <h3>{decodeDisplayText(request.title)}</h3>
            <span className="badge [font-size:10px] inline-flex items-center [padding:4px_8px] [border-radius:5px] [background:#edf2f8] [color:#52637e] [white-space:nowrap] [&.DONE]:[background:#edf6ef] [&.DONE]:[color:#3d8d58] [&.IN_REVIEW]:[background:#fff5e1] [&.IN_REVIEW]:[color:#9b762d] [&.IN_PROGRESS]:[background:#edf2fe] [&.IN_PROGRESS]:[color:#466eaf]">
              {decodeDisplayText(requestStatusLabels[request.status])}
            </span>
          </div>
          <p className="muted [color:var(--muted)]">
            {normalizeText(request.reason)}
          </p>
          <Link
            className="text-sm font-medium text-emerald-800 underline"
            href={`/projects/${projectId}/change-requests/${request.id}`}
          >
            Review request and conversation →
          </Link>
        </article>
      ))}
      {!requests.length && !state.loading && !state.error && (
        <div className="empty-state [border:1px_dashed_#dce2eb] [border-radius:10px] [background:#ffffff80] text-center [padding:65px_24px] [color:var(--muted)] [grid-column:1/-1] [&_svg]:[margin:auto] [&_svg]:[color:#8fa2bd] [&_h2]:[color:var(--ink)]">
          <h2>No change requests</h2>
          <p>Keep proposals and decisions connected to this task.</p>
        </div>
      )}
      {state.list.hasMore && (
        <Button
          type="button"
          variant="secondary"
          onClick={() =>
            void dispatch(
              loadChangeRequests({
                projectId,
                ...filters,
                offset: state.list.items.length,
              }),
            )
          }
        >
          Load more requests
        </Button>
      )}
    </>
  );
}
