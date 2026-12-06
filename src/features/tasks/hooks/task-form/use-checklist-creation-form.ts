import { useState, type FormEvent } from "react";
import type { TaskBundleInput } from "../../api/task-bundle-api";
import { checklistCreationSchema } from "../../schemas/checklist-creation.schema";

type ChecklistDraft = TaskBundleInput["checklists"][number];

/** Keep a nested copy until Save; Cancel leaves the parent's collection untouched. */
export function useChecklistCreationForm(
  initial: ChecklistDraft,
  onSave: (item: ChecklistDraft) => void,
  onDraftChange?: (item: ChecklistDraft) => void,
) {
  const [draft, setDraft] = useState<ChecklistDraft>(() =>
    structuredClone(initial),
  );
  const [step, setStep] = useState(0);
  const [error, setError] = useState("");
  const patch = (value: Partial<ChecklistDraft>) => {
    const next = { ...draft, ...value };
    setDraft(next);
    onDraftChange?.(next);
  };

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    event.stopPropagation();
    const title = checklistCreationSchema.shape.title.safeParse(draft.title);
    if (!title.success) {
      setError(title.error.issues[0].message);
      setStep(0);
      return;
    }
    if (step < 2) {
      setError("");
      setStep(step + 1);
      return;
    }
    const values = checklistCreationSchema.safeParse(draft);
    if (!values.success) {
      setError(values.error.issues[0].message);
      return;
    }
    onSave({
      ...draft,
      title: values.data.title,
      deliverables: draft.deliverables.map((d, index) => ({
        ...d,
        name: values.data.deliverables[index].name,
      })),
    });
  }

  return { draft, patch, step, setStep, error, setError, submit };
}
