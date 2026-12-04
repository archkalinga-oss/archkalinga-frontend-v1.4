"use client";
import { decodeDisplayText } from "@/shared/lib/normalize-text";

import { Button } from "@/shared/ui/button";
import { ChevronDown, ChevronUp, ListChecks, Plus, Trash2 } from "lucide-react";
import type { TaskBundleInput } from "../../api/task-bundle-api";
type Item = TaskBundleInput["checklists"][number];
export function TaskChecklistItems({
  items,
  onChange,
  limit,
  onEdit,
  lockedIds = [],
}: {
  items: Item[];
  onChange: (items: Item[]) => void;
  limit: number;
  onEdit: (item: Item) => void;
  lockedIds?: string[];
}) {
  const locked = (item: Item) => !!item.id && lockedIds.includes(item.id);
  const hasLocked = items.some(locked);
  return (
    <section className="stack grid gap-4 min-w-0 *:min-w-0">
      <div className="package-section-heading flex items-center justify-between gap-3 pb-4 border-b border-b-[#e4e7ec] [&_h3]:m-0 [&_p]:mr-0 [&_p]:mb-0 [&_p]:ml-0 [&_p]:mt-1.5 [&_p]:text-[13px] [@media(max-width:600px)]:flex-wrap">
        <div>
          <h3>
            Checklist items{" "}
            <span className="package-count inline-flex items-center rounded-md bg-[#f1f5fa] bg-none text-[#52647c] pt-0.75 pr-2 pb-0.75 pl-2 text-[12px] font-medium ml-1.5">
              {items.length}
            </span>
          </h3>
          <p className="muted text-[var(--muted)]">
            Define the work and the deliverables your team will provide.
          </p>
        </div>
        <Button
          type="button"
          variant="secondary"
          disabled={items.length >= limit}
          onClick={() =>
            onEdit({
              localId: crypto.randomUUID(),
              title: "",
              description: "",
              deliverables: [],
            })
          }
        >
          <Plus size={16} /> Add checklist
        </Button>
      </div>
      {!items.length && (
        <div className="package-empty flex flex-col items-center gap-2.5 text-center pt-8 pr-5 pb-8 pl-5 border border-dashed border-[#cdd7e5] rounded-[10px] bg-[#f8fafd] bg-none text-[#687386] [&_strong]:text-[#243248] [&_strong]:text-[15px] [&_p]:m-0 [&_p]:text-[13px]">
          <ListChecks size={28} />
          <strong>Break the work into clear steps</strong>
          <p>Add a checklist item to describe a measurable piece of work.</p>
        </div>
      )}
      {items.map((item, index) => (
        <div
          className="package-card border border-solid border-[#e1e6ee] rounded-[10px] pt-3.5 pr-4 pb-3.5 pl-4 bg-[#fff] bg-none [&_>_.actions]:mt-2 [&_>_.actions]:justify-end"
          key={item.localId}
        >
          <div className="package-item-heading flex items-center justify-between gap-3 [@media(max-width:600px)]:flex-wrap [@media(max-width:600px)]:[&_>_.package-badge]:hidden">
            <span className="package-item-number grid place-items-center w-9 h-9 shrink-0 rounded-lg bg-[#edf3fb] bg-none text-[#3469b3]">
              {index + 1}
            </span>
            <div className="package-item-copy [&_p]:mr-0 [&_p]:mb-0 [&_p]:ml-0 [&_p]:text-[#687386] [&_p]:text-[12px] [&_p]:mt-1 [&_p]:wrap-anywhere min-w-0 flex-1 [&_strong]:block [&_strong]:wrap-anywhere [&_strong]:text-[14px] [&_.package-description]:[-webkit-line-clamp:1]">
              <strong>
                {decodeDisplayText(item.title || "Untitled checklist")}
              </strong>
              {locked(item) && <p>Linked child work · read-only</p>}
              <p className="package-description overflow-hidden [display:-webkit-box] [-webkit-line-clamp:2] [-webkit-box-orient:vertical]">
                {decodeDisplayText(item.description || "No description added.")}
              </p>
              <p>
                {decodeDisplayText(
                  item.durationDays !== undefined
                    ? `${item.durationDays} ${item.durationDays === 1 ? "day" : "days"} · `
                    : "",
                )}
                {decodeDisplayText(
                  item.earliestStartDate ? item.earliestStartDate + " · " : "",
                )}
                {item.deliverables.length}{" "}
                {item.deliverables.length === 1
                  ? "deliverable"
                  : "deliverables"}
              </p>
            </div>
            {!item.title.trim() && (
              <span className="package-badge inline-flex items-center rounded-md bg-[#f1f5fa] bg-none text-[#52647c] pt-0.75 pr-2 pb-0.75 pl-2 text-[12px] font-medium">
                Needs title
              </span>
            )}
            <Button
              type="button"
              variant="ghost"
              disabled={locked(item)}
              onClick={() => onEdit(item)}
            >
              Edit
            </Button>
          </div>
          <div className="actions flex gap-2 items-center flex-wrap [@media(max-width:600px)]:gap-1.5">
            <Button
              type="button"
              variant="ghost"
              aria-label={decodeDisplayText(`Move checklist ${index + 1} up`)}
              disabled={hasLocked || index === 0}
              onClick={() => {
                const reordered = [...items];
                reordered.splice(index - 1, 0, ...reordered.splice(index, 1));
                onChange(reordered);
              }}
            >
              <ChevronUp size={16} />
            </Button>
            <Button
              type="button"
              variant="ghost"
              aria-label={decodeDisplayText(`Move checklist ${index + 1} down`)}
              disabled={hasLocked || index === items.length - 1}
              onClick={() => {
                const reordered = [...items];
                reordered.splice(index + 1, 0, ...reordered.splice(index, 1));
                onChange(reordered);
              }}
            >
              <ChevronDown size={16} />
            </Button>
            <Button
              type="button"
              variant="ghost"
              aria-label={decodeDisplayText(`Remove checklist ${index + 1}`)}
              disabled={locked(item) || items.slice(index + 1).some(locked)}
              onClick={() => onChange(items.filter((_, i) => i !== index))}
            >
              <Trash2 size={16} />
            </Button>
          </div>
        </div>
      ))}
    </section>
  );
}
