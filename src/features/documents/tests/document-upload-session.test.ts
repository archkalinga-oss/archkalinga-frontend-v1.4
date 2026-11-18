import test from "node:test";
import assert from "node:assert/strict";
import { DocumentUploadSession } from "../utils/document-upload-session";
import { ApiError } from "@/shared/api/client";
import { serializeCommandError } from "@/shared/api/request-outcome";
import { restoreSession } from "@/features/identity/thunks/identity-thunks";
import { makeStore } from "@/store/store";
import { clearAuthorizedViews, clearUserData } from "@/store/events";

test("an unknown upload outcome keeps the original bytes/key and blocks overlapping sends", () => {
  const session = new DocumentUploadSession();
  const original = new File(["drawing v1"], "drawing.txt");
  const first = session.begin("doc", original)!;
  assert.equal(session.begin("doc", original), undefined);
  session.finish(
    "doc",
    first.key,
    serializeCommandError(new ApiError(503, "REQUEST_FAILED")),
  );
  const retry = session.begin(
    "doc",
    new File(["different bytes"], "replacement.txt"),
  )!;
  assert.equal(retry.key, first.key);
  assert.equal(retry.file, original);
  session.finish("doc", retry.key);
  assert.equal(session.read("doc"), undefined);
});
test("a definite rejection permits a corrected file and a new command", () => {
  const session = new DocumentUploadSession();
  const first = session.begin("doc", new File(["bad"], "bad.txt"))!;
  session.finish(
    "doc",
    first.key,
    serializeCommandError(new ApiError(422, "INVALID_FILE")),
  );
  assert.equal(session.read("doc")?.status, "failed");
  const corrected = new File(["corrected"], "drawing.txt");
  const next = session.begin("doc", corrected)!;
  assert.notEqual(first.key, next.key);
  assert.equal(next.file, corrected);
});
test("store-owned upload sessions isolate files and discard late outcomes after signout", () => {
  const first = makeStore(),
    second = makeStore();
  const attempt = first.documentUploads.begin(
    "doc",
    new File(["private"], "drawing.txt"),
  )!;
  assert.equal(second.documentUploads.read("doc"), undefined);
  first.dispatch(clearUserData());
  assert.equal(first.documentUploads.read("doc"), undefined);
  first.documentUploads.finish(
    "doc",
    attempt.key,
    new Error("late network failure"),
  );
  assert.equal(first.documentUploads.read("doc"), undefined);
});

test("signed-in upload recovery survives permission projection refresh but clears immediately with user data", () => {
  const store = makeStore();
  store.dispatch(
    restoreSession.fulfilled(
      {
        id: "person",
        email: "synthetic@example.test",
        displayName: "Person",
        bio: null,
        profession: null,
        specialty: null,
        discoveryEnabled: false,
        emailVerifiedAt: null,
        twoFactorEnabled: false,
        revision: 1,
      },
      "session",
    ),
  );
  const first = store.documentUploads.begin(
    "doc",
    new File(["drawing"], "drawing.txt"),
  )!;
  store.dispatch(clearAuthorizedViews());
  assert.equal(store.documentUploads.read("doc")?.key, first.key);
  store.dispatch(clearUserData());
  assert.equal(store.documentUploads.read("doc"), undefined);
  store.documentUploads.finish("doc", first.key, new Error("late failure"));
  assert.equal(store.documentUploads.read("doc"), undefined);
});
