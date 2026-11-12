"use client";
import { useAppDispatch } from "@/store/hooks";
import { useEffect, useState } from "react";
import {
  searchWorkspace,
  type SearchMode,
  type SearchResult,
} from "../thunks/search-workspace";
type SearchResultState =
  | { status: "idle" }
  | { status: "loading" }
  | { status: "error"; message: string }
  | { status: "success"; rows: SearchResult[] };
export function useWorkspaceSearchResults({
  workspaceId,
  mode,
  projectId,
  query,
  offset,
  canSearch,
}: {
  workspaceId: string;
  mode: SearchMode;
  projectId: string;
  query: string;
  offset: number;
  canSearch: boolean;
}) {
  const dispatch = useAppDispatch();
  const [attempt, setAttempt] = useState(0);
  const [response, setResponse] = useState<{
    key: string;
    result: SearchResultState;
  }>();
  const requestKey = JSON.stringify([
    workspaceId,
    mode,
    projectId,
    query,
    offset,
    attempt,
  ]);
  const active = response?.key === requestKey ? response : undefined;

  useEffect(() => {
    if (!canSearch) return;
    let abort: (() => void) | undefined;
    let cancelled = false;
    const timer = window.setTimeout(() => {
      const request = dispatch(
        searchWorkspace({ workspaceId, mode, projectId, query, offset }),
      );
      abort = request.abort;
      void request.unwrap().then(
        (rows) => {
          if (!cancelled)
            setResponse({
              key: requestKey,
              result: { status: "success", rows },
            });
        },
        (failure) => {
          if (!cancelled)
            setResponse({
              key: requestKey,
              result: { status: "error", message: failure?.message ?? "" },
            });
        },
      );
    }, 250);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
      abort?.();
    };
  }, [
    dispatch,
    mode,
    offset,
    projectId,
    query,
    canSearch,
    requestKey,
    workspaceId,
  ]);

  const result: SearchResultState = !canSearch
    ? { status: "idle" }
    : (active?.result ?? { status: "loading" });
  return {
    result,
    retrySearch: () => setAttempt((value) => value + 1),
    clearResults: () => setResponse(undefined),
  };
}
