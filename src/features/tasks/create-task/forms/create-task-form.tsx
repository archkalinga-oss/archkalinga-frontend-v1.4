"use client";
import { TaskBranchContext } from "../components/task-branch-context";
import { TaskClassificationFields } from "../components/task-classification-fields";
import { ReporteeField } from "../../assignments/assignment-members";
import { userMessage } from "@/shared/lib/user-message";

import { ChecklistCreateWizard } from "./checklist-create-wizard";
import { Input } from "@/shared/ui/input";
import { TaskCreationReview } from "../components/task-creation-review";
import {
  RichContent,
  RichContentField,
} from "@/shared/components/rich-content";
import { useEffect, useRef } from "react";
import { Controller } from "react-hook-form";
import { Button } from "@/shared/ui/button";
import { Modal } from "@/shared/ui/dialog";
import { AssignmentFields } from "../../assignments/assignment-members";
import { TaskScheduleFields } from "../components/task-schedule-fields";
import { TaskChecklistItems } from "../components/task-checklist-items";
import { TaskDependenciesFields } from "../components/task-dependencies-fields";
import { DependencyForm } from "./dependency-form";
import { TaskStarterDocuments } from "../components/task-starter-documents";
import { useCreateTaskForm } from "../hooks/use-create-task-form";
import {
  defaultTaskBundleLimits,
  type TaskBundleInput,
  type TaskBundleLimits,
} from "../../api/task-bundle-api";

export type CreateTaskFormProps = {
  projectId: string;
  taskId?: string;
  parentTaskId?: string;
  branchFrom?: TaskBundleInput["branchFrom"];
  initialTitle?: string;
  onClose: () => void;
  onCreated?: (id: string) => void;
  limits?: TaskBundleLimits;
};

