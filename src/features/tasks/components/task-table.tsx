"use client";
import { displayDate } from "@/shared/lib/display-format";
import { Button } from "@/shared/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/shared/ui/table";
import { TooltipProvider } from "@/shared/ui/tooltip";
import { CheckSquare, ChevronDown, ChevronRight, Search } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import type { TaskSummary } from "../interfaces/task-types";
import { taskHierarchy } from "../utils/task-hierarchy";
import { boardStageLabel } from "./boards/board-drag-controls";
import { AssigneeAvatars, PersonAvatar } from "./task-people-avatars";
export function TaskTable({
  tasks,
  projectId,
  loading,
  search,
}: {
  tasks: TaskSummary[];
  projectId: string;
  loading: boolean;
  search: string;
}) {
  const [collapsed, setCollapsed] = useState<Set<string>>(new Set());
  const rows = taskHierarchy(tasks, collapsed);
  return (
    <div className="table-wrap overflow-auto bg-white [border:1px_solid_var(--border)] [border-radius:10px]">
      <TooltipProvider delay={200}>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Task name</TableHead>
              <TableHead>Stage</TableHead>
              <TableHead>Progress</TableHead>
              <TableHead>Reportee</TableHead>
              <TableHead>Assignees</TableHead>
              <TableHead>Planned start</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map(({ task, depth, hasChildren }) => (
              <TableRow key={task.id}>
                <TableCell>
                  <div className="hierarchy-cell flex items-center [gap:10px] [&_.icon-button]:[padding:0]">
                    {Array.from({ length: Math.min(depth, 20) }, (_, index) => (
                      <span
                        key={index}
                        aria-hidden="true"
                        className="w-2 shrink-0"
                      />
                    ))}
                    {hasChildren ? (
                      <Button
                        type="button"
                        variant="unstyled"
                        className="icon-button [padding:7px] border-0 [background:transparent]"
                        aria-label={`${collapsed.has(task.id) ? "Expand" : "Collapse"} ${task.title}`}
                        aria-expanded={!collapsed.has(task.id)}
                        onClick={() =>
                          setCollapsed((old) => {
                            const next = new Set(old);
                            if (next.has(task.id)) next.delete(task.id);
                            else next.add(task.id);
                            return next;
                          })
                        }
                      >
                        {collapsed.has(task.id) ? (
                          <ChevronRight size={14} />
                        ) : (
                          <ChevronDown size={14} />
                        )}
                      </Button>
                    ) : (
                      <CheckSquare size={15} />
                    )}
                    <Link
                      className="task-title font-semibold flex items-center [gap:10px] [&:hover]:[color:var(--blue)]"
                      href={`/projects/${projectId}/tasks/${task.id}`}
                    >
                      {task.title}
                    </Link>
                  </div>
                </TableCell>
                <TableCell>
                  <span
                    className={`badge [font-size:10px] inline-flex items-center [padding:4px_8px] [border-radius:5px] [background:#edf2f8] [color:#52637e] [white-space:nowrap] [&.DONE]:[background:#edf6ef] [&.DONE]:[color:#3d8d58] [&.IN_REVIEW]:[background:#fff5e1] [&.IN_REVIEW]:[color:#9b762d] [&.IN_PROGRESS]:[background:#edf2fe] [&.IN_PROGRESS]:[color:#466eaf] ${task.stage}`}
                  >
                    {task.stage ? boardStageLabel(task.stage) : "Not set"}
                  </span>
                </TableCell>
                <TableCell>
                  {task.percent === undefined ? (
                    "—"
                  ) : (
                    <>
                      <progress max="100" value={task.percent} />
                      {task.percent}%
                    </>
                  )}
                </TableCell>
                <TableCell>
                  {task.reportee?.displayName ? (
                    <span className="inline-flex items-center gap-2">
                      <PersonAvatar name={task.reportee.displayName} reviewer />
                      {task.reportee.displayName}
                    </span>
                  ) : (
                    "—"
                  )}
                </TableCell>
                <TableCell>
                  <div className="min-w-24 max-w-36">
                    <span className="text-xs">
                      {task.assignees
                        ?.filter(
                          (person) =>
                            task.assigneeUserIds?.includes(person.id) ?? true,
                        )
                        .map((person) => person.displayName)
                        .join(", ") || "Unassigned"}
                    </span>
                    <AssigneeAvatars
                      assignees={(task.assignees ?? [])
                        .filter(
                          (person) =>
                            task.assigneeUserIds?.includes(person.id) ?? true,
                        )
                        .map(({ displayName }) => displayName)}
                      assigneeCount={task.assigneeMembershipIds?.length}
                    />
                  </div>
                </TableCell>
                <TableCell className="muted [color:var(--muted)]">
                  {displayDate(task.startDate)}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TooltipProvider>
      {!rows.length && !loading && (
        <div className="empty-state [border:1px_dashed_#dce2eb] [border-radius:10px] [background:#ffffff80] text-center [padding:65px_24px] [color:var(--muted)] [grid-column:1/-1] [&_svg]:[margin:auto] [&_svg]:[color:#8fa2bd] [&_h2]:[color:var(--ink)]">
          <Search size={25} />
          <h2>
            {search ? "No matching tasks" : "A clear space for your next task"}
          </h2>
          <p>
            {search
              ? "Try another search term."
              : "Add a task to give your team a shared starting point."}
          </p>
        </div>
      )}
    </div>
  );
}
