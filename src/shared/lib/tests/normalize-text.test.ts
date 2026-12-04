import assert from "node:assert/strict";
import test from "node:test";
import { formatLabel, normalizeText } from "../normalize-text";

test("formats API labels and encoded spaces", () => {
  assert.equal(
    normalizeText("PROPOSE_RESOLUTION,&#x20;"),
    "Propose resolution,",
  );
  assert.equal(formatLabel("IN_PROGRESS"), "In progress");
  assert.equal(formatLabel("URGENT"), "Urgent");
  assert.equal(formatLabel("manualStartDate"), "Manual Start Date");
  assert.equal(formatLabel("FS"), "FS");
});
test("decodes entities as plain text in server and browser rendering", () => {
  assert.equal(
    normalizeText("Tom &amp; Jerry&nbsp;&#32;&#x20;"),
    "Tom & Jerry",
  );
  assert.equal(normalizeText("&#x1F642; &quot;Done&quot;"), '🙂 "Done"');
  assert.equal(
    normalizeText("&lt;script&gt;alert(1)&lt;/script&gt;"),
    "<script>alert(1)</script>",
  );
  assert.equal(
    normalizeText("&#x110000; &#xD800; &unknown;"),
    "&#x110000; &#xD800; &unknown;",
  );
});
test("preserves authored prose, names, URLs, line breaks and rich text spacing", () => {
  for (const value of [
    "Review ACME API",
    "https://example.com/IN_PROGRESS",
    "a_b@example.com",
    "First line\nSecond line",
    "file_name.pdf",
  ])
    assert.equal(normalizeText(value), value);
  assert.equal(normalizeText(" hello &#x20;", { trim: false }), " hello  ");
  assert.equal(normalizeText(null), "");
});

test("decoded markup remains escaped when rendered by React", async () => {
  const { createElement } = await import("react");
  const { renderToStaticMarkup } = await import("react-dom/server");
  const input = "&lt;img src=x onerror=alert(1)&gt;";
  const html = renderToStaticMarkup(
    createElement("span", null, normalizeText(input)),
  );
  assert.ok(html.includes("&lt;img"));
  assert.ok(!html.includes("<img"));
  assert.equal(input, "&lt;img src=x onerror=alert(1)&gt;");
});

test("formats action prefixes and embedded enums without rewriting the explanation", () => {
  for (const [code, label] of [
    ["ESCALATE", "Escalate"],
    ["PROPOSE_RESOLUTION", "Propose resolution"],
    ["PASS_DOWN", "Pass down"],
    ["ACCEPT", "Accept"],
    ["REOPEN", "Reopen"],
  ])
    assert.equal(
      normalizeText(`${code}: My ACME API explanation`),
      `${label}: My ACME API explanation`,
    );
  assert.equal(
    normalizeText("Status: IN_PROGRESS. Next: AWAITING_WORK"),
    "Status: In progress. Next: Awaiting work",
  );
  assert.equal(
    normalizeText("ACCEPT: first\nREOPEN: second"),
    "Accept: first\nReopen: second",
  );
  assert.equal(normalizeText("NASA: keep THIS case"), "NASA: keep THIS case");
  assert.equal(
    normalizeText("See https://example.com/IN_PROGRESS or FILE_NAME.pdf"),
    "See https://example.com/IN_PROGRESS or FILE_NAME.pdf",
  );
});

test("decodes the complete named entity set and nested encoding", async () => {
  const { decodeDisplayText } = await import("../normalize-text");
  assert.equal(
    decodeDisplayText("Caf&eacute; &rarr; &frac12; &NotEqualTilde;"),
    "Café → ½ ≂̸",
  );
  assert.equal(decodeDisplayText("A&amp;#x20;B &amp;amp; C"), "A B & C");
  assert.equal(
    decodeDisplayText("&constructor; &toString; &unknown;"),
    "&constructor; &toString; &unknown;",
  );
  assert.equal(
    decodeDisplayText("PROPOSE_RESOLUTION.pdf"),
    "PROPOSE_RESOLUTION.pdf",
  );
  assert.equal(decodeDisplayText("TASK_DRAFT &amp; Co"), "TASK_DRAFT & Co");
});

test("shared display surfaces decode text while input and authored identifiers stay unchanged", async () => {
  const { createElement: h } = await import("react");
  const { renderToStaticMarkup: render } = await import("react-dom/server");
  const { PageHeading } = await import("../../components/page-heading");
  const { Button } = await import("../../ui/button");
  const { Input } = await import("../../ui/input");
  const { ScheduleFields } =
    await import("@/features/scheduling/components/schedule-fields");
  const heading = render(
    h(PageHeading, {
      title: "TASK_DRAFT &amp; Caf&eacute;",
      description: "Review&amp;#x20;today",
    }),
  );
  assert.ok(heading.includes("TASK_DRAFT &amp; Café"));
  assert.ok(heading.includes("Review today"));
  assert.ok(!heading.includes("&amp;amp;"));
  const button = render(h(Button, null, "TASK_DRAFT &amp; Co"));
  assert.ok(button.includes("TASK_DRAFT &amp; Co"));
  const schedule = render(
    h(ScheduleFields, {
      value: { nextAction: "PROPOSE_RESOLUTION: Plan&amp;#x20;changed" },
    }),
  );
  assert.ok(schedule.includes("Propose resolution: Plan changed"));
  const input = render(
    h(Input, {
      value: "PROPOSE_RESOLUTION: literal &amp; text",
      readOnly: true,
    }),
  );
  assert.ok(
    input.includes('value="PROPOSE_RESOLUTION: literal &amp;amp; text"'),
  );
});

test("formatted rich text spans retain spaces around standalone codes", () => {
  assert.equal(normalizeText(" ACCEPT ", { trim: false }), " Accept ");
  assert.equal(normalizeText("IN_PROGRESS ", { trim: false }), "In progress ");
});
