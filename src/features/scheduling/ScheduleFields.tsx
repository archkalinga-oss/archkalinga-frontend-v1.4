/** Read-only presentation of backend-owned flexible JSON; this assigns no domain meaning. */
export function ScheduleFields({ value }: { value: unknown }) {
  if (value === null || value === undefined)
    return <span className="muted text-[var(--muted)]">Not set</span>;
  if (typeof value === "boolean") return <span>{value ? "Yes" : "No"}</span>;
  if (typeof value === "string" || typeof value === "number")
    return <span className="wrap-anywhere">{String(value)}</span>;
  if (Array.isArray(value))
    return value.length ? (
      <ol className="stack grid gap-4 min-w-0 *:min-w-0">
        {value.map((entry, index) => (
          <li key={index}>
            <ScheduleFields value={entry} />
          </li>
        ))}
      </ol>
    ) : (
      <span className="muted text-[var(--muted)]">None</span>
    );
  if (typeof value === "object")
    return (
      <dl className="stack grid gap-4 min-w-0 *:min-w-0">
        {Object.entries(value).map(([key, entry]) => (
          <div key={key}>
            <dt className="muted text-[var(--muted)]">
              {key
                .replace(/([a-z])([A-Z])/g, "$1 $2")
                .replaceAll("_", " ")
                .replace(/^./, (letter) => letter.toUpperCase())}
            </dt>
            <dd className="m-0 pl-3">
              <ScheduleFields value={entry} />
            </dd>
          </div>
        ))}
      </dl>
    );
  return <span className="muted text-[var(--muted)]">Unsupported value</span>;
}
