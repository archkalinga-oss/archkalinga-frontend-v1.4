"use client";
import { TaskFormStep } from "@/features/tasks/enums/task-form-step";
import {
  richEditorValue,
  taskDescriptionPayload,
} from "@/shared/components/rich-value";
import { useAppSelector } from "@/store/hooks";
import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { useForm } from "react-hook-form";
import {
  validateTaskBundleFiles,
  type TaskBundleInput,
  type TaskBundleLimits,
} from "../../api/task-bundle-api";
import {
  buildTaskEditPayload,
  hasTaskDraftChanges,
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
  branchFrom?: TaskBundleInput["branchFrom"];
  initialTitle?: string;
  initialStep?: number;
  requestLink?: {
    relatedChangeRequestId: string;
    requiredForResolution: boolean;
  };
  onClose: () => void;
  onCreated?: (id: string) => void;
  limits: TaskBundleLimits;
};
export function useTaskForm({
  projectId,
  taskId,
  branchFrom,
  initialTitle = "",
  initialStep = TaskFormStep.Details,
  requestLink,
  onClose,
  onCreated,
  limits,
  initialSnapshot,
}: Options & { initialSnapshot?: TaskFormSnapshot }) {
  const isSaving = useAppSelector((s) => s.tasks.saving);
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
  const draft = useTaskDraft(initialDraft);
  const [step, setStep] = useState(taskId ? initialStep : TaskFormStep.Details);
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
  const handleTaskSubmit = form.handleSubmit((taskFormValues) => {
    if (
      isSaving ||
      commandState === "uncertain" ||
      conflicted ||
      (taskId && !snapshot)
    )
      return;
    if (!taskId && step < TaskFormStep.Review) {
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
    const taskSubmissionInput: TaskBundleInput = {
      idempotencyKey: "",
      task: {
        ...draft.task,
        ...taskFormValues,
        description:
          snapshot &&
          taskFormValues.description ===
            richEditorValue(snapshot.task.description)
            ? snapshot.task.description
            : taskDescriptionPayload(taskFormValues.description),
      },
      checklists: draft.checklists,
      starterDocuments: draft.starters,
      dependencies: draft.dependencies,
      taskDependencies: draft.taskDependencies,
      ...(branchFrom ? { branchFrom } : {}),
      ...(!taskId && requestLink ? requestLink : {}),
    };
    try {
      validateTaskBundleFiles(taskSubmissionInput, draft.files, limits);
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "Invalid package");
      return;
    }
    let taskSubmissionPayload: TaskBundleInput | TaskFormEdit;
    try {
      taskSubmissionPayload = snapshot
        ? buildTaskEditPayload(snapshot, taskSubmissionInput)
        : taskSubmissionInput;
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "Invalid changes");
      return;
    }
    submission.submit(taskSubmissionPayload, draft.files);
  });
  const hasChanges =
    form.formState.isDirty ||
    (!taskId && !!requestLink) ||
    (snapshot
      ? hasTaskDraftChanges(snapshot, {
          task: draft.task,
          checklists: draft.checklists,
          starterDocuments: draft.starters,
          dependencies: draft.dependencies,
          taskDependencies: draft.taskDependencies,
        })
      : draft.hasCollectionChanges || !!draft.files.length);
  function close() {
    if (isSaving || commandState === "pending") return;
    if (hasChanges || commandState === "uncertain") setConfirmClose(true);
    else onClose();
  }
  useTaskFormNavigation(hasChanges, commandState, setConfirmClose);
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
    submit: handleTaskSubmit,
    command: {
      state: commandState,
      isSubmissionBlocked:
        isSaving ||
        commandState === "pending" ||
        commandState === "uncertain" ||
        conflicted ||
        (!!taskId && !snapshot),
      message,
      retryOriginal: submission.retry,
    },
  };
}
