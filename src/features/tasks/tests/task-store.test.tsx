import { changeProject, clearUserData } from "@/store/events";
import { scopeGuard } from "@/store/scopeGuard";
import { configureStore } from "@reduxjs/toolkit";
import assert from "node:assert/strict";
import test from "node:test";
import type {
  ChecklistBoardItem,
  TaskTreeItem,
} from "../interfaces/task-types";
import reducer from "../slices/task-slice";
import {
  commandChecklist,
  loadChecklistBoard,
  loadProjectTasks,
} from "../thunks/task-thunks";
const projectId = "00000000-0000-4000-8000-000000000001";
const taskId = "00000000-0000-4000-8000-000000000002";
const task: TaskTreeItem = {
  id: taskId,
  title: "Prepare drawings",
  description: "",
  parent: null,
  assignees: [],
  reportee: { id: "person", displayName: "Reportee" },
  startDate: null,
  endDate: null,
  rank: 0,
  stage: "TODO",
  percent: 0,
};
const item: ChecklistBoardItem = {
  id: "checklist",
  projectId,
  taskId,
  title: "Check dimensions",
  description: "",
  rank: 0,
  statusId: null,
  effectiveStage: "TODO",
  linkedChildTaskId: null,
  deletedAt: null,
  durationDays: null,
  earliestStartDate: null,
  manualStartDate: null,
  manualFinishDate: null,
  revision: 1,
  createdAt: "2026-10-28T10:00:00Z",
  updatedAt: "2026-10-28T10:00:00Z",
  cardKind: "CHECKLIST",
  task: {
    id: taskId,
    title: task.title,
    reporteeMembershipId: null,
    reporteeUserId: "person",
    assigneeUserIds: [],
    assigneeMembershipIds: [],
  },
  advisories: [],
  capabilities: [{ action: "SUBMIT", allowed: true, reason: null }],
};
const arg = { projectId };
function store() {
  return configureStore({
    reducer,
    middleware: (defaults) => defaults().prepend(scopeGuard),
  });
}
test("paginated task reads retain unrelated entities; replacing a result does not erase the cache", () => {
  const s = store();
  s.dispatch(loadProjectTasks.pending("first", arg));
  s.dispatch(loadProjectTasks.fulfilled({ items: [task] }, "first", arg));
  const other = { ...task, id: "other", title: "Other task" };
  s.dispatch(loadProjectTasks.pending("second", { projectId, offset: 100 }));
  s.dispatch(
    loadProjectTasks.fulfilled({ items: [other] }, "second", {
      projectId,
      offset: 100,
    }),
  );
  assert.deepEqual(s.getState().tree.ids, [taskId, "other"]);
  s.dispatch(loadProjectTasks.pending("filtered", arg));
  s.dispatch(loadProjectTasks.fulfilled({ items: [] }, "filtered", arg));
  assert.deepEqual(s.getState().tree.ids, []);
  assert.equal(s.getState().entities[taskId].title, task.title);
});
test("board refers to the same task entity as list/mindmap and command updates the authoritative checklist", () => {
  const s = store();
  s.dispatch(loadProjectTasks.pending("tree", arg));
  s.dispatch(loadProjectTasks.fulfilled({ items: [task] }, "tree", arg));
  s.dispatch(loadChecklistBoard.pending("board", arg));
  s.dispatch(
    loadChecklistBoard.fulfilled(
      {
        cardKind: "CHECKLIST",
        items: [item],
        total: 1,
        hasMore: false,
        nextOffset: null,
      },
      "board",
      arg,
    ),
  );
  assert.equal(
    s.getState().entities[s.getState().checklists[item.id].taskId].title,
    task.title,
  );
  const command = {
    projectId,
    taskId,
    itemId: item.id,
    body: {
      action: "SUBMIT" as const,
      expectedRevision: 1,
      idempotencyKey: "retry-key",
    },
  };
  s.dispatch(commandChecklist.pending("submit", command));
  s.dispatch(
    commandChecklist.fulfilled(
      {
        current: { ...item, effectiveStage: "IN_REVIEW", revision: 2 },
        receipt: { itemId: item.id, revision: 2, stage: "IN_REVIEW" },
        replayed: false,
        advisories: [],
      },
      "submit",
      command,
    ),
  );
  assert.equal(s.getState().checklists[item.id].effectiveStage, "IN_REVIEW");
  assert.equal(s.getState().version, 1);
  assert.deepEqual(s.getState().checklists[item.id].capabilities, []);
});
test("old filter response cannot replace the latest results", () => {
  const s = store();
  s.dispatch(loadProjectTasks.pending("old", arg));
  s.dispatch(loadProjectTasks.pending("new", { projectId, search: "new" }));
  s.dispatch(
    loadProjectTasks.fulfilled(
      { items: [{ ...task, title: "New title" }] },
      "new",
      { projectId, search: "new" },
    ),
  );
  s.dispatch(loadProjectTasks.fulfilled({ items: [task] }, "old", arg));
  assert.equal(s.getState().entities[taskId].title, "New title");
});
test("project switch and sign out discard late successes and failures", () => {
  for (const reset of [changeProject("another"), clearUserData()]) {
    const s = store();
    s.dispatch(loadProjectTasks.pending("old", arg));
    s.dispatch(reset);
    s.dispatch(loadProjectTasks.fulfilled({ items: [task] }, "old", arg));
    assert.deepEqual(s.getState().entities, {});
  }
});
test("a rejected request exposes error and a retry recovers without fabricating data", () => {
  const s = store();
  s.dispatch(loadProjectTasks.pending("failed", arg));
  s.dispatch(loadProjectTasks.rejected(new Error("FORBIDDEN"), "failed", arg));
  assert.equal(s.getState().tree.loading, false);
  assert.equal(s.getState().tree.error, "FORBIDDEN");
  assert.deepEqual(s.getState().entities, {});
  s.dispatch(loadProjectTasks.pending("retry", arg));
  s.dispatch(loadProjectTasks.fulfilled({ items: [task] }, "retry", arg));
  assert.equal(s.getState().tree.error, undefined);
  assert.equal(s.getState().tree.ids.length, 1);
});
test("two application stores do not share user entities", () => {
  const a = store(),
    b = store();
  a.dispatch(loadProjectTasks.pending("a", arg));
  a.dispatch(loadProjectTasks.fulfilled({ items: [task] }, "a", arg));
  assert.deepEqual(b.getState().entities, {});
});
test("project switching preserves an in-flight workspace discovery result", () => {
  const received: string[] = [];
  const s = configureStore({
    reducer: (state = received, action) =>
      action.type === "projects/loadWorkspaces/fulfilled"
        ? [...state, action.type]
        : state,
    middleware: (defaults) => defaults().prepend(scopeGuard),
  });
  s.dispatch({
    type: "projects/loadWorkspaces/pending",
    meta: { requestId: "workspace-discovery" },
  });
  s.dispatch(changeProject("new-project"));
  s.dispatch({
    type: "projects/loadWorkspaces/fulfilled",
    meta: { requestId: "workspace-discovery" },
  });
  assert.equal(s.getState().length, 1);
});
test("hierarchy expansion hides descendants without changing authoritative entities", async () => {
  const { taskHierarchy } = await import("../utils/task-hierarchy");
  const parent = { id: "parent", title: "Parent", parentTaskId: null };
  const child = { id: "child", title: "Child", parentTaskId: "parent" };
  assert.deepEqual(
    taskHierarchy([child, parent]).map((row) => [row.task.id, row.depth]),
    [
      ["parent", 0],
      ["child", 1],
    ],
  );
  assert.deepEqual(
    taskHierarchy([child, parent], new Set(["parent"])).map(
      (row) => row.task.id,
    ),
    ["parent"],
  );
  assert.equal(child.parentTaskId, "parent");
});
test("checklist action rendering shows backend denial and does not offer a branch source execution", async () => {
  const { renderToStaticMarkup } = await import("react-dom/server");
  const { Provider } = await import("react-redux");
  const { makeStore } = await import("@/store/store");
  const { ChecklistActions } = await import("../components/checklist-actions");
  const app = makeStore();
  const denied = {
    ...item,
    capabilities: [
      {
        action: "SUBMIT" as const,
        allowed: false,
        reason: "ASSIGNEE_REQUIRED",
      },
    ],
  };
  const html = renderToStaticMarkup(
    <Provider store={app}>
      <ChecklistActions item={denied} />
    </Provider>,
  );
  assert.match(html, /Assign this task before submitting work for review/);
  assert.doesNotMatch(html, /<button/);
  assert.doesNotMatch(html, /ASSIGNEE_REQUIRED/);
  const branched = renderToStaticMarkup(
    <Provider store={app}>
      <ChecklistActions item={{ ...denied, linkedChildTaskId: "child-task" }} />
    </Provider>,
  );
  assert.match(branched, /Continue in linked child task/);
  assert.doesNotMatch(branched, /Submit for review/);
});
test("a restored checklist draft retains intent but cannot submit after capability revocation", async () => {
  const { renderToStaticMarkup } = await import("react-dom/server");
  const { Provider } = await import("react-redux");
  const { makeStore } = await import("@/store/store");
  const { ChecklistActions } = await import("../components/checklist-actions");
  const app = makeStore();
  const draft = {
    action: "REJECT" as const,
    actionRevision: item.revision,
    note: "Please correct the dimensions",
    target: "",
  };
  const render = (allowed: boolean) =>
    renderToStaticMarkup(
      <Provider store={app}>
        <ChecklistActions
          item={{
            ...item,
            capabilities: [
              {
                action: "REJECT",
                allowed,
                reason: allowed ? null : "REPORTEE_REQUIRED",
              },
            ],
          }}
          draft={draft}
        />
      </Provider>,
    );
  const restored = render(true);
  assert.match(restored, /Please correct the dimensions/);
  assert.match(restored, /What needs to change/);
  const revoked = render(false);
  assert.match(revoked, /Please correct the dimensions/);
  assert.match(revoked, /This action is no longer available/);
  assert.match(revoked, /<button[^>]*disabled[^>]*>Request changes/);
});
test("schedule pagination preserves dependencies and rejects pages from a changed run", async () => {
  const { default: schedule } =
    await import("@/features/scheduling/slices/schedule-slice");
  const { loadSchedule } =
    await import("@/features/scheduling/thunks/schedule-thunks");
  const s = configureStore({ reducer: schedule });
  const first = {
    runId: "run-one",
    status: "READY" as const,
    calendar: null,
    titleSource: "CURRENT" as const,
    algorithmVersion: "1",
    items: [],
    dependencies: [
      {
        id: "edge",
        predecessorId: "a",
        successorId: "b",
        type: "FS" as const,
        lagDays: 0,
      },
    ],
    hasMore: true,
    nextOffset: 100,
  };
  s.dispatch(loadSchedule.pending("page-one", { projectId }));
  s.dispatch(loadSchedule.fulfilled(first, "page-one", { projectId }));
  s.dispatch(loadSchedule.pending("page-two", { projectId, offset: 100 }));
  s.dispatch(
    loadSchedule.fulfilled(
      { ...first, dependencies: [], hasMore: false, nextOffset: null },
      "page-two",
      { projectId, offset: 100 },
    ),
  );
  assert.equal(s.getState().projection?.dependencies.length, 1);
  s.dispatch(loadSchedule.pending("changed", { projectId, offset: 200 }));
  s.dispatch(
    loadSchedule.fulfilled({ ...first, runId: "run-two" }, "changed", {
      projectId,
      offset: 200,
    }),
  );
  assert.equal(s.getState().projection?.runId, "run-one");
  assert.match(s.getState().error ?? "", /schedule run changed/);
});

