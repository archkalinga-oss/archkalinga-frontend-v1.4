import test from "node:test";
import assert from "node:assert/strict";
import { renderToStaticMarkup } from "react-dom/server";
import { FileUploadButton } from "@/shared/ui/file-upload-button";

test("a blocked upload keeps its action label; only an active send announces uploading", () => {
  const waiting = renderToStaticMarkup(
    <FileUploadButton
      label="Upload new version"
      name="Drawing"
      disabled
      onFile={() => {}}
    />,
  );
  assert.match(waiting, />Upload new version<|Upload new version<\/button>/);
  assert.doesNotMatch(waiting, /Uploading…/);
  const sending = renderToStaticMarkup(
    <FileUploadButton
      label="Upload new version"
      name="Drawing"
      busy
      onFile={() => {}}
    />,
  );
  assert.match(sending, /aria-busy="true"/);
  assert.match(sending, /Uploading…/);
});
