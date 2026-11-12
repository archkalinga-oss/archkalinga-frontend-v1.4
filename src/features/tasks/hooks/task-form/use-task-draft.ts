import { useState } from "react";
import type {
  TaskBundleInput,
  TaskBundleUpload,
} from "../../api/task-bundle-api";
import type { DependencyDraft } from "../../schemas/dependency.schema";

type ChecklistDraft = TaskBundleInput["checklists"][number];

/** The editable collections belong to the wizard; nested forms commit only on Save. */
export function useTaskDraft(
  parentTaskId?: string,
  branchFrom?: TaskBundleInput["branchFrom"],
  initialDraft?: TaskBundleInput,
) {
  const [task, setTask] = useState<TaskBundleInput["task"]>(
    () =>
      initialDraft?.task ?? {
        title: "",
        description: "",
        ...(branchFrom ? {} : { parentTaskId: parentTaskId ?? null }),
        assigneeUserIds: [],
      },
  );
  const [initialTask] = useState(task);
  const [checklists, setChecklists] = useState<TaskBundleInput["checklists"]>(
    initialDraft?.checklists ?? [],
  );
  const [dependencies, setDependencies] = useState<
    TaskBundleInput["dependencies"]
  >(initialDraft?.dependencies ?? []);
  const [taskDependencies, setTaskDependencies] = useState<
    TaskBundleInput["taskDependencies"]
  >(initialDraft?.taskDependencies ?? []);
  const [starters, setStarters] = useState<TaskBundleInput["starterDocuments"]>(
    initialDraft?.starterDocuments ?? [],
  );
  const [files, setFiles] = useState<TaskBundleUpload[]>([]);
  const [checklistDraft, setChecklistDraft] = useState<ChecklistDraft | null>(
    null,
  );
  const [dependencyDraft, setDependencyDraft] =
    useState<DependencyDraft | null>(null);

  function saveChecklistDraft(item: ChecklistDraft) {
    setChecklists(
      checklists.some((value) => value.localId === item.localId)
        ? checklists.map((value) =>
            value.localId === item.localId ? item : value,
          )
        : [...checklists, item],
    );
    setChecklistDraft(null);
  }

  function saveDependencyDraft(draft: DependencyDraft) {
    if (draft.kind === "checklist")
      setDependencies(
        draft.index === undefined
          ? [...dependencies, draft.value]
          : dependencies.map((value, index) =>
              index === draft.index ? draft.value : value,
            ),
      );
    else
      setTaskDependencies(
        draft.index === undefined
          ? [...taskDependencies, draft.value]
          : taskDependencies.map((value, index) =>
              index === draft.index ? draft.value : value,
            ),
      );
    setDependencyDraft(null);
  }

  function replaceDraft(input: TaskBundleInput) {
    setTask(input.task);
    setChecklists(input.checklists);
    setStarters(input.starterDocuments);
    setDependencies(input.dependencies);
    setTaskDependencies(input.taskDependencies);
    setFiles([]);
  }
  const hasCollectionChanges =
    !!checklists.length ||
    !!starters.length ||
    !!dependencies.length ||
    !!taskDependencies.length ||
    !!files.length ||
    JSON.stringify(task) !== JSON.stringify(initialTask);

  return {
    replaceDraft,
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
    hasCollectionChanges,
  };
}