test("board drops map to authorized workflow commands without bypassing review", async () => {
  const { boardTransition } = await import("../utils/boards/board-transition");
  const capable = {
    ...item,
    capabilities: ["MOVE", "SUBMIT", "ACCEPT", "WITHDRAW", "REOPEN"].map(
      (action) => ({ action, allowed: true, reason: null }),
    ),
  } as ChecklistBoardItem;
  const destination = { id: "active", stage: "IN_PROGRESS" };
  assert.deepEqual(boardTransition(capable, "IN_PROGRESS", destination), {
    action: "MOVE",
    targetStatusId: "active",
  });
  assert.deepEqual(boardTransition(capable, "IN_REVIEW"), { action: "SUBMIT" });
  assert.deepEqual(
    boardTransition({ ...capable, effectiveStage: "IN_REVIEW" }, "DONE"),
    { action: "ACCEPT" },
  );
  assert.deepEqual(
    boardTransition(
      { ...capable, effectiveStage: "IN_REVIEW" },
      "IN_PROGRESS",
      destination,
    ),
    { action: "WITHDRAW", targetStatusId: "active" },
  );
  assert.deepEqual(
    boardTransition(
      { ...capable, effectiveStage: "DONE" },
      "IN_PROGRESS",
      destination,
    ),
    { action: "REOPEN", targetStatusId: "active" },
  );
  for (const [from, stage] of [
    ["DONE", "TODO"],
    ["DONE", "IN_PROGRESS"],
    ["IN_REVIEW", "TODO"],
  ] as const) {
    const custom = { id: "custom", stage, canonical: false };
    assert.ok(
      "reason" in
        boardTransition({ ...capable, effectiveStage: from }, stage, custom),
      `A ${from} checklist must not offer ${stage} when that custom column cannot receive it`,
    );
  }
  assert.ok("reason" in boardTransition(item, "DONE"));
  assert.ok("reason" in boardTransition(capable, "IN_PROGRESS"));
  assert.ok(
    "reason" in
      boardTransition({ ...capable, linkedChildTaskId: "child" }, "IN_REVIEW"),
  );
  assert.ok("reason" in boardTransition(capable, "UNKNOWN"));
  assert.deepEqual(
    boardTransition(
      {
        ...capable,
        capabilities: [
          {
            action: "MOVE",
            allowed: false,
            reason: "Only the owner can move this item.",
          },
        ],
      },
      "IN_PROGRESS",
      destination,
    ),
    { reason: "Only the owner can move this item." },
  );
});

