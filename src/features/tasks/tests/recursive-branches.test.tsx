import assert from "node:assert/strict";
import test from "node:test";
import { renderToStaticMarkup } from "react-dom/server";
import { Provider } from "react-redux";
import { makeStore } from "@/store/store";
import { ChecklistActions } from "../components/checklist-actions";
import { TaskChecklistItems } from "../components/task-form/task-checklist-items";
import { isBranchedSource } from "../utils/branched-source";
import { buildChecklistCardView } from "../utils/boards/board-views";
import type { ChecklistItem } from "../interfaces/task-types";

test("masked branch summaries stay read-only even if stale capabilities allow actions", () => {
  const item = {
    id: "source",
    title: "Source",
    taskId: "parent",
    linkedChildTaskId: null,
    progress: { stage: "IN_REVIEW", percent: 50 },
    effectiveStage: "IN_REVIEW",
    capabilities: [
      { action: "PLACE", allowed: true },
      { action: "SUBMIT", allowed: true },
    ],
  } as unknown as ChecklistItem;
  assert.equal(isBranchedSource(item), true);
  const html = renderToStaticMarkup(
    <Provider store={makeStore()}>
      <ChecklistActions item={item} />
    </Provider>,
  );
  assert.match(html, /read-only/);
  assert.doesNotMatch(html, /<button/);
  const card = buildChecklistCardView({
    item,
    cards: [item],
    task: undefined,
    columnId: "review",
    visibleColumns: [],
    destinations: [],
    busy: false,
    columnFor: () => "review",
    dragged: item,
  });
  assert.equal(card.canPlace, false);
  assert.equal(card.canDropBefore, false);
  assert.equal(card.disabled, true);
  assert.equal(
    isBranchedSource({
      capabilities: [{ reason: "BRANCHED_SOURCE_NOT_EXECUTABLE" }],
    }),
    true,
  );
});

test("wizard source definitions cannot be edited, removed or reordered", () => {
  const html = renderToStaticMarkup(
    <TaskChecklistItems
      items={[
        {
          id: "source",
          localId: "source",
          title: "Linked source",
          description: "",
          deliverables: [],
        },
      ]}
      lockedIds={["source"]}
      limit={100}
      onChange={() => {}}
      onEdit={() => {}}
    />,
  );
  assert.match(html, /read-only/);
  assert.match(html, /disabled=""[^>]*>Edit/);
  assert.match(
    html,
    /<button[^>]*disabled=""[^>]*aria-label="Remove checklist 1"/,
  );
});

test("workflow success refreshes cached ancestors and project facts without calculating a schedule", async (t) => {
  const { loadProject } =
    await import("@/features/projects/thunks/project-thunks");
  const { loadTask, commandChecklist } = await import("../thunks/task-thunks");
  const store = makeStore();
  const project = {
    id: "project",
    workspaceId: "workspace",
  } as unknown as import("@/shared/api/schema").components["schemas"]["ProjectsController_detail"];
  store.dispatch(loadProject.pending("project-read", "project"));
  store.dispatch(loadProject.fulfilled(project, "project-read", "project"));
  const paths: string[] = [];
  const detail = (id: string) => ({ id, title: id, checklist: [] });
  for (const id of ["root", "child", "leaf"]) {
    const arg = { projectId: "project", taskId: id };
    store.dispatch(loadTask.pending(id, arg));
    store.dispatch(loadTask.fulfilled(detail(id) as never, id, arg));
  }
  t.mock.method(globalThis, "fetch", async (request: Request) => {
    const path = new URL(request.url).pathname;
    paths.push(`${request.method} ${path}`);
    if (path === "/projects/project") return Response.json(project);
    if (path === "/projects/project/tasks")
      return Response.json({ items: [], total: 3, projectPercent: 50 });
    return Response.json(detail(path.split("/").at(-1)!));
  });
  store.dispatch(
    commandChecklist.pending("command", {
      projectId: "project",
      taskId: "leaf",
      itemId: "item",
      body: {
        action: "ACCEPT",
        expectedRevision: 1,
        idempotencyKey: "test-key",
      },
    }),
  );
  store.dispatch(
    commandChecklist.fulfilled(
      { current: {}, receipt: {} } as never,
      "command",
      {
        projectId: "project",
        taskId: "leaf",
        itemId: "item",
        body: {
          action: "ACCEPT",
          expectedRevision: 1,
          idempotencyKey: "test-key",
        },
      },
    ),
  );
  for (let tick = 0; tick < 10 && paths.length < 5; tick++)
    await new Promise((resolve) => setImmediate(resolve));
  for (const id of ["root", "child", "leaf"])
    assert.ok(paths.includes(`GET /projects/project/tasks/${id}`));
  assert.ok(paths.includes("GET /projects/project"));
  assert.ok(paths.includes("GET /projects/project/tasks"));
  assert.equal(
    paths.some((path) => path.includes("schedule/runs")),
    false,
  );
});
