"use client";
import { TaskSelect } from "@/features/tasks/components/dependencies/dependency-fields";
import { loadTask } from "@/features/tasks/thunks/task-thunks";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import Link from "next/link";
import { useEffect, useState } from "react";
import { TaskDocuments } from "./task-documents";
export function ProjectDocuments({ projectId }: { projectId: string }) {
  const [taskId, setTaskId] = useState("");
  const dispatch = useAppDispatch();
  const task = useAppSelector((s) => s.tasks.entities[taskId]);
  const version = useAppSelector((s) => s.tasks.version);
  useEffect(() => {
    if (!taskId) return;
    const request = dispatch(loadTask({ projectId, taskId }));
    return () => request.abort();
  }, [dispatch, projectId, taskId, version]);
  return (
    <section className="grid gap-5">
      <h1>Documents</h1>
      <p>
        Browse documents in their task context. Choose a task from the paginated
        list to see its definitions, exact versions and history.
      </p>
      <TaskSelect
        projectId={projectId}
        value={taskId}
        onChange={setTaskId}
        label="Task documents"
      />
      {taskId && (
        <>
          <Link href={`/projects/${projectId}/tasks/${taskId}`}>
            Open task →
          </Link>
          <TaskDocuments
            key={taskId}
            projectId={projectId}
            taskId={taskId}
            canManage={task?.capabilities?.canManage ?? false}
            canUpload={Boolean(
              task?.capabilities?.canManage || task?.capabilities?.canExecute,
            )}
          />
        </>
      )}
    </section>
  );
}
