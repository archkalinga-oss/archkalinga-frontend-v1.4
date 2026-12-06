"use client";
import {
  decodeDisplayText,
  formatLabel,
  normalizeText,
} from "@/shared/lib/normalize-text";
import {
  DependencyRelationshipFields,
  TaskSelect,
} from "@/features/tasks/components/dependencies/dependency-fields";
import { loadChecklistBoard } from "@/features/tasks/thunks/task-thunks";
import { useRetryKey } from "@/shared/lib/use-retry-key";
import { Button } from "@/shared/ui/button";
import { SelectField } from "@/shared/ui/select-field";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { useEffect, useState } from "react";
import type { DependencyRelationship } from "../enums/dependency-relationship";
import {
  addScheduleDependency,
  deleteScheduleDependency,
} from "../thunks/schedule-thunks";
export function ScheduleDependencies({ projectId }: { projectId: string }) {
  const retryKey = useRetryKey();
  const dispatch = useAppDispatch();
  const state = useAppSelector((s) => s.scheduling);
  const project = useAppSelector((s) => s.projects.current);
  const tasks = useAppSelector((s) => s.tasks);
  const [kind, setKind] = useState<"task" | "checklist">("task");
  const [predecessor, setPredecessor] = useState("");
  const [successor, setSuccessor] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [relationship, setRelationship] = useState<{
    type: DependencyRelationship;
    lagDays: number;
  }>({ type: "FS", lagDays: 0 });
  useEffect(() => {
    if (kind === "checklist") {
      const pending = dispatch(loadChecklistBoard({ projectId }));
      return () => pending.abort();
    }
  }, [dispatch, projectId, kind, tasks.version]);
  const dependencies =
    kind === "task"
      ? state.settings?.dependencies.tasks
      : state.settings?.dependencies.checklist;
  const title = (id: string) =>
    tasks.entities[id]?.title ?? tasks.checklists[id]?.title ?? id;
  return (
    <div className="grid items-start gap-5 lg:grid-cols-2">
      <section className="divide-y rounded-xl border border-slate-200 bg-white">
        {dependencies?.map((edge) => (
          <article
            key={edge.id}
            className="flex items-center justify-between gap-3 p-4"
          >
            <div>
              <h3 className="m-0 text-xs">
                {decodeDisplayText(title(edge.predecessorId))} →{" "}
                {decodeDisplayText(title(edge.successorId))}
              </h3>
              <p className="text-xs text-slate-400">
                {formatLabel(edge.type)} · {decodeDisplayText(edge.lagDays)}{" "}
                days lag
              </p>
            </div>
            <Button
              variant="danger"
              disabled={state.saving}
              onClick={() =>
                void dispatch(
                  deleteScheduleDependency({
                    projectId,
                    kind,
                    id: edge.id,
                    body: {
                      expectedRevision: project?.scheduleInputRevision ?? 0,
                      idempotencyKey: retryKey({
                        operation: "removeDependency",
                        projectId,
                        kind,
                        id: edge.id,
                        revision: project?.scheduleInputRevision,
                      }),
                    },
                  }),
                )
              }
            >
              Remove
            </Button>
          </article>
        ))}
        {!dependencies?.length && (
          <p className="p-6 text-sm text-slate-500">
            No dependencies in this scope.
          </p>
        )}
      </section>
      <form
        className="grid gap-4 rounded-xl border border-slate-200 bg-white p-5"
        onSubmit={async (e) => {
          e.preventDefault();
          if (submitting || state.saving) return;
          setSubmitting(true);
          try {
            await dispatch(
              addScheduleDependency({
                projectId,
                kind,
                body: {
                  predecessorId: predecessor,
                  successorId: successor,
                  ...relationship,
                  expectedRevision: project?.scheduleInputRevision ?? 0,
                  idempotencyKey: retryKey({
                    operation: "addDependency",
                    projectId,
                    kind,
                    predecessor,
                    successor,
                    relationship,
                    revision: project?.scheduleInputRevision,
                  }),
                },
              }),
            ).unwrap();
            setPredecessor("");
            setSuccessor("");
          } catch {
            /* Retain the rejected dependency draft. */
          } finally {
            setSubmitting(false);
          }
        }}
      >
        <h2 className="m-0 text-base">Add dependency</h2>
        <fieldset
          disabled={submitting || state.saving}
          className="grid min-w-0 gap-4"
        >
          <label className="grid gap-2 text-xs">
            Dependency scope
            <SelectField
              value={kind}
              onValueChange={(next) => {
                setKind(next as typeof kind);
                setPredecessor("");
                setSuccessor("");
              }}
              aria-label="Dependency type"
              options={[
                { value: "task", label: "Tasks" },
                { value: "checklist", label: "Checklist items" },
              ]}
            />
          </label>
          {kind === "task" ? (
            <>
              <TaskSelect
                projectId={projectId}
                label="Predecessor task"
                value={predecessor}
                onChange={setPredecessor}
              />
              <TaskSelect
                projectId={projectId}
                label="Successor task"
                value={successor}
                onChange={setSuccessor}
              />
            </>
          ) : (
            <>
              {[
                ["Predecessor checklist", predecessor, setPredecessor],
                ["Successor checklist", successor, setSuccessor],
              ].map(([label, value, setValue]) => (
                <label key={String(label)} className="grid gap-2 text-xs">
                  {normalizeText(String(label))}
                  <SelectField
                    required
                    value={String(value)}
                    onValueChange={(next) =>
                      (setValue as (value: string) => void)(next)
                    }
                    aria-label="Checklist"
                    options={[
                      { value: "", label: "Choose checklist" },
                      ...tasks.board.ids.map((id) => ({
                        value: id,
                        label: title(id),
                      })),
                    ]}
                  />
                </label>
              ))}
            </>
          )}
          <DependencyRelationshipFields
            value={relationship}
            onChange={(patch) => setRelationship({ ...relationship, ...patch })}
          />
          <Button
            type="submit"
            disabled={
              submitting ||
              state.saving ||
              !predecessor ||
              !successor ||
              predecessor === successor
            }
          >
            Save dependency
          </Button>
        </fieldset>
      </form>
    </div>
  );
}
