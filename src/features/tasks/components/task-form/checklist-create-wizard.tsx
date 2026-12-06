"use client";
import { decodeDisplayText, normalizeText } from "@/shared/lib/normalize-text";

import { Button } from "@/shared/ui/button";
import { Input } from "@/shared/ui/input";
import { Textarea } from "@/shared/ui/textarea";
import { Plus, Trash2 } from "lucide-react";
import { useEffect, useRef } from "react";
import type { TaskBundleInput } from "../../api/task-bundle-api";
import { useChecklistCreationForm } from "../../hooks/task-form/use-checklist-creation-form";
import { checklistCreationConstraints } from "../../schemas/checklist-creation.schema";
import { TaskScheduleFields } from "./task-schedule-fields";

type Item = TaskBundleInput["checklists"][number];
const steps = ["Details", "Schedule", "Deliverables"];

export function ChecklistCreateWizard({
  initial,
  existing,
  onCancel,
  onSave,
  onDraftChange,
}: {
  initial: Item;
  existing: boolean;
  onCancel: () => void;
  onSave: (item: Item) => void;
  onDraftChange?: (item: Item) => void;
}) {
  const { draft, patch, step, setStep, error, setError, submit } =
    useChecklistCreationForm(initial, onSave, onDraftChange);
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    heading.current?.focus();
  }, [step]);
  return (
    <form
      className="stack checklist-create-wizard grid gap-4 min-w-0 *:min-w-0 max-w-165 mt-0 mr-auto mb-0 ml-auto [&_header_h2]:text-[24px] [&_header_h2]:mt-2 [&_header_h2]:mr-0 [&_header_h2]:mb-2 [&_header_h2]:ml-0 [&_header_p]:mt-2 [&_header_p]:mr-0 [&_header_p]:mb-2 [&_header_p]:ml-0"
      onSubmit={submit}
    >
      <ol
        className="checklist-mini-steps flex gap-6 pt-0 pr-0 pb-5 pl-0 m-0 list-none border-b border-b-[#e4e7ec] [&_li]:flex [&_li]:items-center [&_li]:gap-2 [&_li]:text-[#687386] [&_li]:text-[13px] [&_li_span]:grid [&_li_span]:place-items-center [&_li_span]:w-6 [&_li_span]:h-6 [&_li_span]:rounded-full [&_li_span]:bg-[#f1f5fa] [&_li_span]:bg-none [&_li.is-reached_span]:bg-[#3469b3] [&_li.is-reached_span]:bg-none [&_li.is-reached_span]:text-white [&_li[aria-current]]:text-[#182232] [&_li[aria-current]]:font-semibold [@media(max-width:600px)]:gap-3 [@media(max-width:600px)]:flex-wrap"
        aria-label="Checklist creation progress"
      >
        {steps.map((label, index) => (
          <li
            key={label}
            aria-current={step === index ? "step" : undefined}
            className={index <= step ? "is-reached" : ""}
          >
            <span>{index + 1}</span>
            {normalizeText(label)}
          </li>
        ))}
      </ol>
      <header>
        <p className="eyebrow text-[12px] tracking-[1.3px] uppercase text-[#858b96] mb-2.5">
          Step {step + 1} of 3
        </p>
        <h2 ref={heading} tabIndex={-1}>
          {decodeDisplayText(steps[step])}
        </h2>
        <p className="muted text-[var(--muted)]">
          {decodeDisplayText(
            [
              "Describe one clear, measurable piece of work.",
              "Set an optional duration and earliest start.",
              "Define the outputs your team will provide. Files are attached later.",
            ][step],
          )}
        </p>
      </header>
      <div className="checklist-wizard-body min-h-60 pt-3 pr-0 pb-3 pl-0">
        {step === 0 && (
          <div className="stack grid gap-4 min-w-0 *:min-w-0">
            <label>
              Checklist title
              <Input
                required
                maxLength={checklistCreationConstraints.title}
                value={draft.title}
                onChange={(e) => patch({ title: e.target.value })}
              />
            </label>
            <label>
              Description{" "}
              <span className="muted text-[var(--muted)]">(optional)</span>
              <Textarea
                maxLength={checklistCreationConstraints.description}
                rows={5}
                value={draft.description}
                onChange={(e) => patch({ description: e.target.value })}
              />
            </label>
          </div>
        )}
        {step === 1 && (
          <div className="stack grid gap-4 min-w-0 *:min-w-0">
            <TaskScheduleFields value={draft} onChange={patch} />
            <p className="muted text-[var(--muted)]">
              You can continue without setting a schedule.
            </p>
          </div>
        )}
        {step === 2 && (
          <div className="stack grid gap-4 min-w-0 *:min-w-0">
            {!draft.deliverables.length && (
              <div className="package-empty flex flex-col items-center gap-2.5 text-center pt-8 pr-5 pb-8 pl-5 border border-dashed border-[#cdd7e5] rounded-[10px] bg-[#f8fafd] bg-none text-[#687386] [&_strong]:text-[#243248] [&_strong]:text-[15px] [&_p]:m-0 [&_p]:text-[13px]">
                <strong>No deliverables yet</strong>
                <p>Add an expected output, or finish without one.</p>
              </div>
            )}
            {draft.deliverables.map((d, index) => (
              <div
                className="package-card stack grid gap-4 min-w-0 *:min-w-0 border border-solid border-[#e1e6ee] rounded-[10px] pt-3.5 pr-4 pb-3.5 pl-4 bg-[#fff] bg-none [&_>_.actions]:mt-2 [&_>_.actions]:justify-end"
                key={index}
              >
                <div className="package-item-heading flex items-center justify-between gap-3 [@media(max-width:600px)]:flex-wrap [@media(max-width:600px)]:[&_>_.package-badge]:hidden">
                  <strong>Deliverable {index + 1}</strong>
                  <Button
                    type="button"
                    variant="ghost"
                    aria-label={decodeDisplayText(
                      `Remove deliverable ${index + 1}`,
                    )}
                    onClick={() =>
                      patch({
                        deliverables: draft.deliverables.filter(
                          (_, i) => i !== index,
                        ),
                      })
                    }
                  >
                    <Trash2 size={16} />
                  </Button>
                </div>
                <label>
                  Name
                  <Input
                    required
                    maxLength={checklistCreationConstraints.deliverableName}
                    value={d.name}
                    onChange={(e) =>
                      patch({
                        deliverables: draft.deliverables.map((v, i) =>
                          i === index ? { ...v, name: e.target.value } : v,
                        ),
                      })
                    }
                  />
                </label>
                <label>
                  Description{" "}
                  <span className="muted text-[var(--muted)]">(optional)</span>
                  <Textarea
                    maxLength={
                      checklistCreationConstraints.deliverableDescription
                    }
                    rows={2}
                    value={d.description}
                    onChange={(e) =>
                      patch({
                        deliverables: draft.deliverables.map((v, i) =>
                          i === index
                            ? { ...v, description: e.target.value }
                            : v,
                        ),
                      })
                    }
                  />
                </label>
              </div>
            ))}
            <Button
              type="button"
              variant="secondary"
              disabled={
                draft.deliverables.length >=
                checklistCreationConstraints.deliverables
              }
              onClick={() =>
                patch({
                  deliverables: [
                    ...draft.deliverables,
                    { name: "", description: "" },
                  ],
                })
              }
            >
              <Plus size={16} /> Add deliverable
            </Button>
          </div>
        )}
      </div>
      {error && <p role="alert">{normalizeText(error)}</p>}
      <div className="form-actions wizard-footer flex justify-end gap-2 mt-5 border-t border-t-[#e4e7ec] pt-4 sticky bottom-0 bg-[#fff] bg-none z-2 pb-3">
        <Button type="button" variant="ghost" onClick={onCancel}>
          Cancel
        </Button>
        {step > 0 && (
          <Button
            type="button"
            variant="secondary"
            onClick={() => {
              setError("");
              setStep(step - 1);
            }}
          >
            Back
          </Button>
        )}
        <Button type="submit">
          {step < 2 ? "Next" : existing ? "Save changes" : "Add checklist"}
        </Button>
      </div>
    </form>
  );
}
