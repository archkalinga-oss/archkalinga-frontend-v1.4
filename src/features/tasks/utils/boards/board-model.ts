import { isBranchedSource } from "../branched-source";
import { boardStages } from "@/features/tasks/constants/board-stages";
import type { BoardFilters } from "@/features/tasks/interfaces/board-filters";
import type { ChecklistItem } from "@/features/tasks/interfaces/task-types";

import type { BoardColumnModel, BoardProject } from "../../interfaces/board";
import type { TaskSummary } from "../../interfaces/task-types";
export function buildBoardColumns(
  project: BoardProject | undefined,
  filters: BoardFilters,
) {
  const statuses = project?.statuses ?? [];
  const custom = statuses
    .filter(
      (status) =>
        status.active &&
        !status.canonical &&
        (status.stage === "TODO" || status.stage === "IN_PROGRESS"),
    )
    .sort((a, b) => a.rank - b.rank);
  const columns: BoardColumnModel[] = boardStages
    .flatMap(({ id: stage, label }) => [
      {
        id: stage as string,
        stage,
        label: (() => {
          const name = statuses.find(
            (status) =>
              status.active && status.canonical && status.stage === stage,
          )?.name;
          return !name || name === stage ? label : name;
        })(),
        status: statuses.find(
          (status) =>
            status.active && status.canonical && status.stage === stage,
        ),
      },
      ...custom
        .filter((status) => status.stage === stage)
        .map((status) => ({
          id: status.id,
          stage,
          label: status.name,
          status,
        })),
    ])
    .sort(
      (a, b) =>
        (a.status?.rank ?? 0) - (b.status?.rank ?? 0) ||
        a.id.localeCompare(b.id),
    );
  const visibleColumns = columns.filter(
    ({ stage }) => !filters.stage || stage === filters.stage,
  );
  const columnFor = (item: ChecklistItem) =>
    custom.find(
      (status) =>
        status.id === item.statusId && status.stage === item.effectiveStage,
    )?.id ??
    item.effectiveStage ??
    "";

  return { columns, visibleColumns, columnFor };
}
export function filterBoardCards(
  rows: ChecklistItem[],
  entities: Record<string, TaskSummary>,
  filters: BoardFilters,
  membershipId: string | undefined,
  columnFor: (item: ChecklistItem) => string,
) {
  const term = filters.filter.trim().toLowerCase();
  const filtered = Boolean(
    term || filters.stage || filters.task || filters.mine || filters.review,
  );
  const cardsByColumn = new Map<string, ChecklistItem[]>();
  const taskOptions = new Map<string, string>();
  let matchCount = 0;
  for (const row of rows) {
    if (isBranchedSource(row)) continue;
    const task = entities[row.taskId];
    const taskTitle = task?.title ?? "Task";
    taskOptions.set(row.taskId, taskTitle);
    if (filters.stage && row.effectiveStage !== filters.stage) continue;
    if (filters.task && row.taskId !== filters.task) continue;
    if (
      filters.review &&
      !(
        row.effectiveStage === "IN_REVIEW" &&
        row.capabilities.some((cap) => cap.action === "ACCEPT" && cap.allowed)
      )
    )
      continue;
    if (
      filters.mine &&
      (!membershipId || !task?.assigneeMembershipIds?.includes(membershipId))
    )
      continue;
    if (term && !`${row.title} ${taskTitle}`.toLowerCase().includes(term))
      continue;
    const column = columnFor(row);
    if (!column) continue;
    const cards = cardsByColumn.get(column) ?? [];
    cards.push(row);
    cardsByColumn.set(column, cards);
    matchCount++;
  }
  for (const cards of cardsByColumn.values())
    cards.sort((a, b) => a.rank - b.rank || a.id.localeCompare(b.id));
  if (filters.task && !taskOptions.has(filters.task))
    taskOptions.set(
      filters.task,
      entities[filters.task]?.title ?? "Selected task",
    );
  const taskChoices = [...taskOptions]
    .map(([value, label]) => ({ value, label }))
    .sort((a, b) => a.label.localeCompare(b.label));
  return { filtered, cardsByColumn, matchCount, taskChoices };
}
export function canManageBoard(project: BoardProject | undefined) {
  const canManage = Boolean(
    project?.membership.active &&
    (Array.isArray(project?.permissions)
      ? project.permissions.includes("*") ||
        project.permissions.includes("configuration.manage")
      : project?.permissions &&
        typeof project.permissions === "object" &&
        project.permissions["configuration.manage"]),
  );
  return canManage;
}
