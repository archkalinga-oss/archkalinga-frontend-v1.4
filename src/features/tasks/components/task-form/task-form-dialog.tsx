"use client";
import { decodeDisplayText, normalizeText } from "@/shared/lib/normalize-text";
import { useState } from "react";
import { useAppSelector, useAppDispatch } from "@/store/hooks";
import { Feedback } from "@/shared/components/feedback";
import { loadTask } from "../../thunks/task-thunks";
import { taskEditAccess } from "../../utils/task-edit-access";
import {
  RequestTaskLinkFields,
  type RequestTaskLink,
} from "@/features/change-requests/components/request-task-link-fields";
import {
  TaskFormStep,
  taskFormStepLabels,
} from "@/features/tasks/enums/task-form-step";
import { userMessage } from "@/shared/lib/user-message";
import { TaskBranchContext } from "./task-branch-context";

import { Button } from "@/shared/ui/button";
import { Modal } from "@/shared/ui/dialog";
import { useEffect, useRef, type ReactNode } from "react";
import {
  defaultTaskBundleLimits,
  type TaskBundleInput,
  type TaskBundleLimits,
} from "../../api/task-bundle-api";
import { useTaskForm } from "../../hooks/task-form/use-task-form";
import { ChecklistCreateWizard } from "./checklist-create-wizard";
import { DependencyForm } from "./dependency-form";

import type { TaskFormSnapshot } from "../../api/task-form-adapter";
import { useTaskFormSnapshot } from "../../hooks/task-form/use-task-form-snapshot";
import { taskFormSessionKey } from "../../utils/task-form-session";
export type TaskFormDialogProps = {
  projectId: string;
  inline?: boolean;
  taskId?: string;
  branchFrom?: TaskBundleInput["branchFrom"];
  initialTitle?: string;
  initialStep?: number;
  requestLink?: RequestTaskLink;
  onClose: () => void;
  onCreated?: (id: string) => void;
  limits?: TaskBundleLimits;
};

