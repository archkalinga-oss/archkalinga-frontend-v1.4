import type { components } from "@/shared/api/schema";
import type { TaskBundleInput } from "./task-bundle-api";
export type TaskFormSnapshot =
  components["schemas"]["TaskEditWizardController_getTaskForm"];
export type TaskFormEdit =
  components["schemas"]["RequestEditTaskSubmissionDto"];

/** Hydration preserves identities; source file history never enters the draft. */
export function createTaskDraftFromSnapshot(
  snapshot: TaskFormSnapshot,
): TaskBundleInput {
  const { parentTaskId, ...writableTask } = snapshot.task;
  void parentTaskId;
  return {
    idempotencyKey: "",
    task: structuredClone(writableTask),
    checklists: structuredClone(snapshot.checklists),
    starterDocuments: snapshot.starterDocuments.map((doc) => ({
      ...doc,
      mode: "FROM_DELIVERABLE",
    })),
    dependencies: structuredClone(snapshot.dependencies),
    taskDependencies: structuredClone(snapshot.taskDependencies),
    ...(snapshot.branchFrom ? { branchFrom: snapshot.branchFrom } : {}),
    ...(snapshot.relatedChangeRequestId
      ? {
          relatedChangeRequestId: snapshot.relatedChangeRequestId,
          requiredForResolution: snapshot.requiredForResolution,
        }
      : {}),
  };
}
const same = (a: unknown, b: unknown) =>
  JSON.stringify(a) === JSON.stringify(b);
/** Compare the editable collections only; transport keys and selected bytes are tracked separately. */
export function hasTaskDraftChanges(
  taskResponse: TaskFormSnapshot,
  taskDraft: Pick<
    TaskBundleInput,
    | "task"
    | "checklists"
    | "starterDocuments"
    | "dependencies"
    | "taskDependencies"
  >,
): boolean {
  const initialDraft = createTaskDraftFromSnapshot(taskResponse);
  const { task, checklists, starterDocuments, dependencies, taskDependencies } =
    taskDraft;
  return !same(
    { task, checklists, starterDocuments, dependencies, taskDependencies },
    {
      task: initialDraft.task,
      checklists: taskResponse.checklists,
      starterDocuments: initialDraft.starterDocuments,
      dependencies: taskResponse.dependencies,
      taskDependencies: taskResponse.taskDependencies,
    },
  );
}

const taskFields = [
  "title",
  "description",
  "assigneeUserIds",
  "reporteeMembershipId",
  "taskTypeId",
  "priorityId",
  "severityId",
  "labelIds",
  "durationDays",
  "earliestStartDate",
  "manualStartDate",
  "manualFinishDate",
  "manualScheduleReason",
] as const;

/** Omitted sections are unchanged. Collections are replaced only after an actual edit. */
export function buildTaskEditPayload(
  snapshot: TaskFormSnapshot,
  draft: TaskBundleInput,
): TaskFormEdit {
  const baseline = createTaskDraftFromSnapshot(snapshot);
  const body: TaskFormEdit = {
    idempotencyKey: draft.idempotencyKey,
    expectedRevision: snapshot.expectedRevision,
  };
  if (snapshot.branchFrom) body.branchFrom = { ...snapshot.branchFrom };
  const task: NonNullable<TaskFormEdit["task"]> = {};
  for (const field of taskFields) {
    if (!same(draft.task[field], baseline.task[field])) {
      const value = draft.task[field];
      if (value === undefined)
        throw new Error(
          `A value is required for ${field}; this field cannot be cleared.`,
        );
      Object.assign(task, { [field]: value });
    }
  }
  if (Object.keys(task).length) body.task = task;
  if (!same(draft.checklists, baseline.checklists)) {
    body.checklists = draft.checklists.map((row) => {
      const old = baseline.checklists.find(
        (item) => item.id && item.id === row.id,
      );
      if (!old)
        return {
          localId: row.localId,
          title: row.title,
          description: row.description,
          durationDays: row.durationDays,
          earliestStartDate: row.earliestStartDate,
          manualStartDate: row.manualStartDate,
          manualFinishDate: row.manualFinishDate,
          deliverables: row.deliverables.map((doc) => ({
            name: doc.name,
            description: doc.description,
          })),
        };
      const retained: NonNullable<TaskFormEdit["checklists"]>[number] = {
        id: row.id,
        expectedRevision: row.expectedRevision,
        localId: row.localId,
      };
      for (const key of [
        "title",
        "description",
        "durationDays",
        "earliestStartDate",
        "manualStartDate",
        "manualFinishDate",
      ] as const) {
        if (!same(row[key], old[key])) {
          if (row[key] === undefined)
            throw new Error(`A value is required for checklist ${key}.`);
          Object.assign(retained, { [key]: row[key] });
        }
      }
      if (!same(row.deliverables, old.deliverables))
        retained.deliverables = row.deliverables.map((doc) => {
          const before = old.deliverables.find(
            (item) => item.id && item.id === doc.id,
          );
          if (!before) return { name: doc.name, description: doc.description };
          return {
            id: doc.id,
            expectedRevision: doc.expectedRevision,
            ...(!same(doc.name, before.name) ? { name: doc.name } : {}),
            ...(!same(doc.description, before.description)
              ? { description: doc.description }
              : {}),
          };
        });
      return retained;
    });
  }
  if (!same(draft.starterDocuments, baseline.starterDocuments)) {
    body.starterDocuments = draft.starterDocuments.map((row) => {
      const old = baseline.starterDocuments.find(
        (doc) => doc.id && doc.id === row.id,
      );
      return old
        ? {
            id: row.id,
            expectedRevision: row.expectedRevision,
            ...(!same(row.name, old.name) ? { name: row.name } : {}),
            ...(!same(row.description, old.description)
              ? { description: row.description }
              : {}),
          }
        : {
            name: row.name,
            description: row.description,
            mode: row.mode,
            fileKey: row.fileKey,
            sourceAttachmentId: row.sourceAttachmentId,
            sourceDocumentId: row.sourceDocumentId,
            sourceTaskId: row.sourceTaskId,
          };
    });
  }
  if (!same(draft.dependencies, baseline.dependencies))
    body.dependencies = structuredClone(draft.dependencies);
  if (!same(draft.taskDependencies, baseline.taskDependencies))
    body.taskDependencies = structuredClone(draft.taskDependencies);
  return body;
}
