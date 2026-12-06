import type { Transport } from "@/shared/api/client";
import type { QueryState } from "../interfaces/task-types";

// Only live request ownership is retained, never response or authorization data.
const owners = new WeakMap<Transport, Map<string, AbortSignal>>();
export function trackQuery(
  transport: Transport,
  key: string,
  signal: AbortSignal,
) {
  let pending = owners.get(transport);
  if (!pending) owners.set(transport, (pending = new Map()));
  pending.set(key, signal);
  return () => {
    if (pending.get(key) === signal) pending.delete(key);
  };
}
export function queryIsPending(
  transport: Transport,
  kind: string,
  key: string,
  query?: QueryState,
) {
  const signal = owners.get(transport)?.get(`${kind}:${key}`);
  return (
    !!query?.loading && query.requestKey === key && !!signal && !signal.aborted
  );
}
