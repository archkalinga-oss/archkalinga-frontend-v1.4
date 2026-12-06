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

test("ten overlapping workflow writes share two full refreshes, including successor warnings", async (t) => {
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
  let release!: () => void;
  const gate = new Promise<void>((resolve) => {
    release = resolve;
  });
  t.after(() => release());
  let complete = false;
  const detail = (id: string) => ({
    id,
    title: id,
    checklist: [],
    parentTaskId: id === "leaf" ? "child" : id === "child" ? "root" : null,
  });
  for (const id of [
    "root",
    "child",
    "leaf",
    ...Array.from({ length: 73 }, (_, i) => `unrelated-${i}`),
  ]) {
    const arg = { projectId: "project", taskId: id };
    store.dispatch(loadTask.pending(id, arg));
    store.dispatch(loadTask.fulfilled(detail(id) as never, id, arg));
  }
  t.mock.method(globalThis, "fetch", async (request: Request) => {
    const path = new URL(request.url).pathname;
    paths.push(`${request.method} ${path}`);
    const capturedComplete = complete;
    await gate;
    if (path === "/projects/project") return Response.json(project);
    if (path === "/projects/project/tasks")
      return Response.json({ items: [], total: 3, projectPercent: 50 });
    return Response.json({
      ...detail(path.split("/").at(-1)!),
      advisories: capturedComplete ? [] : ["UNFINISHED_PREDECESSOR"],
      checklist: [
        {
          id: `check-${path.split("/").at(-1)}`,
          taskId: path.split("/").at(-1),
          advisories: capturedComplete ? [] : ["UNFINISHED_PREDECESSOR"],
        },
      ],
    });
  });
  for (let index = 0; index < 10; index++) {
    store.dispatch(
      commandChecklist.pending(`command-${index}`, {
        projectId: "project",
        taskId: "leaf",
        itemId: "item",
        body: {
          action: "ACCEPT",
          expectedRevision: 1,
          idempotencyKey: `test-key-${index}`,
        },
      }),
    );
    store.dispatch(
      commandChecklist.fulfilled(
        { current: {}, receipt: {} } as never,
        `command-${index}`,
        {
          projectId: "project",
          taskId: "leaf",
          itemId: "item",
          body: {
            action: "ACCEPT",
            expectedRevision: 1,
            idempotencyKey: `test-key-${index}`,
          },
        },
      ),
    );
  }
  for (let tick = 0; tick < 200 && paths.length < 78; tick++)
    await new Promise((resolve) => setImmediate(resolve));
  assert.equal(
    paths.filter((path) => /^GET \/projects\/project\/tasks\//.test(path))
      .length,
    76,
  );
  complete = true;
  release();
  for (
    let tick = 0;
    tick < 200 &&
    (paths.length < 156 ||
      store.getState().tasks.detailLoading["unrelated-72"]);
    tick++
  )
    await new Promise((resolve) => setImmediate(resolve));
  for (const id of ["root", "child", "leaf"])
    assert.ok(paths.includes(`GET /projects/project/tasks/${id}`));
  assert.equal(
    paths.filter((path) => /^GET \/projects\/project\/tasks\//.test(path))
      .length,
    152,
  );
  assert.equal(paths.length, 156);
  assert.deepEqual(
    store.getState().tasks.entities["unrelated-72"].advisories,
    [],
  );
  complete = false;
  assert.deepEqual(
    store.getState().tasks.checklists["check-unrelated-72"].advisories,
    [],
  );
  const reopened = {
    projectId: "project",
    taskId: "leaf",
    itemId: "item",
    body: {
      action: "REOPEN" as const,
      expectedRevision: 2,
      idempotencyKey: "reopen",
      note: "QA reopen",
    },
  };
  store.dispatch(commandChecklist.pending("reopen", reopened));
  store.dispatch(
    commandChecklist.fulfilled(
      { current: {}, receipt: {} } as never,
      "reopen",
      reopened,
    ),
  );
  for (
    let tick = 0;
    tick < 200 &&
    (paths.length < 234 ||
      store.getState().tasks.detailLoading["unrelated-72"]);
    tick++
  )
    await new Promise((resolve) => setImmediate(resolve));
  assert.deepEqual(store.getState().tasks.entities["unrelated-72"].advisories, [
    "UNFINISHED_PREDECESSOR",
  ]);
  assert.deepEqual(
    store.getState().tasks.checklists["check-unrelated-72"].advisories,
    ["UNFINISHED_PREDECESSOR"],
  );
  assert.ok(paths.includes("GET /projects/project"));
  assert.ok(paths.includes("GET /projects/project/tasks"));
  assert.equal(
    paths.some((path) => path.includes("schedule/runs")),
    false,
  );
});
