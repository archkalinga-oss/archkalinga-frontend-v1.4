"use client";
import { decodeDisplayText, normalizeText } from "@/shared/lib/normalize-text";

import { boardStages } from "@/features/tasks/constants/board-stages";
import { cn } from "@/shared/lib/utils";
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
import { ListFilter, Search, UserRound, X } from "lucide-react";
import type { ReactNode } from "react";

import type { BoardFilters } from "../../interfaces/board-filters";
export function BoardFilterBar({
  filters,
  tasks,
  onChange,
  onClear,
  canFilterMine,
  summary,
  boardActions,
}: {
  filters: BoardFilters;
  tasks: { value: string; label: string }[];
  onChange: (values: Partial<BoardFilters>) => void;
  onClear: () => void;
  canFilterMine: boolean;
  summary: ReactNode;
  boardActions?: ReactNode;
}) {
  const stage = boardStages.find(({ id }) => id === filters.stage);
  const task = tasks.find(({ value }) => value === filters.task);
  const activeCount =
    Number(Boolean(stage)) +
    Number(Boolean(task)) +
    Number(filters.mine) +
    Number(Boolean(filters.review));
  const hasFilters = Boolean(activeCount || filters.filter);
  const chips = [
    filters.review && {
      label: "Awaiting my review",
      field: "Responsibility",
      clear: () => onChange({ review: false }),
    },
    stage && {
      label: stage.label,
      field: "Stage",
      clear: () => onChange({ stage: "" }),
    },
    task && {
      label: task.label,
      field: "Parent task",
      clear: () => onChange({ task: "" }),
    },
  ];

  return (
    <div className="min-w-0 rounded-xl border border-slate-200 bg-white">
      <div className="flex flex-wrap items-center gap-2 p-2.5 sm:px-3">
        <Popover>
          <PopoverTrigger
            render={<Button variant={activeCount ? "secondary" : "ghost"} />}
            className={cn(
              "gap-2 px-2.5",
              activeCount &&
                "border-emerald-200 bg-emerald-50 text-emerald-900 hover:bg-emerald-100",
            )}
          >
            <ListFilter size={16} aria-hidden="true" />
            Filters
            {activeCount > 0 && (
              <span
                aria-label={decodeDisplayText(`${activeCount} active filters`)}
                className="rounded-full bg-emerald-100 px-1.5 text-xs text-emerald-900"
              >
                {activeCount}
              </span>
            )}
          </PopoverTrigger>
          <PopoverContent
            align="start"
            sideOffset={8}
            className="w-[min(22rem,calc(100vw-2rem))] max-h-(--available-height) overflow-y-auto rounded-xl p-0 shadow-xl"
          >
            <div className="flex items-start justify-between gap-3 border-b border-slate-200 px-4 py-3">
              <div>
                <PopoverTitle className="text-sm font-semibold text-slate-900">
                  Board filters
                </PopoverTitle>
                <PopoverDescription className="mt-1 text-xs text-slate-600">
                  Narrow the checklists shown on this board.
                </PopoverDescription>
              </div>
              <PopoverClose
                render={<Button variant="ghost" />}
                className="size-8 shrink-0 p-0"
                aria-label="Close board filters"
              >
                <X size={16} aria-hidden="true" />
              </PopoverClose>
            </div>
            <div className="grid gap-4 p-4">
              <Button
                variant={filters.review ? "secondary" : "ghost"}
                aria-pressed={Boolean(filters.review)}
                className="justify-start"
                disabled={!canFilterMine}
                onClick={() =>
                  onChange({ review: !filters.review, mine: false, stage: "" })
                }
              >
                Awaiting my review
              </Button>
              <div
                className="grid gap-2"
                role="group"
                aria-label="Workflow stage"
              >
                <span className="text-xs font-semibold text-slate-800">
                  Stage
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {[
                    { id: "", label: "All stages", dot: "" },
                    ...boardStages,
                  ].map(({ id, label, dot }) => (
                    <Button
                      key={id}
                      variant={filters.stage === id ? "secondary" : "ghost"}
                      aria-pressed={filters.stage === id}
                      className={cn(
                        "px-2.5",
                        filters.stage === id &&
                          "border-emerald-200 bg-emerald-50 text-emerald-900",
                      )}
                      onClick={() => onChange({ stage: id })}
                    >
                      {dot && (
                        <span
                          aria-hidden="true"
                          className={cn("size-2 rounded-full", dot)}
                        />
                      )}
                      {normalizeText(label)}
                    </Button>
                  ))}
                </div>
              </div>
              <div className="grid gap-2">
                <span className="text-xs font-semibold text-slate-800">
                  Parent task
                </span>
                <SelectField
                  aria-label="Parent task"
                  value={filters.task}
                  onValueChange={(value) => onChange({ task: value })}
                  options={[{ value: "", label: "All tasks" }, ...tasks]}
                />
              </div>
            </div>
            {hasFilters && (
              <div className="flex justify-end border-t border-slate-200 px-3 py-2">
                <Button variant="ghost" onClick={onClear}>
                  Clear all filters
                </Button>
              </div>
            )}
          </PopoverContent>
        </Popover>
        <Button
          variant={filters.mine ? "secondary" : "ghost"}
          className={cn(
            "gap-2 px-2.5",
            filters.mine &&
              "border-emerald-200 bg-emerald-50 text-emerald-900 hover:bg-emerald-100",
          )}
          disabled={!canFilterMine}
          aria-pressed={filters.mine}
          onClick={() => onChange({ mine: !filters.mine, review: false })}
        >
          <UserRound size={15} aria-hidden="true" />
          My work
        </Button>
        <div
          role="search"
          aria-label="Search this board"
          className="relative order-2 min-w-0 basis-full sm:order-none sm:ml-auto sm:w-48 sm:basis-auto"
        >
          <Search
            size={16}
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 left-2.5 -translate-y-1/2 text-slate-500"
          />
          <Input
            type="search"
            aria-label="Search board"
            placeholder="Search board…"
            className="h-9 bg-slate-50 pl-8 text-sm placeholder:text-slate-500"
            value={filters.filter}
            onChange={(event) => onChange({ filter: event.target.value })}
          />
        </div>
        {!hasFilters && (
          <div className="ml-auto text-xs text-slate-500 sm:ml-2">
            {summary}
          </div>
        )}
        <div className="ml-auto shrink-0 sm:ml-0">{boardActions}</div>
      </div>
      {hasFilters && (
        <div className="flex min-h-10 flex-wrap items-center gap-2 rounded-b-xl border-t border-slate-100 bg-slate-50/60 px-3 py-1.5">
          {chips.map(
            (chip) =>
              chip && (
                <Button
                  key={chip.field}
                  variant="unstyled"
                  className="max-w-full gap-1.5 rounded-full border border-slate-200 bg-white px-2.5 py-1 text-xs text-slate-700 hover:bg-slate-100"
                  aria-label={decodeDisplayText(
                    `Clear ${chip.field.toLowerCase()} filter: ${chip.label}`,
                  )}
                  onClick={chip.clear}
                >
                  <span className="min-w-0 truncate">
                    <strong className="font-medium">
                      {decodeDisplayText(chip.field)}:
                    </strong>{" "}
                    {normalizeText(chip.label)}
                  </span>
                  <X size={12} className="shrink-0" aria-hidden="true" />
                </Button>
              ),
          )}
          <Button
            variant="ghost"
            className="min-h-7 px-2 py-1 text-xs"
            onClick={onClear}
          >
            Clear all
          </Button>
          <div className="ml-auto text-xs text-slate-600">{summary}</div>
        </div>
      )}
    </div>
  );
}
