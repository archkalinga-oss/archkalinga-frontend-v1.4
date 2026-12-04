"use client";
import { decodeDisplayText } from "@/shared/lib/normalize-text";
import { Button } from "@/shared/ui/button";
import { Input } from "@/shared/ui/input";
import {
  Popover,
  PopoverClose,
  PopoverContent,
  PopoverDescription,
  PopoverTitle,
  PopoverTrigger,
} from "@/shared/ui/popover";
import { SelectField } from "@/shared/ui/select-field";
import { ListFilter, Search, X } from "lucide-react";

export type TaskListFilter = {
  search: string;
  stage?: string;
  offset?: number;
};
export const taskStageLabels = {
  TODO: "To do",
  IN_PROGRESS: "In progress",
  IN_REVIEW: "In review",
  DONE: "Done",
};

export function TaskListFilters({
  value,
  onChange,
}: {
  value: TaskListFilter;
  onChange: (value: TaskListFilter) => void;
}) {
  const count = Number(!!value.search.trim()) + Number(!!value.stage);
  return (
    <Popover>
      <PopoverTrigger
        className="task-list-filter-trigger inline-flex items-center justify-center gap-1.5 min-w-8.5 h-8.5 p-1.5 text-[#64748b] bg-white bg-none border border-solid border-(--border) rounded-[7px] cursor-pointer [&:hover]:text-[#2455ff] [&:hover]:border-[#c5d3ff] [&:hover]:bg-[#f2f5ff] [&:hover]:bg-none data-active:text-[#2455ff] data-active:border-[#c5d3ff] data-active:bg-[#f2f5ff] data-active:bg-none data-popup-open:text-[#2455ff] data-popup-open:border-[#c5d3ff] data-popup-open:bg-[#f2f5ff] data-popup-open:bg-none"
        aria-label={decodeDisplayText(
          count ? `Filter tasks (${count} active)` : "Filter tasks",
        )}
        title="Filter tasks"
        data-active={count > 0 || undefined}
      >
        <ListFilter size={18} aria-hidden="true" />
        {count > 0 && (
          <span className="task-list-filter-count text-[11px] font-semibold">
            {count}
          </span>
        )}
      </PopoverTrigger>
      <PopoverContent
        side="bottom"
        align="end"
        sideOffset={8}
        positionerClassName="z-60"
        className="task-list-filter-panel w-[min(360px,calc(100vw-24px))] max-h-[min(550px,var(--available-height))] overflow-y-auto p-4.5 border border-solid border-(--border) rounded-xl bg-white bg-none shadow-[0_12px_40px_#17223820,0_2px_8px_#1722380a] [&_>_p]:mt-1.5 [&_>_p]:mr-0 [&_>_p]:mb-5 [&_>_p]:ml-0 [&_>_p]:text-[12px] [&_>_p]:text-[#64748b]"
      >
        <div className="task-list-filter-heading flex items-center justify-between gap-3 [&_h2]:text-[15px] [&_h2]:m-0">
          <PopoverTitle>Filters</PopoverTitle>
          <PopoverClose
            className="icon-button border border-solid border-(--border) rounded-md bg-white bg-none w-8 h-8 inline-flex items-center justify-center"
            aria-label="Close filters"
          >
            <X size={16} aria-hidden="true" />
          </PopoverClose>
        </div>
        <PopoverDescription>
          Show tasks that match all selected filters.
        </PopoverDescription>
        <div className="task-list-filter-fields grid gap-4 [&_label]:text-[12px] [&_label]:text-[#475569]">
          <label>
            Task name
            <span className="task-list-search-field relative block [&_>_svg]:absolute [&_>_svg]:left-2.75 [&_>_svg]:top-1/2 [&_>_svg]:transform-[translateY(-50%)] [&_>_svg]:text-[#94a3b8] [&_input]:pl-8.75">
              <Search size={16} aria-hidden="true" />
              <Input
                placeholder="Search tasks…"
                value={value.search}
                onChange={(event) =>
                  onChange({ ...value, search: event.target.value })
                }
              />
            </span>
          </label>
          <label>
            Status
            <SelectField
              value={value.stage ?? ""}
              onValueChange={(stage) =>
                onChange({ ...value, stage: stage || undefined })
              }
              options={[
                { value: "", label: "All statuses" },
                ...Object.entries(taskStageLabels).map(([stage, label]) => ({
                  value: stage,
                  label,
                })),
              ]}
            />
          </label>
        </div>
        <div className="task-list-filter-footer flex items-center justify-between gap-3 mt-5 pt-3.5 border-t border-t-(--border)">
          <Button
            variant="ghost"
            disabled={!count}
            onClick={() => onChange({ search: "" })}
          >
            Clear filters
          </Button>
          <PopoverClose render={<Button variant="secondary" />}>
            Done
          </PopoverClose>
        </div>
      </PopoverContent>
    </Popover>
  );
}
