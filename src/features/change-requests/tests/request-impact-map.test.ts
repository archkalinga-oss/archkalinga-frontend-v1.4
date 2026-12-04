import assert from "node:assert/strict";
import test from "node:test";
import { resolveImpactNodes } from "../utils/request-impact-map";

test("loads the originating task title and normalizes its kind for navigation", async () => {
  const nodes = await resolveImpactNodes(
    [
      { id: "request", kind: "change_request", title: "Problem is not clear" },
      { id: "task", kind: "task", title: null },
    ],
    async (id) => {
      assert.equal(id, "task");
      return "Design review";
    },
  );
  assert.deepEqual(nodes[1], {
    id: "task",
    kind: "task",
    title: "Design review",
  });
  assert.equal(nodes[0].title, "Problem is not clear");
});

test("keeps supplied titles and does not request document IDs as tasks", async () => {
  const requested: string[] = [];
  const nodes = await resolveImpactNodes(
    [
      { id: "task", kind: "TASK", title: "Existing title" },
      { id: "doc", kind: "document", title: null },
    ],
    async (id) => {
      requested.push(id);
      return "Unexpected title";
    },
  );
  assert.deepEqual(requested, []);
  assert.equal(nodes[0].kind, "task");
  assert.equal(nodes[0].title, "Existing title");
  assert.equal(nodes[1].title, null);
});

test("an inaccessible task leaves the remaining impact map usable", async () => {
  const nodes = await resolveImpactNodes(
    [{ id: "task", kind: "task", title: null }],
    async () => {
      throw new Error("Forbidden");
    },
  );
  assert.deepEqual(nodes, [{ id: "task", kind: "task", title: null }]);
});