export function CreateTaskForm({
  projectId,
  taskId,
  parentTaskId,
  branchFrom,
  initialTitle = "",
  onClose,
  onCreated,
  limits = defaultTaskBundleLimits,
}: CreateTaskFormProps) {
  const {
    loading,
    loadError,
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
  } = useCreateTaskForm({
    projectId,
    taskId,
    parentTaskId,
    branchFrom,
    initialTitle,
    onClose,
    onCreated,
    limits,
  });
  const {
    task,
    setTask,
    checklists,
    setChecklists,
    dependencies,
    setDependencies,
    taskDependencies,
    setTaskDependencies,
    starters,
    setStarters,
    files,
    setFiles,
    checklistDraft,
    setChecklistDraft,
    dependencyDraft,
    setDependencyDraft,
    saveChecklistDraft,
    saveDependencyDraft,
  } = draft;
  const stepHeading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    stepHeading.current?.focus();
  }, [step, checklistDraft, dependencyDraft]);
  const steps = [
    "Task details",
    "Assign members",
    "Schedule",
    "Input documents",
    "Checklists",
    "Review",
  ];
  return (
    <Modal
      open
      wide
      onOpenChange={(open) => {
        if (!open) {
          if (dependencyDraft) setDependencyDraft(null);
          else if (checklistDraft) setChecklistDraft(null);
          else close();
        }
      }}
      title={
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
                ? "Create child task"
                : "Create task"
      }
    >
      {dependencyDraft ? (
        <DependencyForm
          initial={dependencyDraft}
          items={checklists}
          projectId={projectId}
          onCancel={() => setDependencyDraft(null)}
          onSave={saveDependencyDraft}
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
              Step {step + 1} of {steps.length}
            </p>
            <h2 ref={stepHeading} tabIndex={-1}>
              {steps[step]}
            </h2>
            <p className="muted text-[var(--muted)]">
              {
                [
                  "Name your task and add a description.",
                  "Choose the project members who will carry out this task.",
                  "Set an optional duration and start date for this task.",
                  "Add the files and references your team needs to get started.",
                  "Break the task into clear checklist items and deliverables.",
                  "Check your details before creating the task.",
                ][step]
              }
            </p>
          </header>
          <ol
            className="wizard-steps flex p-0 mt-2 mr-0 mb-5 ml-0 list-none [&_li]:flex-1 [&_li]:flex [&_li]:flex-col [&_li]:items-center [&_li]:gap-2 [&_li]:relative [&_li]:text-[#687386] [&_li]:text-[12px] [&_li]:text-center [&_li::before]:[content:''] [&_li::before]:h-px [&_li::before]:bg-[#dce2ea] [&_li::before]:bg-none [&_li::before]:absolute [&_li::before]:top-4 [&_li::before]:left-[-50%] [&_li::before]:w-full [&_li:first-child::before]:hidden [&_li_>_span:first-child]:z-1 [&_li_>_span:first-child]:grid [&_li_>_span:first-child]:place-items-center [&_li_>_span:first-child]:w-8 [&_li_>_span:first-child]:h-8 [&_li_>_span:first-child]:border [&_li_>_span:first-child]:border-solid [&_li_>_span:first-child]:border-[#dce2ea] [&_li_>_span:first-child]:rounded-full [&_li_>_span:first-child]:bg-[#fff] [&_li_>_span:first-child]:bg-none [&_li.is-reached_>_span:first-child]:bg-[#3469b3] [&_li.is-reached_>_span:first-child]:bg-none [&_li.is-reached_>_span:first-child]:border-[#3469b3] [&_li.is-reached_>_span:first-child]:text-white [&_li[aria-current]]:text-[#182232] [&_li[aria-current]]:font-semibold [@media(max-width:600px)]:[&_li_>_span:last-child]:hidden"
            aria-label="Task creation progress"
          >
            {steps.map((label, index) => (
              <li
                key={label}
                aria-current={step === index ? "step" : undefined}
                className={index <= step ? "is-reached" : ""}
              >
                <span>{index + 1}</span>
                <span>{label}</span>
              </li>
            ))}
          </ol>
          {loading && <p role="status">Loading task details…</p>}
          {loadError && (
            <p role="alert">
              {userMessage(
                loadError,
                "The complete task form could not load. Close and reopen to retry.",
              )}
            </p>
          )}
          {conflicted && (
            <div role="alert">
              <p>
                The task changed since you opened it. Your draft is retained.
                Compare the latest version before starting again; saving is
                blocked to prevent overwriting someone else’s work.
              </p>
              {latest && (
                <>
                  <section className="grid gap-2 rounded border p-3 text-sm">
                    <h3>Latest saved task</h3>
                    <p>{latest.task.title}</p>
                    <RichContent value={latest.task.description} />
                    <p>
                      {latest.task.assigneeUserIds.length} assignees ·{" "}
                      {latest.checklists.length} checklist items ·{" "}
                      {latest.starterDocuments.length} input documents
                    </p>
                    <p>
                      Checklist:{" "}
                      {latest.checklists.map((row) => row.title).join(", ") ||
                        "None"}
                    </p>
                    <p>
                      Documents:{" "}
                      {latest.starterDocuments
                        .map((row) => row.name)
                        .join(", ") || "None"}
                    </p>
                    <p>
                      Your changes remain in the form. Copy any changes you want
                      to reapply before loading this version.
                    </p>
                  </section>
                  <Button
                    type="button"
                    onClick={() => {
                      if (
                        window.confirm(
                          "Discard your draft and load the latest task?",
                        )
                      )
                        reloadLatest();
                    }}
                  >
                    Discard draft and load latest
                  </Button>
                </>
              )}
            </div>
          )}
          {(branchFrom || snapshot?.branchFrom) && (
            <TaskBranchContext
              projectId={projectId}
              checklistId={
                (branchFrom || snapshot?.branchFrom)!.checklistItemId
              }
              parentId={snapshot?.task.parentTaskId}
            />
          )}
          <fieldset
            hidden={step !== 0}
            disabled={command.blocked || step !== 0}
            className="stack wizard-step-panel grid gap-4 min-w-0 *:min-w-0 border border-solid border-[#e4e7ec] rounded-xl p-6 bg-[#fff] bg-none [[hidden]]:hidden [@media(max-width:600px)]:p-4"
          >
            <label>
              Task title
              <Input aria-label="Task title" {...form.register("title")} />
              {form.formState.errors.title && (
                <span role="alert">{form.formState.errors.title.message}</span>
              )}
            </label>
            <div>
              <p>Description</p>
              <Controller
                name="description"
                control={form.control}
                render={({ field }) => (
                  <RichContentField
                    label="Description"
                    value={field.value}
                    onChange={field.onChange}
                    disabled={command.blocked}
                  />
                )}
              />
              {form.formState.errors.description && (
                <span role="alert">
                  {form.formState.errors.description.message}
                </span>
              )}
            </div>
            <TaskClassificationFields
              projectId={projectId}
              value={task}
              onChange={setTask}
            />
          </fieldset>
          <fieldset
            hidden={step !== 1}
            disabled={command.blocked || step !== 1}
            className="stack wizard-step-panel grid gap-4 min-w-0 *:min-w-0 border border-solid border-[#e4e7ec] rounded-xl p-6 bg-[#fff] bg-none [[hidden]]:hidden [@media(max-width:600px)]:p-4"
          >
            <AssignmentFields
              taskId={taskId}
              projectId={projectId}
              value={task.assigneeUserIds}
              onChange={(ids) => setTask({ ...task, assigneeUserIds: ids })}
            />
            <ReporteeField
              projectId={projectId}
              value={task.reporteeMembershipId}
              onChange={(id) => setTask({ ...task, reporteeMembershipId: id })}
            />
            <p className="muted text-[var(--muted)]">
              Accepted assignees carry out this task’s checklists. Leave
              assignments empty if they are not yet known.
            </p>
          </fieldset>
          <fieldset
            hidden={step !== 2}
            disabled={command.blocked || step !== 2}
            className="stack wizard-step-panel grid gap-4 min-w-0 *:min-w-0 border border-solid border-[#e4e7ec] rounded-xl p-6 bg-[#fff] bg-none [[hidden]]:hidden [@media(max-width:600px)]:p-4"
          >
            <TaskScheduleFields
              taskPlanning
              value={task}
              onChange={(patch) => setTask({ ...task, ...patch })}
            />
            <p className="muted text-[var(--muted)]">
              You can continue without setting a schedule.
            </p>
          </fieldset>
          <fieldset
            hidden={step !== 3}
            disabled={command.blocked || step !== 3}
            className="stack wizard-step-panel grid gap-4 min-w-0 *:min-w-0 border border-solid border-[#e4e7ec] rounded-xl p-6 bg-[#fff] bg-none [[hidden]]:hidden [@media(max-width:600px)]:p-4"
          >
            <TaskStarterDocuments
              projectId={projectId}
              documents={starters}
              files={files}
              onChange={setStarters}
              onFiles={setFiles}
            />
          </fieldset>
          <fieldset
            hidden={step !== 4}
            disabled={command.blocked || step !== 4}
            className="stack wizard-step-panel grid gap-4 min-w-0 *:min-w-0 border border-solid border-[#e4e7ec] rounded-xl p-6 bg-[#fff] bg-none [[hidden]]:hidden [@media(max-width:600px)]:p-4"
          >
            <TaskChecklistItems
              items={checklists}
              limit={limits.checklists}
              onChange={setChecklists}
              onEdit={setChecklistDraft}
            />
            <TaskDependenciesFields
              projectId={projectId}
              taskTitle={form.getValues("title")}
              items={checklists}
              dependencies={dependencies}
              taskDependencies={taskDependencies}
              onChange={setDependencies}
              onTaskChange={setTaskDependencies}
              onEdit={setDependencyDraft}
            />
          </fieldset>
          {step === 5 && snapshot && (
            <aside role="note" className="rounded border p-3 text-sm">
              <p>
                Review removals and changes to ownership. Protected definitions
                may require the separate Reopen action.
              </p>
              {snapshot.checklists
                .filter((old) => !checklists.some((row) => row.id === old.id))
                .map((old) => (
                  <p key={old.id}>Remove checklist: {old.title}</p>
                ))}
              {snapshot.starterDocuments
                .filter((old) => !starters.some((row) => row.id === old.id))
                .map((old) => (
                  <p key={old.id}>Remove document definition: {old.name}</p>
                ))}
              {snapshot.task.reporteeMembershipId !==
                task.reporteeMembershipId && (
                <p>
                  The owning reportee will change. Check the selected person in
                  Assign members before saving.
                </p>
              )}
              <p>
                Exact file versions and reviewed evidence remain in document
                history.
              </p>
            </aside>
          )}

          {step === 5 && (
            <TaskCreationReview
              taskId={taskId}
              projectId={projectId}
              task={{ ...task, ...form.getValues() }}
              checklists={checklists}
              starters={starters}
              files={files}
              dependencies={dependencies}
              taskDependencies={taskDependencies}
              locked={command.blocked}
              onEdit={setStep}
            />
          )}
          {(error || command.inputError) && (
            <p role="alert">{error || command.inputError}</p>
          )}
          {command.message && (
            <p role="alert">
              {userMessage(
                command.message,
                "Check your details and try again.",
              )}
            </p>
          )}
          {command.state === "uncertain" && (
            <Button type="button" onClick={command.retryOriginal}>
              Retry save
            </Button>
          )}
          {step === 0 && (
            <Button
              type="button"
              variant="secondary"
              disabled={command.blocked}
              onClick={async () => {
                if (await form.trigger()) setStep(5);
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
            {step > 0 && (
              <Button
                type="button"
                variant="secondary"
                disabled={command.blocked}
                onClick={() => {
                  setError("");
                  setStep(step - 1);
                }}
              >
                Back
              </Button>
            )}
            <Button type="submit" disabled={command.blocked}>
              {step === 5
                ? taskId
                  ? "Save changes"
                  : "Create task"
                : "Continue"}
            </Button>
          </div>
          {confirmClose && (
            <div
              role="alert"
              className="panel stack bg-white bg-none border border-solid border-(--border) rounded-(--radius) p-5.5 grid gap-4 min-w-0 [@media(max-width:600px)]:p-4 *:min-w-0"
            >
              <p>
                {command.state === "uncertain"
                  ? "We could not confirm this save. Retry the original save to resolve its outcome before leaving or changing the request."
                  : "Discard this task draft and its selected files?"}
              </p>
              <Button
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
                <Button type="button" onClick={onClose}>
                  Discard and close
                </Button>
              )}
            </div>
          )}
        </form>
      )}
    </Modal>
  );
}
