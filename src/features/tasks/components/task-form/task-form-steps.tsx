"use client";
import { decodeDisplayText, normalizeText } from "@/shared/lib/normalize-text";
import { useAppSelector } from "@/store/hooks";
import { isBranchedSource } from "../../utils/branched-source";
import {
  AssignmentFields,
  ReporteeField,
} from "@/features/tasks/components/assignments/assignment-members";
import { TaskChecklistItems } from "@/features/tasks/components/task-form/task-checklist-items";
import { TaskClassificationFields } from "@/features/tasks/components/task-form/task-classification-fields";
import { TaskCreationReview } from "@/features/tasks/components/task-form/task-creation-review";
import { TaskDependenciesFields } from "@/features/tasks/components/task-form/task-dependencies-fields";
import { TaskScheduleFields } from "@/features/tasks/components/task-form/task-schedule-fields";
import { TaskStarterDocuments } from "@/features/tasks/components/task-form/task-starter-documents";
import { TaskFormStep } from "@/features/tasks/enums/task-form-step";
import { RichContentField } from "@/shared/components/rich-content";
import { Input } from "@/shared/ui/input";
import { Controller } from "react-hook-form";
import { useMemo } from "react";

import type { TaskFormStepsProps } from "../../interfaces/task-form-steps";
export function TaskFormSteps({
  projectId,
  taskId,
  step,
  command,
  form,
  draft,
  limits,
  snapshot,
  setStep,
}: TaskFormStepsProps) {
  const checklistEntities = useAppSelector((s) => s.tasks.checklists);
  const sourceIds = useMemo(
    () =>
      Object.values(checklistEntities)
        .filter(isBranchedSource)
        .map((item) => item.id),
    [checklistEntities],
  );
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
    setChecklistDraft,
    setDependencyDraft,
  } = draft;
  return (
    <>
      <fieldset
        hidden={step !== TaskFormStep.Details}
        disabled={command.isSubmissionBlocked || step !== TaskFormStep.Details}
        className="stack wizard-step-panel grid gap-4 min-w-0 *:min-w-0 border border-solid border-[#e4e7ec] rounded-xl p-6 bg-[#fff] bg-none [[hidden]]:hidden [@media(max-width:600px)]:p-4"
      >
        <label>
          Task title
          <Input aria-label="Task title" {...form.register("title")} />
          {form.formState.errors.title && (
            <span role="alert">
              {normalizeText(form.formState.errors.title.message)}
            </span>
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
                disabled={command.isSubmissionBlocked}
              />
            )}
          />
          {form.formState.errors.description && (
            <span role="alert">
              {normalizeText(form.formState.errors.description.message)}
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
        hidden={step !== TaskFormStep.Assignments}
        disabled={
          command.isSubmissionBlocked || step !== TaskFormStep.Assignments
        }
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
          Accepted assignees carry out this task’s checklists. Leave assignments
          empty if they are not yet known.
        </p>
      </fieldset>
      <fieldset
        hidden={step !== TaskFormStep.Schedule}
        disabled={command.isSubmissionBlocked || step !== TaskFormStep.Schedule}
        className="stack wizard-step-panel grid gap-4 min-w-0 *:min-w-0 border border-solid border-[#e4e7ec] rounded-xl p-6 bg-[#fff] bg-none [[hidden]]:hidden [@media(max-width:600px)]:p-4"
      >
        <TaskScheduleFields
          taskPlanning
          value={task}
          onChange={(patch) => setTask({ ...task, ...patch })}
        />
        <p className="muted text-[var(--muted)]">
          You can continue without setting a schedule. For tasks with checklist
          or child work, planned dates come from that work’s schedule; changing
          this task’s duration does not change those dates.
        </p>
      </fieldset>
      <fieldset
        hidden={step !== TaskFormStep.Inputs}
        disabled={command.isSubmissionBlocked || step !== TaskFormStep.Inputs}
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
        hidden={step !== TaskFormStep.Checklists}
        disabled={
          command.isSubmissionBlocked || step !== TaskFormStep.Checklists
        }
        className="stack wizard-step-panel grid gap-4 min-w-0 *:min-w-0 border border-solid border-[#e4e7ec] rounded-xl p-6 bg-[#fff] bg-none [[hidden]]:hidden [@media(max-width:600px)]:p-4"
      >
        <TaskChecklistItems
          items={checklists}
          lockedIds={sourceIds}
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
      {step === TaskFormStep.Review && snapshot && (
        <aside role="note" className="rounded border p-3 text-sm">
          <p>
            Review removals and changes to ownership. Protected definitions may
            require the separate Reopen action.
          </p>
          {snapshot.checklists
            .filter((old) => !checklists.some((row) => row.id === old.id))
            .map((old) => (
              <p key={old.id}>
                Remove checklist: {decodeDisplayText(old.title)}
              </p>
            ))}
          {snapshot.starterDocuments
            .filter((old) => !starters.some((row) => row.id === old.id))
            .map((old) => (
              <p key={old.id}>
                Remove document definition: {decodeDisplayText(old.name)}
              </p>
            ))}
          {snapshot.task.reporteeMembershipId !== task.reporteeMembershipId && (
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

      {step === TaskFormStep.Review && (
        <TaskCreationReview
          taskId={taskId}
          projectId={projectId}
          task={{ ...task, ...form.getValues() }}
          checklists={checklists}
          starters={starters}
          files={files}
          dependencies={dependencies}
          taskDependencies={taskDependencies}
          locked={command.isSubmissionBlocked}
          onEdit={setStep}
        />
      )}
    </>
  );
}