test("review return distinguishes reviewer rejection, author withdrawal, and an explicit dual-role choice", async () => {
  const { boardTransition } = await import("../utils/boards/board-transition");
  const destination = { id: "active", stage: "IN_PROGRESS", canonical: true };
  const reviewing = { ...item, effectiveStage: "IN_REVIEW" };
  const caps = (
    actions: ChecklistBoardItem["capabilities"][number]["action"][],
  ) => actions.map((action) => ({ action, allowed: true, reason: null }));
  assert.deepEqual(
    boardTransition(
      { ...reviewing, capabilities: caps(["REJECT"]) },
      "IN_PROGRESS",
      destination,
    ),
    { action: "REJECT", targetStatusId: "active" },
  );
  assert.deepEqual(
    boardTransition(
      { ...reviewing, capabilities: caps(["WITHDRAW"]) },
      "IN_PROGRESS",
      destination,
    ),
    { action: "WITHDRAW", targetStatusId: "active" },
  );
  assert.deepEqual(
    boardTransition(
      { ...reviewing, capabilities: caps(["REJECT", "WITHDRAW"]) },
      "IN_PROGRESS",
      destination,
    ),
    {
      action: "REJECT",
      targetStatusId: "active",
      alternatives: ["REJECT", "WITHDRAW"],
    },
  );
  assert.ok(
    "reason" in
      boardTransition(
        { ...reviewing, capabilities: [] },
        "IN_PROGRESS",
        destination,
      ),
  );
});