import { TaskFormConflict } from "./task-form-conflict";
import { TaskFormSteps } from "./task-form-steps";
export function TaskFormDialog(props: TaskFormDialogProps) {
  return <TaskFormLoader key={taskFormSessionKey(props)} {...props} />;
}
function TaskFormLoader(props: TaskFormDialogProps) {
  const state = useTaskFormSnapshot(props.projectId, props.taskId);
  if (state.status === "ready")
    return <TaskFormSession {...props} initialSnapshot={state.snapshot} />;
  return (
    <TaskFormSurface
      inline={props.inline}
      title="Edit task"
      onOpenChange={(open) => {
        if (!open) props.onClose();
      }}
    >
      {state.status === "loading" ? (
        <p role="status">Loading task details…</p>
      ) : (
        <p role="alert">
          {userMessage(
            state.message,
            "The complete task form could not load. Close and reopen to retry.",
          )}
        </p>
      )}
      <Button variant="secondary" onClick={props.onClose}>
        Close
      </Button>
    </TaskFormSurface>
  );
}
function TaskFormSession({
  projectId,
  inline,
  taskId,
  branchFrom,
  initialTitle = "",
  initialStep,
  requestLink,
  onClose,
  onCreated,
  limits = defaultTaskBundleLimits,
  initialSnapshot,
}: TaskFormDialogProps & { initialSnapshot?: TaskFormSnapshot }) {
  const [link, setLink] = useState<RequestTaskLink | undefined>(requestLink);
  const {
    snapshot,
    conflicted,
    latest,
    reloadLatest,
    form,
    draft,
    command,
    step,
    setStep,
    error,
    setError,
    confirmClose,
    setConfirmClose,
    close,
    submit,
  } = useTaskForm({
    projectId,
    taskId,
    branchFrom,
    initialTitle,
    initialStep,
    requestLink: link,
    onClose,
    onCreated,
    limits,
    initialSnapshot,
  });
  const {
    checklists,
    checklistDraft,
    setChecklistDraft,
    dependencyDraft,
    setDependencyDraft,
    saveChecklistDraft,
    saveDependencyDraft,
  } = draft;
  const stepHeading = useRef<HTMLHeadingElement>(null);
  const dispatch = useAppDispatch();
  const keepEditingButton = useRef<HTMLButtonElement>(null);
  const access = useAppSelector((state) =>
    taskId ? taskEditAccess(state.tasks, taskId) : "allowed",
  );
  const accessError = useAppSelector((state) =>
    taskId ? state.tasks.detailErrors[taskId] : undefined,
  );
  useEffect(() => {
    stepHeading.current?.focus();
  }, [step, checklistDraft, dependencyDraft]);
  const steps = taskFormStepLabels;
  if (access !== "allowed")
    return (
      <TaskFormSurface
        inline={inline}
        title="Edit task"
        onOpenChange={(open) => {
          if (!open) close();
        }}
      >
        {access === "unverified" ? (
          <Feedback
            message={accessError}
            fallback="Task access could not be verified. Your draft is retained while permissions are rechecked."
            onRetry={() => {
              if (taskId) void dispatch(loadTask({ projectId, taskId }));
            }}
          />
        ) : (
          <p role={access === "denied" ? "alert" : "status"}>
            {accessError
              ? userMessage(accessError, "Task access could not be verified.")
              : access === "checking"
                ? "Checking current task permissions…"
                : "This task is no longer available to edit."}
          </p>
        )}
        <Button
          variant="secondary"
          disabled={command.state === "pending"}
          onClick={close}
        >
          Close
        </Button>
      </TaskFormSurface>
    );
  return (
    <TaskFormSurface
      inline={inline}
      onOpenChange={(open) => {
        if (!open) {
          if (dependencyDraft) setDependencyDraft(null);
          else if (checklistDraft) setChecklistDraft(null);
          else close();
        }
      }}
      title={decodeDisplayText(
        dependencyDraft
          ? dependencyDraft.index === undefined
            ? "Add dependency"
            : "Edit dependency"
          : checklistDraft
            ? checklists.some((item) => item.localId === checklistDraft.localId)
              ? "Edit checklist"
              : "Add checklist"
            : taskId
              ? "Edit task"
              : branchFrom
                ? "Branch checklist"
                : "Create task",
      )}
    >
      {dependencyDraft ? (
        <DependencyForm
          initial={dependencyDraft}
          items={checklists}
          projectId={projectId}
          onCancel={() => setDependencyDraft(null)}
          onSave={saveDependencyDraft}
          onDraftChange={setDependencyDraft}
        />
      ) : checklistDraft ? (
        <ChecklistCreateWizard
          key={checklistDraft.localId}
          initial={checklistDraft}
          existing={checklists.some(
            (item) => item.localId === checklistDraft.localId,
          )}
          onCancel={() => setChecklistDraft(null)}
          onSave={saveChecklistDraft}
          onDraftChange={setChecklistDraft}
        />
      ) : (
        <form
          className="stack task-package-wizard grid gap-4 min-w-0 *:min-w-0 max-w-190 mt-0 mr-auto mb-0 ml-auto"
          onSubmit={submit}
        >
          <header className="wizard-intro text-left pt-4 pr-0 pb-2 pl-0 [&_h2]:text-[26px] [&_h2]:mt-2 [&_h2]:mr-0 [&_h2]:mb-2 [&_h2]:ml-0 [@media(max-width:600px)]:[&_h2]:text-[22px]">
            <p
              className="eyebrow text-[12px] tracking-[1.3px] uppercase text-[#858b96] mb-2.5"
              aria-live="polite"
            >
              {decodeDisplayText(
                taskId
                  ? "Edit task details"
                  : `Step ${step + 1} of ${steps.length}`,
              )}
            </p>
            <h2 ref={stepHeading} tabIndex={-1}>
              {decodeDisplayText(steps[step])}
            </h2>
            <p className="muted text-[var(--muted)]">
              {decodeDisplayText(
                [
                  "Name your task and add a description.",
                  "Offer responsibility to people across the app.",
                  "Set an optional duration and start date for this task.",
                  "Add the files and references your team needs to get started.",
                  "Break the task into clear checklist items and deliverables.",
                  taskId
                    ? "Review the details you are saving."
                    : "Check your details before creating the task.",
                ][step],
              )}
            </p>
          </header>
          <ol
            className={
              taskId
                ? "task-edit-sections"
                : "wizard-steps flex p-0 mt-2 mr-0 mb-5 ml-0 list-none [&_li]:flex-1 [&_li]:flex [&_li]:flex-col [&_li]:items-center [&_li]:gap-2 [&_li]:relative [&_li]:text-[#687386] [&_li]:text-[12px] [&_li]:text-center [&_li::before]:[content:''] [&_li::before]:h-px [&_li::before]:bg-[#dce2ea] [&_li::before]:bg-none [&_li::before]:absolute [&_li::before]:top-4 [&_li::before]:left-[-50%] [&_li::before]:w-full [&_li:first-child::before]:hidden [&_li_>_span:first-child]:z-1 [&_li_>_span:first-child]:grid [&_li_>_span:first-child]:place-items-center [&_li_>_span:first-child]:w-8 [&_li_>_span:first-child]:h-8 [&_li_>_span:first-child]:border [&_li_>_span:first-child]:border-solid [&_li_>_span:first-child]:border-[#dce2ea] [&_li_>_span:first-child]:rounded-full [&_li_>_span:first-child]:bg-[#fff] [&_li_>_span:first-child]:bg-none [&_li.is-reached_>_span:first-child]:bg-[#3469b3] [&_li.is-reached_>_span:first-child]:bg-none [&_li.is-reached_>_span:first-child]:border-[#3469b3] [&_li.is-reached_>_span:first-child]:text-white [&_li[aria-current]]:text-[#182232] [&_li[aria-current]]:font-semibold [@media(max-width:600px)]:[&_li_>_span:last-child]:hidden"
            }
            aria-label={decodeDisplayText(
              taskId ? "Task edit sections" : "Task creation progress",
            )}
          >
            {steps.map((label, index) => (
              <li
                key={label}
                aria-current={
                  step === index ? (taskId ? "page" : "step") : undefined
                }
                className={index <= step ? "is-reached" : ""}
              >
                {!taskId && <span>{index + 1}</span>}
                {taskId ? (
                  <Button
                    type="button"
                    variant="ghost"
                    aria-current={step === index ? "page" : undefined}
                    disabled={command.isSubmissionBlocked}
                    onClick={() => {
                      setError("");
                      setStep(index);
                    }}
                  >
                    {normalizeText(label)}
                  </Button>
                ) : (
                  <span>{normalizeText(label)}</span>
                )}
              </li>
            ))}
          </ol>
          <TaskFormConflict
            conflicted={conflicted}
            latest={latest}
            reloadLatest={reloadLatest}
          />
          {(branchFrom || snapshot?.branchFrom) && (
            <TaskBranchContext
              projectId={projectId}
              checklistId={
                (branchFrom || snapshot?.branchFrom)!.checklistItemId
              }
              parentId={snapshot?.task.parentTaskId}
            />
          )}
          {(!taskId || snapshot?.relatedChangeRequestId) && (
            <RequestTaskLinkFields
              projectId={projectId}
              value={
                taskId && snapshot?.relatedChangeRequestId
                  ? {
                      relatedChangeRequestId: snapshot.relatedChangeRequestId,
                      requiredForResolution: snapshot.requiredForResolution,
                    }
                  : link
              }
              locked={!!taskId || !!requestLink}
              onChange={setLink}
            />
          )}
          <TaskFormSteps
            projectId={projectId}
            taskId={taskId}
            step={step}
            command={command}
            form={form}
            draft={draft}
            limits={limits}
            snapshot={snapshot}
            setStep={setStep}
          />
          {error && <p role="alert">{normalizeText(error)}</p>}
          {command.message && (
            <p role="alert">{userMessage(command.message, command.message)}</p>
          )}
          {command.state === "uncertain" && (
            <Button type="button" onClick={command.retryOriginal}>
              Retry save
            </Button>
          )}
          {!taskId && step === TaskFormStep.Details && (
            <Button
              type="button"
              variant="secondary"
              disabled={command.isSubmissionBlocked}
              onClick={async () => {
                if (await form.trigger()) setStep(TaskFormStep.Review);
              }}
            >
              Review task
            </Button>
          )}
          <div className="form-actions wizard-footer flex justify-end gap-2 mt-5 border-t border-t-[#e4e7ec] pt-4 sticky bottom-0 bg-[#fff] bg-none z-2 pb-3">
            <Button
              type="button"
              variant="secondary"
              disabled={command.state === "pending"}
              onClick={close}
            >
              Close
            </Button>
            {!taskId && step > 0 && (
              <Button
                type="button"
                variant="secondary"
                disabled={command.isSubmissionBlocked}
                onClick={() => {
                  setError("");
                  setStep(step - 1);
                }}
              >
                Back
              </Button>
            )}
            <Button type="submit" disabled={command.isSubmissionBlocked}>
              {taskId
                ? "Save changes"
                : step === TaskFormStep.Review
                  ? "Create task"
                  : "Continue"}
            </Button>
          </div>
        </form>
      )}
      <Modal
        open={confirmClose}
        onOpenChange={setConfirmClose}
        initialFocus={keepEditingButton}
        title={decodeDisplayText(
          command.state === "uncertain"
            ? "Save outcome unconfirmed"
            : "Discard task draft?",
        )}
        description={decodeDisplayText(
          command.state === "uncertain"
            ? "We could not confirm this save. Retry the original save to resolve its outcome before leaving or changing the request."
            : "Discard this task draft and its selected files?",
        )}
      >
        <div className="flex flex-wrap justify-end gap-3">
          <Button
            ref={keepEditingButton}
            type="button"
            variant="secondary"
            onClick={() => setConfirmClose(false)}
          >
            Keep editing
          </Button>
          {command.state === "uncertain" ? (
            <Button type="button" onClick={command.retryOriginal}>
              Retry original save
            </Button>
          ) : (
            <Button type="button" variant="danger" onClick={onClose}>
              Discard and close
            </Button>
          )}
        </div>
      </Modal>
    </TaskFormSurface>
  );
}

function TaskFormSurface({
  inline,
  title,
  onOpenChange,
  children,
}: {
  inline?: boolean;
  title: string;
  onOpenChange: (open: boolean) => void;
  children: ReactNode;
}) {
  if (inline)
    return (
      <section
        className="mx-auto grid max-w-5xl gap-4 rounded-xl border bg-white p-4 sm:p-6"
        aria-label={decodeDisplayText(title)}
      >
        <header className="flex items-center justify-between gap-3">
          <h1>{decodeDisplayText(title)}</h1>
          <Button variant="secondary" onClick={() => onOpenChange(false)}>
            Back to task
          </Button>
        </header>
        {children}
      </section>
    );
  return (
    <Modal
      open
      wide
      title={decodeDisplayText(title)}
      onOpenChange={onOpenChange}
    >
      {children}
    </Modal>
  );
}
