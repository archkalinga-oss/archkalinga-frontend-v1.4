import assert from "node:assert/strict";
import test from "node:test";
import { renderToStaticMarkup } from "react-dom/server";
import { FilePreviewContent } from "../components/file-preview-content";

test("text previews preserve whitespace and escape uploaded markup", () => {
  const markup = renderToStaticMarkup(
    <FilePreviewContent
      preview={{
        kind: "text",
        text: "<script>bad()</script>\nnext line",
        url: null,
      }}
      unsupportedContent={<p>Unsupported</p>}
    />,
  );
  assert.match(markup, /&lt;script&gt;bad\(\)&lt;\/script&gt;\nnext line/);
  assert.doesNotMatch(markup, /<script>/);
  assert.match(markup, /whitespace-pre-wrap/);
});

test("PDF previews preserve their accessible name and sandbox", () => {
  const markup = renderToStaticMarkup(
    <FilePreviewContent
      preview={{ kind: "pdf", url: "blob:preview", text: null }}
      fileName="Reviewed drawing"
      unsupportedContent={<p>Unsupported</p>}
    />,
  );
  assert.match(markup, /title="Reviewed drawing"/);
  assert.match(markup, /sandbox=""/);
  assert.match(markup, /src="blob:preview"/);
});

test("unsupported previews retain the calling screen's message and styling", () => {
  const markup = renderToStaticMarkup(
    <FilePreviewContent
      preview={{ kind: "unsupported", text: null, url: null }}
      unsupportedContent={
        <p className="text-sm text-slate-600">Use Download file to open it.</p>
      }
    />,
  );
  assert.equal(
    markup,
    '<p class="text-sm text-slate-600">Use Download file to open it.</p>',
  );
});
