"use client";
import { decodeDisplayText, normalizeText } from "@/shared/lib/normalize-text";

import { userMessage } from "@/shared/lib/user-message";

import { Button } from "@/shared/ui/button";
import { DatePicker } from "@/shared/ui/date-picker";
import { Modal } from "@/shared/ui/dialog";
import { Input } from "@/shared/ui/input";
import { Textarea } from "@/shared/ui/textarea";

import { useWorkspaceOrProjectCreation } from "../../hooks/project-list/use-workspace-or-project-creation";
import {
  creationNameMaximumLength,
  projectDescriptionMaximumLength,
} from "../../schemas/create-workspace-or-project.schema";
export type CreateWorkspaceOrProjectFormProps = {
  workspaceId?: string;
  onClose: () => void;
  required?: boolean;
  onWorkspaceCreated?: () => void;
};
export function CreateWorkspaceOrProjectForm({
  workspaceId,
  onClose,
  required = false,
  onWorkspaceCreated,
}: CreateWorkspaceOrProjectFormProps) {
  const {
    name,
    setName,
    step,
    setStep,
    description,
    setDescription,
    start,
    setStart,
    finish,
    setFinish,
    saved,
    mutation,
    outcomeUnknown,
    submit,
  } = useWorkspaceOrProjectCreation(workspaceId, onClose, onWorkspaceCreated);
  const form = (
    <form className="stack grid gap-4 min-w-0 *:min-w-0" onSubmit={submit}>
      {workspaceId && (
        <ol
          className="creation-steps flex p-0 list-none gap-5 mt-0 mr-0 mb-3 ml-0 [&_li]:flex [&_li]:gap-2 [&_li]:items-center [&_li]:text-(--muted) [&_li]:text-[12px] [&_span]:grid [&_span]:place-items-center [&_span]:w-6.5 [&_span]:h-6.5 [&_span]:border [&_span]:border-solid [&_span]:border-(--border) [&_span]:rounded-full **:aria-[current]:text-(--accent) **:aria-[current]:font-semibold [&_[aria-current]_span]:text-white [&_[aria-current]_span]:[background:var(--focus)]"
          aria-label="Creation progress"
        >
          {["Basics", "Timeline", "Review"].map((label, index) => (
            <li key={label} aria-current={step === index ? "step" : undefined}>
              <span>{index + 1}</span>
              {normalizeText(label)}
            </li>
          ))}
        </ol>
      )}
      <fieldset
        className="stack grid gap-4 min-w-0 *:min-w-0"
        hidden={!!workspaceId && step !== 0}
        disabled={
          saved ||
          mutation.isPending ||
          outcomeUnknown ||
          (!!workspaceId && step !== 0)
        }
      >
        <label>
          Name
          <Input
            required
            maxLength={creationNameMaximumLength}
            value={name}
            disabled={saved}
            onChange={(event) => setName(event.target.value)}
          />
        </label>
        {workspaceId && (
          <>
            <label>
              Description
              <Textarea
                maxLength={projectDescriptionMaximumLength}
                value={description}
                disabled={saved}
                onChange={(event) => setDescription(event.target.value)}
              />
            </label>
          </>
        )}
      </fieldset>
      {workspaceId && (
        <fieldset
          className="stack grid gap-4 min-w-0 *:min-w-0"
          hidden={step !== 1}
          disabled={saved || mutation.isPending || outcomeUnknown || step !== 1}
        >
          <div className="form-grid grid grid-cols-[1fr_1fr] gap-4.5 [@media(max-width:600px)]:grid-cols-[1fr]">
            <label>
              Planned start
              <DatePicker
                value={start}
                disabled={saved}
                onValueChange={setStart}
              />
            </label>
            <label>
              Required finish
              <DatePicker
                value={finish}
                disabled={saved}
                onValueChange={setFinish}
              />
            </label>
          </div>
        </fieldset>
      )}
      {workspaceId && step === 2 && (
        <section className="panel stack bg-white bg-none border border-solid border-(--border) rounded-(--radius) p-5.5 grid gap-4 min-w-0 [@media(max-width:600px)]:p-4 *:min-w-0">
          <h3>Review your project</h3>
          <dl className="creation-summary grid grid-cols-[120px_1fr] gap-3 m-0 [&_dt]:text-(--muted) [&_dd]:m-0 [&_dd]:wrap-anywhere [&_dd]:whitespace-pre-wrap">
            <dt>Name</dt>
            <dd>{decodeDisplayText(name)}</dd>
            <dt>Description</dt>
            <dd>{decodeDisplayText(description || "No description")}</dd>
            <dt>Planned start</dt>
            <dd>{decodeDisplayText(start || "Not set")}</dd>
            <dt>Required finish</dt>
            <dd>{decodeDisplayText(finish || "Not set")}</dd>
          </dl>
          <Button
            type="button"
            variant="ghost"
            disabled={saved || mutation.isPending || outcomeUnknown}
            onClick={() => setStep(0)}
          >
            Edit project details
          </Button>
        </section>
      )}
      {mutation.isError && (
        <p
          role="alert"
          className="inline-notice pt-3 pr-3.5 pb-3 pl-3.5 border border-solid border-[#e5e7eb] rounded-[7px] bg-[#fafbfc] bg-none text-[#687385] text-[12px] mt-3.5 mr-0 mb-3.5 ml-0"
        >
          {userMessage(
            mutation.error.message,
            "We couldn’t load the latest project information. Please try again.",
          )}
          Your draft is still here. Refresh your workspaces to check whether it
          was created before trying again.
        </p>
      )}
      <div className="form-actions flex justify-end gap-2 pt-5 mt-5 border-t border-t-(--border)">
        {!required && (
          <Button
            type="button"
            variant="secondary"
            disabled={mutation.isPending}
            onClick={onClose}
          >
            Cancel
          </Button>
        )}
        {workspaceId && step > 0 && (
          <Button
            type="button"
            variant="secondary"
            disabled={mutation.isPending || saved || outcomeUnknown}
            onClick={() => setStep(step - 1)}
          >
            Back
          </Button>
        )}
        <Button
          type="submit"
          disabled={
            mutation.isPending || saved || !name.trim() || outcomeUnknown
          }
        >
          {decodeDisplayText(
            workspaceId && step < 2
              ? "Continue"
              : mutation.isPending
                ? "Creating…"
                : `Create ${workspaceId ? "project" : "workspace"}`,
          )}
        </Button>
      </div>
    </form>
  );
  if (required)
    return (
      <section
        className="stack grid gap-4 min-w-0 *:min-w-0"
        aria-label="Create workspace"
      >
        <h1>Create your first workspace</h1>
        <p>Create a workspace to continue to your projects and team.</p>
        {form}
      </section>
    );
  return (
    <Modal
      open
      onOpenChange={(open) => {
        if (!open && !mutation.isPending) onClose();
      }}
      title={decodeDisplayText(
        `Create ${workspaceId ? "project" : "workspace"}`,
      )}
      description={decodeDisplayText(
        workspaceId
          ? "Give your project a name and set its timeline."
          : "Create a workspace to organize your projects and team.",
      )}
    >
      {form}
    </Modal>
  );
}
