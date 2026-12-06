import assert from "node:assert/strict";
import test from "node:test";
import { renderToStaticMarkup } from "react-dom/server";
import { ScheduleProperties } from "../components/task-detail/detail-properties";
test("task schedule distinguishes stored duration from derived dates and never treats unset as zero", () => {
  const summary = renderToStaticMarkup(
    <ScheduleProperties
      duration="4"
      taskDuration
      derived
      schedule={undefined}
    />,
  );
  assert.match(summary, /Stored task duration/);
  assert.match(summary, /4 days/);
  assert.match(summary, /not added to that span/);
  const unset = renderToStaticMarkup(
    <ScheduleProperties duration={null} schedule={undefined} />,
  );
  assert.match(unset, /Not set/);
  assert.match(unset, /1 working day/);
  assert.match(unset, /zero-day work is not supported/);
  const leaf = renderToStaticMarkup(
    <ScheduleProperties duration="2" schedule={undefined} />,
  );
  assert.doesNotMatch(
    leaf,
    /Stored task duration|not added to that span|unset duration/,
  );
});
