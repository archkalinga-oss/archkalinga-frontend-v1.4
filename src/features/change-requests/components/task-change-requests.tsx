"use client";
import { RequestStatusBadge } from "./request-status-badge";
import { useRequestParticipantName } from "../hooks/use-request-participant-name";
import {
  decodeDisplayText,
  formatLabel,
  normalizeText,
} from "@/shared/lib/normalize-text";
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
  const person = useRequestParticipantName();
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
      {taskId && (
        <p className="text-sm text-slate-600">
          Propose a change to this task and follow its review through to a
          decision.
        </p>
      )}
      <div className="mb-5 flex flex-wrap items-end gap-3 rounded-xl border border-slate-200 bg-white p-4">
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
      {requests.length > 0 && (
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
          <div className="hidden grid-cols-[minmax(0,1fr)_180px_160px] gap-5 border-b border-slate-200 bg-slate-50 px-5 py-3 text-xs font-semibold text-slate-500 lg:grid">
            <span>Request / originating task</span>
            <span>Responsibility</span>
            <span>Last updated</span>
          </div>
          {requests.map((request) => (
            <article
              className="grid gap-3 border-b border-slate-100 p-5 last:border-0 lg:grid-cols-[minmax(0,1fr)_180px_160px] lg:gap-5"
              key={request.id}
            >
              <div className="min-w-0">
                <div className="mb-2 flex flex-wrap items-center gap-2">
                  <RequestStatusBadge status={request.status} />
                  <span className="text-xs text-slate-500">
                    {formatLabel(request.priority)} priority
                  </span>
                </div>
                <h3 className="m-0 text-base font-semibold">
                  <Link
                    className="text-slate-900 hover:text-emerald-800 hover:underline"
                    href={`/projects/${projectId}/change-requests/${request.id}`}
                  >
                    {decodeDisplayText(request.title)}
                  </Link>
                </h3>
                <p className="mb-1 mt-1 text-xs text-slate-500">
                  {decodeDisplayText(
                    taskEntities[request.taskId]?.title ?? "Originating task",
                  )}
                </p>
                <p className="m-0 line-clamp-2 text-sm text-slate-600">
                  {normalizeText(request.reason)}
                </p>
              </div>
              <p className="m-0 text-sm text-slate-700">
                <span className="mr-2 text-xs text-slate-500 lg:hidden">
                  Responsible
                </span>
                {decodeDisplayText(person(request.currentResponsibleUserId))}
              </p>
              <time
                className="text-xs text-slate-500"
                dateTime={request.updatedAt}
              >
                {new Date(request.updatedAt).toLocaleString()}
              </time>
            </article>
          ))}
        </div>
      )}
      {!requests.length && !state.loading && !state.error && (
        <div className="empty-state [border:1px_dashed_#dce2eb] [border-radius:10px] [background:#ffffff80] text-center [padding:65px_24px] [color:var(--muted)] [grid-column:1/-1] [&_svg]:[margin:auto] [&_svg]:[color:#8fa2bd] [&_h2]:[color:var(--ink)]">
          <h2>
            {search || status || taskFilter
              ? "No matching requests"
              : "No change requests yet"}
          </h2>
          <p>
            {search || status || taskFilter
              ? "Try another search or adjust the filters."
              : "Proposals and decisions will appear here, connected to their originating task."}
          </p>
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
