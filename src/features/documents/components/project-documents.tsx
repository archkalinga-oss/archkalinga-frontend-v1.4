"use client";
import { TaskSelect } from "@/features/tasks/components/dependencies/dependency-fields";
import { TaskResourcesSection } from "@/features/tasks/components/task-detail/task-resources-section";
import { selectTaskChecklists } from "@/features/tasks/selectors/task-selectors";
import { loadTask } from "@/features/tasks/thunks/task-thunks";
import { userMessage } from "@/shared/lib/user-message";
import { Button } from "@/shared/ui/button";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect } from "react";
export function ProjectDocuments({ projectId }: { projectId: string }) {
  const params = useSearchParams();
  const taskId = params.get("task") ?? "";
  const dispatch = useAppDispatch();
  const task = useAppSelector((s) => s.tasks.entities[taskId]);
  const items = useAppSelector((s) => selectTaskChecklists(s, taskId));
  const documents = useAppSelector((s) => s.documents.list);
  const loading = useAppSelector((s) => s.tasks.detailLoading[taskId]);
  const error = useAppSelector((s) => s.tasks.detailErrors[taskId]);
  const version = useAppSelector((s) => s.tasks.version);
  useEffect(() => {
    if (!taskId) return;
    const request = dispatch(loadTask({ projectId, taskId }));
    return () => request.abort();
  }, [dispatch, projectId, taskId, version]);
  function selectTask(id: string) {
    const url = new URL(window.location.href);
    if (id) url.searchParams.set("task", id);
    else url.searchParams.delete("task");
    window.history.pushState(null, "", url);
  }
  return (
    <section className="grid gap-5">
      <h1>Documents</h1>
      <p className="text-sm text-slate-600">
        Choose a task to see its starter files, references and checklist
        outputs. Open an output’s checklist to upload work, submit it for review
        or inspect accepted evidence.
      </p>
      <div className="rounded-xl border border-slate-200 bg-white p-4 sm:max-w-xl">
        <TaskSelect
          projectId={projectId}
          value={taskId}
          onChange={selectTask}
          label="Task documents"
        />
      </div>
      {!taskId && (
        <p className="rounded-xl border border-dashed border-slate-300 p-6 text-sm text-slate-600">
          Select a task above to browse its files and expected outputs.
        </p>
      )}
      {taskId && (
        <>
          {error ? (
            <p role="alert">
              {userMessage(error, "This task could not load.")}{" "}
              <Button
                variant="ghost"
                onClick={() => void dispatch(loadTask({ projectId, taskId }))}
              >
                Retry
              </Button>
            </p>
          ) : loading || !task ? (
            <p role="status">Loading task documents…</p>
          ) : (
            <>
              <header className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="m-0 text-lg font-semibold">{task.title}</h2>
                <nav
                  aria-label="Document task context"
                  className="flex flex-wrap gap-4 text-sm text-emerald-800 underline"
                >
                  <Link href={`/projects/${projectId}/tasks/${taskId}`}>
                    Open task
                  </Link>
                  <Link
                    href={`/projects/${projectId}/tasks/${taskId}?section=change-requests`}
                  >
                    Propose a change
                  </Link>
                </nav>
              </header>
              <TaskResourcesSection
                key={`${projectId}:${taskId}`}
                projectId={projectId}
                taskId={taskId}
                task={task}
                items={items}
                documents={documents}
              />
            </>
          )}
        </>
      )}
    </section>
  );
}
