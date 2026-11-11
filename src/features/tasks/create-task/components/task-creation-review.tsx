"use client";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/shared/ui/collapsible";
import { FileText, ListChecks } from "lucide-react";
import {
  useAssignmentMembers,
  useAssignmentRequests,
} from "../../assignments/assignment-members";

import { useAppSelector } from "@/store/hooks";
import { RichContent } from "@/shared/components/rich-content";
import { Button } from "@/shared/ui/button";
import type {
  TaskBundleUpload,
  TaskBundleInput,
} from "../../api/task-bundle-api";

export function TaskCreationReview({
  projectId,
  taskId,
  task,
  checklists,
  starters,
  files,
  dependencies,
  taskDependencies,
  locked,
  onEdit,
}: {
  projectId: string;
  taskId?: string;
  task: TaskBundleInput["task"];
  checklists: TaskBundleInput["checklists"];
  starters: TaskBundleInput["starterDocuments"];
  files: TaskBundleUpload[];
  dependencies: TaskBundleInput["dependencies"];
  taskDependencies: TaskBundleInput["taskDependencies"];
  locked: boolean;
  onEdit: (step: number) => void;
}) {
  const members = useAssignmentMembers(projectId);
  const requests = useAssignmentRequests(projectId, taskId, !!taskId);
  const names = useAppSelector((s) => s.assignments.names);
  const catalog = useAppSelector((s) => s.projects.classificationEntities);
  const checklistName = (id: string) =>
    checklists.find((item) => item.localId === id)?.title ??
    "Removed checklist";
  return (
    <div className="stack wizard-review grid gap-4 min-w-0 *:min-w-0 [&_.page-heading]:items-center [&_.page-heading]:mb-0 [@media(max-width:600px)]:[&_.page-heading]:flex-wrap">
      <section className="package-review-hero p-6 rounded-xl bg-[#f1f6fc] bg-none border border-solid border-[#dce7f5] [&_h3]:mt-2 [&_h3]:mr-0 [&_h3]:mb-4 [&_h3]:ml-0 [&_h3]:text-[24px] [&_h3]:wrap-anywhere [@media(max-width:600px)]:p-4.5">
        <p className="eyebrow text-[12px] tracking-[1.3px] uppercase text-[#858b96] mb-2.5">
          Task overview
        </p>
        <h3>{task.title}</h3>
        <div className="package-summary-stats flex flex-wrap gap-y-2 gap-x-5 text-[#52647c] text-[13px]">
          <span>
            {task.assigneeUserIds.length}{" "}
            {task.assigneeUserIds.length === 1 ? "member" : "members"}
          </span>
          <span>
            {task.durationDays === undefined
              ? "Duration not set"
              : task.durationDays + " days"}
          </span>
          <span>
            {task.earliestStartDate
              ? "Starts no earlier than " + task.earliestStartDate
              : "Start not set"}
          </span>
          <span>
            {starters.length} {starters.length === 1 ? "document" : "documents"}
          </span>
          <span>
            {checklists.length} checklist{" "}
            {checklists.length === 1 ? "item" : "items"}
          </span>
        </div>
      </section>
      <section className="panel stack bg-white bg-none border border-solid border-(--border) rounded-(--radius) p-5.5 grid gap-4 min-w-0 [@media(max-width:600px)]:p-4 *:min-w-0">
        <div className="page-heading flex justify-between gap-6 items-center mb-0 [&_.muted]:mt-1.75 [@media(max-width:600px)]:items-start [@media(max-width:600px)]:flex-col [@media(max-width:600px)]:gap-4 [&_>_.actions:has(.task-view-switcher)]:ml-auto [&_>_.actions:has(.task-view-switcher)]:max-w-full">
          <h3>Task details</h3>
          <Button
            type="button"
            variant="ghost"
            disabled={locked}
            aria-label="Edit task details"
            onClick={() => onEdit(0)}
          >
            Edit
          </Button>
        </div>
        <RichContent value={task.description} />
        <p>
          Classifications:{" "}
          {[
            task.taskTypeId,
            task.priorityId,
            task.severityId,
            ...(task.labelIds ?? []),
          ]
            .filter(Boolean)
            .map((id) => catalog[id!]?.name ?? "Current selection unavailable")
            .join(" · ") || "None"}
        </p>
        <p>{task.parentTaskId ? "Child task" : "Root task"}</p>
      </section>
      <section className="panel stack bg-white bg-none border border-solid border-(--border) rounded-(--radius) p-5.5 grid gap-4 min-w-0 [@media(max-width:600px)]:p-4 *:min-w-0">
        <div className="page-heading flex justify-between gap-6 items-center mb-0 [&_.muted]:mt-1.75 [@media(max-width:600px)]:items-start [@media(max-width:600px)]:flex-col [@media(max-width:600px)]:gap-4 [&_>_.actions:has(.task-view-switcher)]:ml-auto [&_>_.actions:has(.task-view-switcher)]:max-w-full">
          <h3>Selected people ({task.assigneeUserIds.length})</h3>
          <Button
            type="button"
            variant="ghost"
            disabled={locked}
            aria-label="Edit assigned members"
            onClick={() => onEdit(1)}
          >
            Edit
          </Button>
        </div>
        <p>
          Owning reportee:{" "}
          {task.reporteeMembershipId
            ? (members.data?.find(
                (member) => member.membershipId === task.reporteeMembershipId,
              )?.displayName ?? "Current reportee")
            : "Default reportee"}
        </p>
        {!task.assigneeUserIds.length && (
          <p className="muted text-[var(--muted)]">No assignees selected.</p>
        )}
        {members.isError && (
          <p role="alert">
            Member names could not refresh. Your selections are retained.
          </p>
        )}
        {task.assigneeUserIds.map((id) => (
          <p key={id}>
            {names[id] ?? "Selected person"} ·{" "}
            {requests?.items.find((r) => r.userId === id)?.status === "ACCEPTED"
              ? "Accepted"
              : "Pending acceptance"}
          </p>
        ))}
      </section>
      <section className="panel stack bg-white bg-none border border-solid border-(--border) rounded-(--radius) p-5.5 grid gap-4 min-w-0 [@media(max-width:600px)]:p-4 *:min-w-0">
        <div className="page-heading flex justify-between gap-6 items-center mb-0 [&_.muted]:mt-1.75 [@media(max-width:600px)]:items-start [@media(max-width:600px)]:flex-col [@media(max-width:600px)]:gap-4 [&_>_.actions:has(.task-view-switcher)]:ml-auto [&_>_.actions:has(.task-view-switcher)]:max-w-full">
          <h3>Schedule</h3>
          <Button
            type="button"
            variant="ghost"
            disabled={locked}
            aria-label="Edit schedule"
            onClick={() => onEdit(2)}
          >
            Edit
          </Button>
        </div>
        <ScheduleSummary value={task} />
        {task.durationDays === undefined &&
          !task.earliestStartDate &&
          !task.manualStartDate &&
          !task.manualFinishDate && (
            <p className="muted text-[var(--muted)]">No schedule set.</p>
          )}
      </section>
      <section className="panel stack bg-white bg-none border border-solid border-(--border) rounded-(--radius) p-5.5 grid gap-4 min-w-0 [@media(max-width:600px)]:p-4 *:min-w-0">
        <div className="page-heading flex justify-between gap-6 items-center mb-0 [&_.muted]:mt-1.75 [@media(max-width:600px)]:items-start [@media(max-width:600px)]:flex-col [@media(max-width:600px)]:gap-4 [&_>_.actions:has(.task-view-switcher)]:ml-auto [&_>_.actions:has(.task-view-switcher)]:max-w-full">
          <h3>Input documents ({starters.length})</h3>
          <Button
            type="button"
            variant="ghost"
            disabled={locked}
            aria-label="Edit input documents"
            onClick={() => onEdit(3)}
          >
            Edit
          </Button>
        </div>
        {!starters.length && (
          <p className="muted text-[var(--muted)]">
            No starter documents added.
          </p>
        )}
        {starters.map((document, index) => (
          <div
            className="package-document-summary flex gap-3 items-start p-3 border border-solid border-[#e4e7ec] rounded-lg [&_>_svg]:shrink-0 [&_>_svg]:text-[#3469b3] [&_p]:mt-1 [&_p]:mr-0 [&_p]:mb-0 [&_p]:ml-0 [&_p]:text-[13px] [&_p]:wrap-anywhere"
            key={index}
          >
            <FileText size={20} />
            <div>
              <strong>{document.name}</strong>
              <p>{document.description}</p>
              <p className="muted text-[var(--muted)]">
                {document.id
                  ? "Existing definition · versions remain in history"
                  : document.mode === "UPLOAD"
                    ? (files.find((file) => file.fileKey === document.fileKey)
                        ?.file.name ?? "Missing upload")
                    : `From project · exact version ${document.sourceAttachmentId ?? "unavailable"}`}
              </p>
            </div>
          </div>
        ))}
      </section>
      <section className="panel stack bg-white bg-none border border-solid border-(--border) rounded-(--radius) p-5.5 grid gap-4 min-w-0 [@media(max-width:600px)]:p-4 *:min-w-0">
        <div className="page-heading flex justify-between gap-6 items-center mb-0 [&_.muted]:mt-1.75 [@media(max-width:600px)]:items-start [@media(max-width:600px)]:flex-col [@media(max-width:600px)]:gap-4 [&_>_.actions:has(.task-view-switcher)]:ml-auto [&_>_.actions:has(.task-view-switcher)]:max-w-full">
          <h3>Checklists ({checklists.length})</h3>
          <Button
            type="button"
            variant="ghost"
            disabled={locked}
            aria-label="Edit checklists"
            onClick={() => onEdit(4)}
          >
            Edit
          </Button>
        </div>
        {!checklists.length && (
          <p className="muted text-[var(--muted)]">No checklist items added.</p>
        )}
        {checklists.map((item, index) => (
          <Collapsible
            className="package-card package-review-checklist border border-solid border-[#e1e6ee] rounded-[10px] pt-3.5 pr-4 pb-3.5 pl-4 bg-[#fff] bg-none [&_>_.actions]:mt-2 [&_>_.actions]:justify-end"
            key={item.localId}
          >
            <CollapsibleTrigger>
              <ListChecks size={18} />
              <strong>
                {index + 1}. {item.title}
              </strong>
              <span className="package-badge inline-flex items-center rounded-md bg-[#f1f5fa] bg-none text-[#52647c] pt-0.75 pr-2 pb-0.75 pl-2 text-[12px] font-medium">
                {item.deliverables.length}{" "}
                {item.deliverables.length === 1
                  ? "deliverable"
                  : "deliverables"}
              </span>
            </CollapsibleTrigger>
            <CollapsibleContent keepMounted>
              <div className="stack package-item-editor grid gap-4 min-w-0 *:min-w-0 border-t border-t-[#e4e7ec] mt-3.5 pt-4.5 [[hidden]]:hidden">
                <RichContent value={item.description} />
                <ScheduleSummary value={item} />
                {item.deliverables.map((document, d) => (
                  <div key={d}>
                    <strong>Deliverable: {document.name}</strong>
                    <p>{document.description}</p>
                  </div>
                ))}
              </div>
            </CollapsibleContent>
          </Collapsible>
        ))}
        {dependencies.map((edge, index) => (
          <p key={index}>
            {checklistName(edge.predecessor)} → {checklistName(edge.successor)}{" "}
            ·{" "}
            {
              {
                FS: "Finish to start",
                SS: "Start to start",
                FF: "Finish to finish",
                SF: "Start to finish",
              }[edge.type]
            }{" "}
            · {edge.lagDays} days lag
          </p>
        ))}
        {taskDependencies.length > 0 && (
          <p>
            {taskDependencies.length} existing task{" "}
            {taskDependencies.length === 1 ? "dependency" : "dependencies"}.
            Review the selected tasks in Checklists.
          </p>
        )}
      </section>
      <p className="inline-notice pt-3 pr-3.5 pb-3 pl-3.5 border border-solid border-[#e5e7eb] rounded-[7px] bg-[#fafbfc] bg-none text-[#687385] text-[12px] mt-3.5 mr-0 mb-3.5 ml-0">
        Nothing is saved until you choose Create task. Your task, checklist
        items and documents will be submitted together.
      </p>
    </div>
  );
}

function ScheduleSummary({
  value,
}: {
  value: Pick<
    TaskBundleInput["task"],
    | "durationDays"
    | "earliestStartDate"
    | "manualStartDate"
    | "manualFinishDate"
  >;
}) {
  return (
    <dl className="wizard-schedule flex flex-wrap gap-y-3 gap-x-6 m-0 [&_dt]:text-[12px] [&_dt]:text-[#687386] [&_dd]:mt-1 [&_dd]:mr-0 [&_dd]:mb-0 [&_dd]:ml-0">
      {value.durationDays !== undefined && (
        <div>
          <dt>Duration</dt>
          <dd>{value.durationDays} days</dd>
        </div>
      )}
      {value.earliestStartDate && (
        <div>
          <dt>Earliest start</dt>
          <dd>{value.earliestStartDate}</dd>
        </div>
      )}
      {value.manualStartDate && (
        <div>
          <dt>Manual start</dt>
          <dd>{value.manualStartDate}</dd>
        </div>
      )}
      {value.manualFinishDate && (
        <div>
          <dt>Manual finish</dt>
          <dd>{value.manualFinishDate}</dd>
        </div>
      )}
    </dl>
  );
}
