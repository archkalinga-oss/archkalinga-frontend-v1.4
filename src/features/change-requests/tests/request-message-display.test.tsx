import assert from "node:assert/strict";
import test from "node:test";
import { renderToStaticMarkup } from "react-dom/server";
import { RichContent } from "@/shared/components/rich-content";

test("conversation messages normalize action prefixes in plain and rich text", () => {
  for (const body of [
    "PROPOSE_RESOLUTION: Keep ACME API as-is&#x20;today",
    {
      type: "doc",
      content: [
        {
          type: "paragraph",
          content: [
            {
              type: "text",
              text: "PROPOSE_RESOLUTION: Keep ACME API as-is&#x20;today",
            },
          ],
        },
      ],
    },
  ]) {
    const html = renderToStaticMarkup(<RichContent value={body} />);
    assert.ok(html.includes("Propose resolution: Keep ACME API as-is today"));
    assert.ok(!html.includes("PROPOSE_RESOLUTION"));
    assert.ok(!html.includes("&amp;#x20;"));
  }
});
