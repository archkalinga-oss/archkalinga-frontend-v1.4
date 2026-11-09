"use client";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { clearAuthorizedViews } from "@/store/events";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import {
  createTaskPackage,
  loadTaskForm,
  saveTaskForm,
} from "../../taskThunks";
import {
  createTaskSchema,
  type CreateTaskFormValues,
} from "../schema/create-task.schema";
import { useTaskCreationDraft } from "./use-task-creation-draft";
import {
  validateTaskBundleFiles,
  type TaskBundleInput,
  type TaskBundleLimits,
  type TaskBundleUpload,
} from "../../api/task-bundle-api";
import {
  hydrateTaskForm,
  serializeTaskEdit,
  type TaskFormSnapshot,
  type TaskFormEdit,
} from "../../api/task-form-adapter";
import {
  richEditorValue,
  taskDescriptionPayload,
} from "@/shared/components/rich-value";
type Options = {
  taskId?: string;
  projectId: string;
  parentTaskId?: string;
  branchFrom?: TaskBundleInput["branchFrom"];
  initialTitle?: string;
  onClose: () => void;
  onCreated?: (id: string) => void;
  limits: TaskBundleLimits;
};
export function useCreateTaskForm({
  projectId,
  taskId,
  parentTaskId,
  branchFrom,
  initialTitle = "",
  onClose,
  onCreated,
  limits,
}: Options) {
  const dispatch = useAppDispatch();
  const saving = useAppSelector((s) => s.tasks.saving);
  const form = useForm<CreateTaskFormValues>({
    resolver: zodResolver(createTaskSchema),
    defaultValues: { title: branchFrom ? "" : initialTitle, description: "" },
  });
  const draft = useTaskCreationDraft(parentTaskId, branchFrom);
  const [snapshot, setSnapshot] = useState<TaskFormSnapshot>();
  const [loadError, setLoadError] = useState("");
  const [latest, setLatest] = useState<TaskFormSnapshot>();
  const [conflicted, setConflicted] = useState(false);
  useEffect(() => {
    if (!taskId) return;
    const request = dispatch(loadTaskForm({ projectId, taskId }));
    let active = true;
    request
      .unwrap()
      .then((value) => {
        if (!active) return;
        setSnapshot(value);
        draft.hydrate(hydrateTaskForm(value));
        form.reset({
          title: value.task.title,
          description: richEditorValue(value.task.description),
        });
      })
      .catch((failure) => {
        if (active)
          setLoadError(failure.message ?? "Cannot load this task form.");
      });
    return () => {
      active = false;
      request.abort();
    };
    // Hydrate once per task, never overwrite a live draft after a projection refresh.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dispatch, projectId, taskId]);
  const [step, setStep] = useState(0);
  const [error, setError] = useState("");
  const [confirmClose, setConfirmClose] = useState(false);
  const [message, setMessage] = useState("");
  const [commandState, setCommandState] = useState<
    "idle" | "pending" | "failed" | "uncertain"
  >("idle");
  const original = useRef<{
    input: TaskBundleInput | TaskFormEdit;
    files: TaskBundleUpload[];
    signature: string;
  }>(undefined);
  const busy = useRef(false);
  async function send(
    input: TaskBundleInput | TaskFormEdit,
    files: TaskBundleUpload[],
  ) {
    if (busy.current) return;
    busy.current = true;
    setCommandState("pending");
    setMessage("");
    try {
      const uploads = Object.fromEntries(files.map((f) => [f.fileKey, f.file]));
      const result = taskId
        ? await dispatch(
            saveTaskForm({
              projectId,
              taskId,
              body: input as TaskFormEdit,
              files: uploads,
            }),
          ).unwrap()
        : await dispatch(
            createTaskPackage({
              projectId,
              body: input as TaskBundleInput,
              files: uploads,
            }),
          ).unwrap();
      onClose();
      onCreated?.(result.receipt.taskId);
    } catch (failure) {
      const code =
        typeof failure === "object" && failure !== null && "code" in failure
          ? String(failure.code)
          : "";
      if (code === "ACCESS_LOST") {
        dispatch(clearAuthorizedViews());
        onClose();
        return;
      }
      setCommandState(
        code && code !== "UNCERTAIN" && !code.startsWith("HTTP_5")
          ? "failed"
          : "uncertain",
      );
      if (taskId && /REVISION|STALE/.test(code)) {
        setConflicted(true);
        try {
          setLatest(
            await dispatch(loadTaskForm({ projectId, taskId })).unwrap(),
          );
        } catch (readFailure) {
          if (
            typeof readFailure === "object" &&
            readFailure &&
            "code" in readFailure &&
            readFailure.code === "ACCESS_LOST"
          ) {
            dispatch(clearAuthorizedViews());
            onClose();
            return;
          }
        }
      }
      setMessage(
        typeof failure === "object" && failure !== null && "message" in failure
          ? String(failure.message)
          : "We could not confirm whether your changes were saved. Retry this save before changing the task.",
      );
    } finally {
      busy.current = false;
    }
  }
  const submit = (event: FormEvent<HTMLFormElement>) =>
    form.handleSubmit((values) => {
      if (
        saving ||
        commandState === "uncertain" ||
        conflicted ||
        (taskId && !snapshot)
      )
        return;
      if (step < 5) {
        if (
          step === 4 &&
          (branchFrom || snapshot?.branchFrom) &&
          !draft.checklists.length
        ) {
          setError(
            "Add at least one checklist item for the child task’s assignees to complete.",
          );
          return;
        }
        setError("");
        setStep(step + 1);
        return;
      }
      if ((branchFrom || snapshot?.branchFrom) && !draft.checklists.length) {
        setError(
          "Add at least one checklist item for the child task’s assignees to complete.",
        );
        setStep(4);
        return;
      }
      const input: TaskBundleInput = {
        idempotencyKey: "",
        task: {
          ...draft.task,
          ...values,
          description:
            snapshot &&
            values.description === richEditorValue(snapshot.task.description)
              ? snapshot.task.description
              : taskDescriptionPayload(values.description),
        },
        checklists: draft.checklists,
        starterDocuments: draft.starters,
        dependencies: draft.dependencies,
        taskDependencies: draft.taskDependencies,
        ...(branchFrom ? { branchFrom } : {}),
      };
      try {
        validateTaskBundleFiles(input, draft.files, limits);
      } catch (failure) {
        setError(
          failure instanceof Error ? failure.message : "Invalid package",
        );
        return;
      }
      let request: TaskBundleInput | TaskFormEdit;
      try {
        request = snapshot ? serializeTaskEdit(snapshot, input) : input;
      } catch (failure) {
        setError(
          failure instanceof Error ? failure.message : "Invalid changes",
        );
        return;
      }
      const signature = JSON.stringify(request);
      if (
        original.current?.signature !== signature ||
        draft.files.length !== original.current?.files.length ||
        draft.files.some(
          (entry, index) => entry.file !== original.current?.files[index]?.file,
        )
      )
        original.current = {
          input: {
            ...structuredClone(request),
            idempotencyKey: crypto.randomUUID(),
          },
          files: [...draft.files],
          signature,
        };
      void send(original.current.input, original.current.files);
    })(event);
  const dirty =
    form.formState.isDirty ||
    (snapshot
      ? JSON.stringify({
          task: draft.task,
          checklists: draft.checklists,
          starterDocuments: draft.starters,
          dependencies: draft.dependencies,
          taskDependencies: draft.taskDependencies,
        }) !==
        JSON.stringify({
          task: hydrateTaskForm(snapshot).task,
          checklists: snapshot.checklists,
          starterDocuments: hydrateTaskForm(snapshot).starterDocuments,
          dependencies: snapshot.dependencies,
          taskDependencies: snapshot.taskDependencies,
        })
      : draft.hasCollectionChanges || !!draft.files.length);
  function close() {
    if (saving) return;
    if (dirty || commandState === "uncertain") setConfirmClose(true);
    else onClose();
  }
  useEffect(() => {
    const warn = (event: BeforeUnloadEvent) => {
      if (dirty || commandState === "uncertain") {
        event.preventDefault();
        event.returnValue = "";
      }
    };
    const navigate = (event: MouseEvent) => {
      const anchor =
        event.target instanceof Element
          ? event.target.closest("a[href]")
          : null;
      if (anchor && commandState === "uncertain") {
        event.preventDefault();
        event.stopPropagation();
        setConfirmClose(true);
        return;
      }
      if (
        anchor &&
        (dirty || commandState === "uncertain") &&
        !window.confirm("Leave this task form and discard unsaved changes?")
      ) {
        event.preventDefault();
        event.stopPropagation();
      }
    };
    const changeScope = (event: Event) => {
      if (commandState === "pending" || commandState === "uncertain") {
        event.preventDefault();
        setConfirmClose(true);
        return;
      }
      if (
        dirty &&
        !window.confirm("Leave this task form and discard unsaved changes?")
      )
        event.preventDefault();
    };
    window.addEventListener("task-form:before-navigation", changeScope);
    window.addEventListener("beforeunload", warn);
    document.addEventListener("click", navigate, true);
    return () => {
      window.removeEventListener("task-form:before-navigation", changeScope);
      window.removeEventListener("beforeunload", warn);
      document.removeEventListener("click", navigate, true);
    };
  }, [dirty, commandState]);
  return {
    snapshot,
    loadError,
    loading: !!taskId && !snapshot && !loadError,
    conflicted,
    latest,
    reloadLatest: () => {
      if (!latest) return;
      setSnapshot(latest);
      draft.hydrate(hydrateTaskForm(latest));
      form.reset({
        title: latest.task.title,
        description: richEditorValue(latest.task.description),
      });
      original.current = undefined;
      setConflicted(false);
      setCommandState("idle");
      setMessage("");
    },
    form,
    draft,
    step,
    setStep,
    error,
    setError,
    confirmClose,
    setConfirmClose,
    close,
    submit,
    command: {
      state: commandState,
      blocked:
        saving ||
        commandState === "uncertain" ||
        conflicted ||
        (!!taskId && !snapshot),
      inputError: "",
      message,
      clearInputError: () => setError(""),
      retryOriginal: () => {
        if (original.current)
          void send(original.current.input, original.current.files);
      },
    },
  };
}
