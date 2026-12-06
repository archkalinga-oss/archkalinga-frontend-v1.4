"use client";
import { clearAuthorizedViews } from "@/store/events";
import { useAppDispatch } from "@/store/hooks";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import type {
  TaskBundleInput,
  TaskBundleUpload,
} from "../../api/task-bundle-api";
import type {
  TaskFormEdit,
  TaskFormSnapshot,
} from "../../api/task-form-adapter";
import type { TaskFormRequest } from "../../interfaces/task-form-command";
import {
  createTaskPackage,
  loadTaskForm,
  saveTaskForm,
} from "../../thunks/task-thunks";
import { prepareTaskFormRequest } from "../../utils/task-form-request";

type SubmissionState = {
  status: "idle" | "pending" | "failed" | "uncertain";
  message: string;
  hasConflict: boolean;
  latest?: TaskFormSnapshot;
};
const initialState: SubmissionState = {
  status: "idle",
  message: "",
  hasConflict: false,
};

/** Own the write intent and its retry key for the lifetime of one editing session. */
export function useTaskFormCommand({
  projectId,
  taskId,
  onClose,
  onCreated,
}: {
  projectId: string;
  taskId?: string;
  onClose: () => void;
  onCreated?: (id: string) => void;
}) {
  const dispatch = useAppDispatch();
  const router = useRouter();
  const [submission, setSubmission] = useState(initialState);
  const submittedRequestRef = useRef<TaskFormRequest>(undefined);
  const isSubmittingRef = useRef(false);
  const isMountedRef = useRef(true);
  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  async function send(request: TaskFormRequest) {
    if (isSubmittingRef.current) return;
    isSubmittingRef.current = true;
    setSubmission((current) => ({
      ...current,
      status: "pending",
      message: "",
    }));
    try {
      const files = Object.fromEntries(
        request.files.map((upload) => [upload.fileKey, upload.file]),
      );
      const result = taskId
        ? await dispatch(
            saveTaskForm({
              projectId,
              taskId,
              body: request.input as TaskFormEdit,
              files,
            }),
          ).unwrap()
        : await dispatch(
            createTaskPackage({
              projectId,
              body: request.input as TaskBundleInput,
              files,
            }),
          ).unwrap();
      if (!result.current) {
        // A successful handoff may remove the editor's own task access.
        // The receipt confirms the save; never retry or hydrate stale details.
        if (isMountedRef.current) {
          onClose();
          router.replace(`/projects/${projectId}/tasks`);
        }
        dispatch(clearAuthorizedViews());
        return;
      }
      if (!isMountedRef.current) return;
      onClose();
      onCreated?.(result.receipt.taskId);
    } catch (failure) {
      if (!isMountedRef.current) return;
      const code =
        typeof failure === "object" && failure !== null && "code" in failure
          ? String(failure.code)
          : "";
      if (code === "ACCESS_LOST") {
        dispatch(clearAuthorizedViews());
        onClose();
        return;
      }
      const hasConflict = !!taskId && /REVISION|STALE/.test(code);
      const status =
        code && code !== "UNCERTAIN" && !code.startsWith("HTTP_5")
          ? "failed"
          : "uncertain";
      const message =
        typeof failure === "object" && failure !== null && "message" in failure
          ? String(failure.message)
          : "We could not confirm whether your changes were saved. Retry this save before changing the task.";
      setSubmission((current) => ({
        ...current,
        status,
        message,
        hasConflict: current.hasConflict || hasConflict,
      }));
      if (hasConflict && taskId) {
        try {
          const latest = await dispatch(
            loadTaskForm({ projectId, taskId }),
          ).unwrap();
          if (isMountedRef.current)
            setSubmission((current) => ({ ...current, latest }));
        } catch (readFailure) {
          if (!isMountedRef.current) return;
          if (
            typeof readFailure === "object" &&
            readFailure &&
            "code" in readFailure &&
            readFailure.code === "ACCESS_LOST"
          ) {
            dispatch(clearAuthorizedViews());
            onClose();
          }
        }
      }
    } finally {
      isSubmittingRef.current = false;
    }
  }
  function submit(
    input: TaskBundleInput | TaskFormEdit,
    files: TaskBundleUpload[],
  ) {
    if (
      isSubmittingRef.current ||
      submission.status === "uncertain" ||
      submission.hasConflict
    )
      return;
    const request = prepareTaskFormRequest(
      submittedRequestRef.current,
      input,
      files,
    );
    submittedRequestRef.current = request;
    void send(request);
  }
  function retry() {
    if (submittedRequestRef.current) void send(submittedRequestRef.current);
  }
  function reset() {
    if (isSubmittingRef.current) return;
    submittedRequestRef.current = undefined;
    setSubmission(initialState);
  }
  return { ...submission, submit, retry, reset };
}
