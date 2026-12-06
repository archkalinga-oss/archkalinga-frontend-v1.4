import assert from "node:assert/strict";
import test from "node:test";
import { renderToStaticMarkup } from "react-dom/server";
import { Provider } from "react-redux";
import { configureStore } from "@reduxjs/toolkit";
import { makeStore } from "@/store/store";
import { RequestDraftSession } from "../hooks/use-request-draft-session";
import { RequestActions } from "../components/request-actions";
import type { ChangeRequest } from "../utils/request-workflow";

const capabilities = {
  ESCALATE: false,
  PROPOSE_RESOLUTION: false,
  REQUIRE_WORK: false,
  PASS_DOWN: false,
  ACCEPT: false,
  RETURN: false,
  CLOSE: false,
  REOPEN: false,
  TRANSFER: false,
};
function renderActions(allowed: Partial<typeof capabilities>, saving = false) {
  const initial = makeStore().getState();
  const store = configureStore({
    reducer: () => ({ ...initial, requests: { ...initial.requests, saving } }),
  });
  const request = {
    id: "request",
    revision: 1,
    capabilities: { ...capabilities, ...allowed },
  } as ChangeRequest;
  return renderToStaticMarkup(
    <Provider store={store}>
      <RequestDraftSession>
        <RequestActions projectId="project" request={request} />
      </RequestDraftSession>
    </Provider>,
  );
}

test("decision workspace exposes only server-permitted actions and prioritizes acceptance over closure", () => {
  const html = renderActions({ ACCEPT: true, CLOSE: true });
  assert.ok(html.indexOf('value="ACCEPT"') < html.indexOf('value="CLOSE"'));
  assert.ok(!html.includes('value="ESCALATE"'));
  assert.ok(html.includes('type="radio"'));
  assert.ok(html.includes("Accept solution"));
});

test("decision workspace locks explanation and action choice while saving", () => {
  const html = renderActions({ ACCEPT: true }, true);
  assert.match(html, /<fieldset[^>]*disabled/);
  assert.match(html, /<textarea[^>]*disabled/);
  assert.ok(html.includes("Saving action"));
});

test("read-only participant sees no decision form", () => {
  const html = renderActions({});
  assert.ok(html.includes("No workflow actions"));
  assert.ok(!html.includes("<form"));
});
