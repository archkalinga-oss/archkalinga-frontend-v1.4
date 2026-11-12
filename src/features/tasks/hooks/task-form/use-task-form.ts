"use client";
import { TaskFormStep } from "@/features/tasks/enums/task-form-step";
import {
  richEditorValue,
  taskDescriptionPayload,
} from "@/shared/components/rich-value";
import { useAppSelector } from "@/store/hooks";
import { zodResolver } from "@hookform/resolvers/zod";
import { useState, type FormEvent } from "react";
import { useForm } from "react-hook-form";
import {
  validateTaskBundleFiles,
  type TaskBundleInput,
  type TaskBundleLimits,
} from "../../api/task-bundle-api";
import {
  buildTaskEditPayload,
  createTaskDraftFromSnapshot,
  type TaskFormEdit,
  type TaskFormSnapshot,
} from "../../api/task-form-adapter";
import {
  taskFormSchema,
  type TaskFormValues,
} from "../../schemas/task-form.schema";
import { useTaskDraft } from "./use-task-draft";
import { useTaskFormCommand } from "./use-task-form-command";
import { useTaskFormNavigation } from "./use-task-form-navigation";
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
export function useTaskForm({
  projectId,
  taskId,
  parentTaskId,
  branchFrom,
  initialTitle = "",
  onClose,
  onCreated,
  limits,
  initialSnapshot,
}: Options & { initialSnapshot?: TaskFormSnapshot }) {
  const saving = useAppSelector((s) => s.tasks.saving);
  const form = useForm<TaskFormValues>({
    resolver: zodResolver(taskFormSchema),
    defaultValues: {
      title: initialSnapshot?.task.title ?? (branchFrom ? "" : initialTitle),
      description: initialSnapshot
        ? richEditorValue(initialSnapshot.task.description)
        : "",
    },
  });
  const [snapshot, setSnapshot] = useState(initialSnapshot);
  const [initialDraft] = useState(() =>
    initialSnapshot ? createTaskDraftFromSnapshot(initialSnapshot) : undefined,
  );
  const draft = useTaskDraft(parentTaskId, branchFrom, initialDraft);
  const [step, setStep] = useState(0);
  const [error, setError] = useState("");
  const [confirmClose, setConfirmClose] = useState(false);
  const submission = useTaskFormCommand({
    projectId,
    taskId,
    onClose,
    onCreated,
  });
  const {
    latest,
    hasConflict: conflicted,
    message,
    status: commandState,
  } = submission;
  const submit = (event: FormEvent<HTMLFormElement>) =>
    form.handleSubmit((values) => {
      if (
        saving ||
        commandState === "uncertain" ||
        conflicted ||
        (taskId && !snapshot)
      )
        return;
      if (step < TaskFormStep.Review) {
        if (
          step === TaskFormStep.Checklists &&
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
        setStep(TaskFormStep.Checklists);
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
        request = snapshot ? buildTaskEditPayload(snapshot, input) : input;
      } catch (failure) {
        setError(
          failure instanceof Error ? failure.message : "Invalid changes",
        );
        return;
      }
      submission.submit(request, draft.files);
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
          task: createTaskDraftFromSnapshot(snapshot).task,
          checklists: snapshot.checklists,
          starterDocuments:
            createTaskDraftFromSnapshot(snapshot).starterDocuments,
          dependencies: snapshot.dependencies,
          taskDependencies: snapshot.taskDependencies,
        })
      : draft.hasCollectionChanges || !!draft.files.length);
  function close() {
    if (saving) return;
    if (dirty || commandState === "uncertain") setConfirmClose(true);
    else onClose();
  }
  useTaskFormNavigation(dirty, commandState, setConfirmClose);
  return {
    snapshot,
    conflicted,
    latest,
    reloadLatest: () => {
      if (!latest) return;
      setSnapshot(latest);
      draft.replaceDraft(createTaskDraftFromSnapshot(latest));
      form.reset({
        title: latest.task.title,
        description: richEditorValue(latest.task.description),
      });
      submission.reset();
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
      isSubmissionBlocked:
        saving ||
        commandState === "uncertain" ||
        conflicted ||
        (!!taskId && !snapshot),
      message,
      retryOriginal: submission.retry,
    },
  };
}
