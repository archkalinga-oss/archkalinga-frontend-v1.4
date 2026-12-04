"use client";
import { decodeDisplayText } from "@/shared/lib/normalize-text";

import { useEffect } from "react";
import { displayDateTime } from "@/shared/lib/display-format";
import { Button } from "@/shared/ui/button";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import {
  downloadDocumentVersion,
  loadDocumentHistory,
  tombstoneDocumentVersion,
} from "../thunks/document-thunks";
export function DocumentHistory({
  projectId,
  documentId,
  canManage,
}: {
  projectId: string;
  documentId: string;
  canManage: boolean;
}) {
  const dispatch = useAppDispatch();
  const state = useAppSelector((s) => s.documents);
  const history = state.history;
  useEffect(() => {
    const request = dispatch(
      loadDocumentHistory({ projectId, id: documentId }),
    );
    return () => request.abort();
  }, [dispatch, projectId, documentId, state.version]);
  if (history?.document.id !== documentId)
    return state.historyError ? (
      <div role="alert" className="grid justify-items-start gap-2 text-sm">
        <p>Could not load this file’s history.</p>
        <Button
          variant="secondary"
          onClick={() =>
            void dispatch(loadDocumentHistory({ projectId, id: documentId }))
          }
        >
          Retry
        </Button>
      </div>
    ) : (
      <p role="status" className="text-sm text-slate-600">
        Loading version history…
      </p>
    );
  function pages(kind: "versions" | "revisions") {
    const page =
      kind === "versions" ? history!.versionsPage : history!.revisionsPage;
    const count =
      kind === "versions"
        ? history!.versions.length
        : history!.revisions.length;
    function navigate(offset: number) {
      void dispatch(
        loadDocumentHistory({
          projectId,
          id: documentId,
          versionsOffset:
            kind === "versions" ? offset : history!.versionsPage.offset,
          revisionsOffset:
            kind === "revisions" ? offset : history!.revisionsPage.offset,
        }),
      );
    }
    return (
      <nav
        aria-label={decodeDisplayText(
          `${kind === "versions" ? "File version" : "Definition revision"} pages`,
        )}
        className="mb-4 flex flex-wrap items-center gap-2 text-xs"
      >
        <span className="mr-auto text-slate-500">
          {decodeDisplayText(
            count ? `${page.offset + 1}–${page.offset + count}` : "No records",
          )}
        </span>
        <Button
          variant="secondary"
          disabled={state.historyLoading || page.offset === 0}
          onClick={() => navigate(Math.max(0, page.offset - page.limit))}
        >
          Previous {decodeDisplayText(kind)}
        </Button>
        <Button
          variant="secondary"
          disabled={state.historyLoading || page.nextOffset === null}
          onClick={() => {
            if (page.nextOffset !== null) navigate(page.nextOffset);
          }}
        >
          More {decodeDisplayText(kind)}
        </Button>
      </nav>
    );
  }
  return (
    <section className="grid gap-4" aria-busy={!!state.historyLoading}>
      {state.historyLoading && (
        <p role="status" className="text-sm text-slate-500">
          Loading history page…
        </p>
      )}
      {state.historyError && (
        <p role="alert" className="text-sm text-rose-700">
          This page could not load. Your current records are still shown; try
          again.
        </p>
      )}
      <div className="grid gap-3 lg:grid-cols-2">
        <div>
          <h3 className="text-sm">File versions</h3>
          {pages("versions")}
          {history.versions.map((version) => (
            <article
              key={version.id}
              className="mb-3 grid gap-2 rounded-lg border border-slate-200 bg-white p-3"
            >
              <strong className="text-xs">
                v{version.version} · {decodeDisplayText(version.fileName)}
              </strong>
              <p className="m-0 text-[11px] text-slate-400">
                {version.byteSize} bytes · {displayDateTime(version.createdAt)}
              </p>
              <div className="flex gap-2">
                <Button
                  variant="secondary"
                  disabled={state.saving || !!version.tombstonedAt}
                  onClick={() =>
                    void dispatch(
                      downloadDocumentVersion({
                        projectId,
                        id: version.id,
                        fileName: version.fileName,
                      }),
                    )
                  }
                >
                  {version.tombstonedAt ? "File removed" : "Download"}
                </Button>
                {canManage && !version.tombstonedAt && (
                  <Button
                    variant="danger"
                    disabled={state.saving}
                    onClick={() =>
                      void dispatch(
                        tombstoneDocumentVersion({ projectId, id: version.id }),
                      )
                    }
                  >
                    Remove file
                  </Button>
                )}
              </div>
            </article>
          ))}
          {!history.versions.length && (
            <p className="text-xs text-slate-500">No files uploaded yet.</p>
          )}
        </div>
        <div>
          <h3 className="text-sm">Definition revisions</h3>
          {pages("revisions")}
          {history.revisions.map((revision) => (
            <article
              className="mb-3 rounded-lg border border-slate-200 bg-white p-3"
              key={revision.id}
            >
              <strong className="text-xs">
                Revision {revision.revisionNumber} ·{" "}
                {decodeDisplayText(revision.name)}
              </strong>
              <p className="text-xs text-slate-500">
                {decodeDisplayText(revision.description)}
              </p>
              <time className="text-[11px] text-slate-400">
                {displayDateTime(revision.createdAt)}
              </time>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
