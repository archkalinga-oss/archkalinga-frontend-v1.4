"use client";
import { decodeDisplayText } from "@/shared/lib/normalize-text";

import type { components } from "@/shared/api/schema";
import { useRetryKey } from "@/shared/lib/use-retry-key";
import { Button } from "@/shared/ui/button";
import { Checkbox } from "@/shared/ui/checkbox";
import { Input } from "@/shared/ui/input";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { useState } from "react";
import { updateProjectCalendar } from "../thunks/schedule-thunks";
export function ProjectCalendar({ projectId }: { projectId: string }) {
  const calendar = useAppSelector((s) => s.scheduling.settings?.calendar);
  return calendar ? (
    <CalendarEditor
      key={`${calendar.calendarId}:${calendar.inputRevision}`}
      projectId={projectId}
      calendar={calendar}
    />
  ) : (
    <p role="status">Loading project calendar…</p>
  );
}
function CalendarEditor({
  projectId,
  calendar,
}: {
  projectId: string;
  calendar: components["schemas"]["SchedulePlanningController_currentCalendar"];
}) {
  const retryKey = useRetryKey();
  const dispatch = useAppDispatch();
  const saving = useAppSelector((s) => s.scheduling.saving);
  const [weekdays, setWeekdays] = useState(calendar.workingWeekdays);
  const [exceptions, setExceptions] = useState(calendar.exceptions);
  return (
    <form
      className="grid max-w-3xl gap-4 rounded-xl border border-slate-200 bg-white p-6"
      onSubmit={(e) => {
        e.preventDefault();
        const form = new FormData(e.currentTarget);
        void dispatch(
          updateProjectCalendar({
            projectId,
            body: {
              timezone: String(form.get("timezone")),
              hoursPerDay: Number(form.get("hours")),
              workingWeekdays: weekdays,
              exceptions: exceptions.map((row) => ({
                ...row,
                reason: row.reason ?? undefined,
              })),
              reason: String(form.get("reason")),
              expectedRevision: calendar.inputRevision,
              idempotencyKey: retryKey({
                projectId,
                weekdays,
                exceptions,
                fields: Object.fromEntries(form),
                revision: calendar.inputRevision,
              }),
            },
          }),
        );
      }}
    >
      <h2 className="m-0 text-base">Working calendar</h2>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="grid gap-2 text-xs">
          Timezone
          <Input required name="timezone" defaultValue={calendar.timezone} />
        </label>
        <label className="grid gap-2 text-xs">
          Hours per day
          <Input
            required
            type="number"
            name="hours"
            min="0.1"
            max="24"
            step="any"
            defaultValue={calendar.hoursPerDay}
          />
        </label>
      </div>
      <fieldset className="flex flex-wrap gap-4">
        <legend className="mb-2 text-xs text-slate-500">
          Working weekdays
        </legend>
        {[
          "Sunday",
          "Monday",
          "Tuesday",
          "Wednesday",
          "Thursday",
          "Friday",
          "Saturday",
        ].map((day, index) => (
          <label key={day} className="flex items-center gap-2 text-xs">
            <Checkbox
              checked={weekdays.includes(index)}
              onCheckedChange={(checked) =>
                setWeekdays(
                  checked
                    ? [...weekdays, index]
                    : weekdays.filter((value) => value !== index),
                )
              }
            />
            {decodeDisplayText(day)}
          </label>
        ))}
      </fieldset>
      <h3 className="text-sm">Calendar exceptions</h3>
      {exceptions.map((row, index) => (
        <div
          key={index}
          className="grid items-center gap-3 rounded-lg border border-slate-100 p-3 sm:grid-cols-[1fr_auto_1fr_auto]"
        >
          <Input
            required
            type="date"
            aria-label={decodeDisplayText(`Exception ${index + 1} date`)}
            value={row.date}
            onChange={(e) =>
              setExceptions(
                exceptions.map((old, i) =>
                  i === index ? { ...old, date: e.target.value } : old,
                ),
              )
            }
          />
          <label className="flex items-center gap-2 text-xs">
            <Checkbox
              checked={row.working}
              onCheckedChange={(checked) =>
                setExceptions(
                  exceptions.map((old, i) =>
                    i === index ? { ...old, working: checked } : old,
                  ),
                )
              }
            />
            Working day
          </label>
          <Input
            aria-label={decodeDisplayText(`Exception ${index + 1} reason`)}
            maxLength={1000}
            placeholder="Reason"
            value={row.reason ?? ""}
            onChange={(e) =>
              setExceptions(
                exceptions.map((old, i) =>
                  i === index ? { ...old, reason: e.target.value } : old,
                ),
              )
            }
          />
          <Button
            type="button"
            variant="ghost"
            onClick={() =>
              setExceptions(exceptions.filter((_, i) => i !== index))
            }
          >
            Remove
          </Button>
        </div>
      ))}
      <Button
        type="button"
        variant="secondary"
        className="justify-self-start"
        onClick={() =>
          setExceptions([
            ...exceptions,
            { date: "", working: false, reason: "" },
          ])
        }
      >
        Add exception
      </Button>
      <label className="grid gap-2 text-xs">
        Change reason
        <Input name="reason" required maxLength={2000} />
      </label>
      <Button type="submit" disabled={saving || !weekdays.length}>
        Save calendar and recalculate
      </Button>
    </form>
  );
}