test("history loading and errors stay scoped, and a late response cannot replace the next checklist's history", async () => {
  const { loadChecklistHistory } =
    await import("../thunks/task-management-thunks");
  const s = store();
  const first = { projectId, itemId: "first" },
    second = { projectId, itemId: "second" };
  s.dispatch(loadChecklistHistory.pending("first-request", first));
  s.dispatch(loadChecklistHistory.pending("second-request", second));
  s.dispatch(loadChecklistHistory.fulfilled([], "first-request", first));
  assert.equal(s.getState().historyItemId, "second");
  assert.equal(s.getState().historyLoading, true);
  s.dispatch(
    loadChecklistHistory.rejected(
      new Error("Unavailable"),
      "second-request",
      second,
    ),
  );
  assert.equal(s.getState().historyLoading, false);
  assert.equal(s.getState().historyError, "Unavailable");
  s.dispatch(loadChecklistHistory.pending("retry", second));
  s.dispatch(loadChecklistHistory.fulfilled([], "retry", second));
  assert.equal(s.getState().historyError, undefined);
  assert.equal(s.getState().historyLoading, false);
});

test("corrected resubmission labels preserve the supported SUBMIT action", async () => {
  const { renderToStaticMarkup } = await import("react-dom/server");
  const { Provider } = await import("react-redux");
  const { makeStore } = await import("@/store/store");
  const { ChecklistActions } = await import("../components/checklist-actions");
  const html = renderToStaticMarkup(
    <Provider store={makeStore()}>
      <ChecklistActions
        item={{
          ...item,
          effectiveStage: "IN_PROGRESS",
          capabilities: [{ action: "SUBMIT", allowed: true, reason: null }],
        }}
        resubmitting
        draft={{
          action: "SUBMIT",
          actionRevision: item.revision,
          note: "Added area calculation",
          target: "",
        }}
      />
    </Provider>,
  );
  assert.match(html, /Resubmit for review/);
  assert.match(html, /Correction summary \(optional\)/);
  assert.match(html, /previous submission and requested corrections remain/);
  assert.match(html, /Added area calculation/);
});

test("reopening accepted work requires a reason and explains retained acceptance", async () => {
  const { renderToStaticMarkup } = await import("react-dom/server");
  const { Provider } = await import("react-redux");
  const { makeStore } = await import("@/store/store");
  const { ChecklistActions } = await import("../components/checklist-actions");
  const render = (note: string) =>
    renderToStaticMarkup(
      <Provider store={makeStore()}>
        <ChecklistActions
          item={{
            ...item,
            effectiveStage: "DONE",
            capabilities: [{ action: "REOPEN", allowed: true, reason: null }],
          }}
          initialTransition={{ action: "REOPEN" }}
          draft={{
            action: "REOPEN",
            note,
            target: "",
            actionRevision: item.revision,
          }}
        />
      </Provider>,
    );
  const blank = render("   ");
  assert.match(blank, /Reason for reopening/);
  assert.match(blank, /textarea[^>]*required=""/);
  assert.match(blank, /type="submit"[^>]*disabled=""/);
  assert.match(
    blank,
    /earlier acceptance and submitted evidence remain in history/,
  );
  assert.doesNotMatch(
    render("Inspect revised dimensions"),
    /type="submit"[^>]*disabled=""/,
  );
});
