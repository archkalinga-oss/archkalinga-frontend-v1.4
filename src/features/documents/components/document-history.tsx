"use client";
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
  if (history?.document.id !== documentId)
    return state.error ? (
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
  return (
    <section className="grid gap-4">
      <div className="grid gap-3 lg:grid-cols-2">
        <div>
          <h3 className="text-sm">File versions</h3>
          {history.versions.map((version) => (
            <article
              key={version.id}
              className="mb-3 grid gap-2 rounded-lg border border-slate-200 bg-white p-3"
            >
              <strong className="text-xs">
                v{version.version} · {version.fileName}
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
          {history.revisions.map((revision) => (
            <article
              className="mb-3 rounded-lg border border-slate-200 bg-white p-3"
              key={revision.id}
            >
              <strong className="text-xs">
                Revision {revision.revisionNumber} · {revision.name}
              </strong>
              <p className="text-xs text-slate-500">{revision.description}</p>
              <time className="text-[11px] text-slate-400">
                {displayDateTime(revision.createdAt)}
              </time>
            </article>
          ))}
        </div>
      </div>
      <div className="flex gap-2">
        <Button
          variant="secondary"
          disabled={history.offset === 0}
          onClick={() =>
            void dispatch(
              loadDocumentHistory({
                projectId,
                id: history.document.id,
                offset: Math.max(0, history.offset - history.limit),
              }),
            )
          }
        >
          Previous history
        </Button>
        <Button
          variant="secondary"
          disabled={
            history.versions.length < history.limit &&
            history.revisions.length < history.limit
          }
          onClick={() =>
            void dispatch(
              loadDocumentHistory({
                projectId,
                id: history.document.id,
                offset: history.offset + history.limit,
              }),
            )
          }
        >
          More history
        </Button>
      </div>
    </section>
  );
}
