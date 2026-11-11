"use client";
import { isPeopleQueryValid } from "@/shared/lib/people-search";

import Link from "next/link";
import { userMessage } from "@/shared/lib/user-message";
import { CheckSquare, FolderOpen, Search, UserRound } from "lucide-react";
import { useEffect, useState, type RefObject } from "react";
import { useAppDispatch } from "@/store/hooks";
import { Button } from "@/shared/ui/button";
import { Input } from "@/shared/ui/input";
import {
  searchPageSize,
  searchWorkspace,
  type SearchMode,
  type SearchResult,
} from "./searchWorkspace";

const modes = ["Projects", "Tasks", "People"] as const;
const icons = { Projects: FolderOpen, Tasks: CheckSquare, People: UserRound };

export function WorkspaceSearch({
  workspaceId,
  initialProject,
  inputRef,
  onNavigate,
}: {
  workspaceId: string;
  initialProject?: { id: string; name: string };
  inputRef: RefObject<HTMLInputElement | null>;
  onNavigate?: () => void;
}) {
  const dispatch = useAppDispatch();
  const [mode, setMode] = useState<SearchMode>(
    initialProject ? "Tasks" : "Projects",
  );
  const [project, setProject] = useState(initialProject);
  const [draft, setDraft] = useState("");
  const [offset, setOffset] = useState(0);
  const [attempt, setAttempt] = useState(0);
  const [response, setResponse] = useState<{
    key: string;
    rows: SearchResult[] | null;
    error?: string;
  }>();
  const query = draft.trim();
  const projectId = project?.id ?? "";
  const ready = Boolean(
    workspaceId &&
    query &&
    (mode !== "Tasks" || projectId) &&
    (mode !== "People" || isPeopleQueryValid(query)),
  );
  const requestKey = JSON.stringify([
    workspaceId,
    mode,
    projectId,
    query,
    offset,
    attempt,
  ]);
  const active = response?.key === requestKey ? response : undefined;
  const ResultIcon = icons[mode];

  useEffect(() => {
    if (!ready) return;
    let abort: (() => void) | undefined;
    let cancelled = false;
    const timer = window.setTimeout(() => {
      const request = dispatch(
        searchWorkspace({ workspaceId, mode, projectId, query, offset }),
      );
      abort = request.abort;
      void request.unwrap().then(
        (rows) => {
          if (!cancelled) setResponse({ key: requestKey, rows });
        },
        (failure) => {
          if (!cancelled)
            setResponse({
              key: requestKey,
              rows: null,
              error: failure?.message ?? "",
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
    ready,
    requestKey,
    workspaceId,
  ]);

  function changeMode(next: SearchMode) {
    setMode(next);
    setOffset(0);
    setResponse(undefined);
    if (next === "People") setDraft(draft.slice(0, 80));
  }

  function changeDraft(value: string) {
    setDraft(value);
    setOffset(0);
    if (value.trim() !== query || offset) setResponse(undefined);
  }

  return (
    <div className="grid gap-4">
      <div className="relative flex items-center gap-2">
        <Search
          className="pointer-events-none absolute left-3 size-5 text-muted-foreground"
          aria-hidden="true"
        />
        <Input
          ref={inputRef}
          type="search"
          aria-label="Search query"
          className="h-11 pl-10"
          placeholder={`Search ${mode.toLowerCase()}…`}
          maxLength={mode === "People" ? 80 : 200}
          value={draft}
          onChange={(event) => changeDraft(event.target.value)}
        />
      </div>
      <div
        className="flex flex-wrap gap-2"
        role="group"
        aria-label="Search type"
      >
        {modes.map((item) => (
          <Button
            key={item}
            variant={mode === item ? "secondary" : "ghost"}
            aria-pressed={mode === item}
            onClick={() => {
              if (mode !== item) changeMode(item);
            }}
          >
            {item}
          </Button>
        ))}
      </div>
      {mode === "Tasks" && (
        <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
          <span>
            {project?.name ?? "Choose a project to search its tasks."}
          </span>
          <Button variant="ghost" onClick={() => changeMode("Projects")}>
            {project ? "Change project" : "Find a project"}
          </Button>
        </div>
      )}
      <div
        className="min-h-24 max-h-[40vh] overflow-y-auto rounded-lg border border-border p-2 text-sm"
        aria-live="polite"
        aria-busy={ready && !active}
      >
        {!ready ? (
          <p className="p-2 text-muted-foreground">
            {mode === "People"
              ? "Enter at least two characters to find profiles that opted in."
              : mode === "Tasks" && !project
                ? "Find a project first, then choose “Search tasks”."
                : `Start typing to search ${mode.toLowerCase()}.`}
          </p>
        ) : !active ? (
          <p role="status" className="p-2">
            Searching…
          </p>
        ) : active.rows === null ? (
          <div className="grid justify-items-start gap-2 p-2">
            <p role="alert">
              {userMessage(active.error, "Could not load search results.")}
            </p>
            {mode === "People" && (
              <Link href="/settings/access" onClick={onNavigate}>
                Workspace discovery settings
              </Link>
            )}
            <Button variant="secondary" onClick={() => setAttempt(attempt + 1)}>
              Retry search
            </Button>
          </div>
        ) : !active.rows.length ? (
          <p className="p-2 text-muted-foreground">
            {offset ? "No more results." : `No matching ${mode.toLowerCase()}.`}
          </p>
        ) : (
          <ul className="grid gap-1">
            {active.rows.map((row) => (
              <li key={row.id} className="flex items-center gap-2">
                {mode === "People" ? (
                  <div className="flex min-w-0 gap-3 p-2">
                    <ResultIcon
                      className="size-4 shrink-0"
                      aria-hidden="true"
                    />
                    <div className="min-w-0 wrap-anywhere">
                      <strong>{row.title}</strong>
                      {row.description && <p>{row.description}</p>}
                      {row.bio && <p>{row.bio}</p>}
                    </div>
                  </div>
                ) : (
                  <Link
                    className="flex min-w-0 flex-1 items-center gap-3 rounded-md p-2 wrap-anywhere hover:bg-slate-100 focus-visible:outline-2"
                    href={
                      mode === "Projects"
                        ? `/projects/${row.id}`
                        : `/projects/${projectId}/tasks/${row.id}`
                    }
                    onClick={onNavigate}
                  >
                    <ResultIcon
                      className="size-4 shrink-0"
                      aria-hidden="true"
                    />
                    <span className="min-w-0">{row.title}</span>
                  </Link>
                )}
                {mode === "Projects" && (
                  <Button
                    variant="ghost"
                    aria-label={`Search tasks in ${row.title}`}
                    onClick={() => {
                      setProject({ id: row.id, name: row.title });
                      changeDraft("");
                      changeMode("Tasks");
                      inputRef.current?.focus();
                    }}
                  >
                    Search tasks
                  </Button>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>
      {ready && (offset > 0 || active?.rows?.length === searchPageSize) && (
        <nav className="flex gap-2" aria-label="Search result pages">
          <Button
            variant="secondary"
            disabled={!offset}
            onClick={() => setOffset(Math.max(0, offset - searchPageSize))}
          >
            Previous results
          </Button>
          <Button
            variant="secondary"
            disabled={active?.rows?.length !== searchPageSize}
            onClick={() => setOffset(offset + searchPageSize)}
          >
            More results
          </Button>
        </nav>
      )}
    </div>
  );
}
