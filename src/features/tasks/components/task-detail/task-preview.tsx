"use client";
import { Button } from "@/shared/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogOverlay,
  DialogPortal,
  DialogTitle,
} from "@/shared/ui/dialog";
import { ArrowLeft, X } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useLayoutEffect, useRef, useState, type MouseEvent } from "react";
import { ChecklistDetailPage } from "../checklist-detail-page";
import { TaskDetailPage } from "../task-detail-page";
export type PreviewTarget = {
  taskId: string;
  itemId?: string;
  section?: string;
};
export function taskPreviewTarget(
  href: string,
  projectId: string,
): PreviewTarget | null {
  const url = new URL(href, "http://localhost");
  const prefix = `/projects/${projectId}/tasks/`;
  if (!url.pathname.startsWith(prefix)) return null;
  const parts = url.pathname.slice(prefix.length).split("/");
  const section = url.searchParams.get("section");
  const detailSection = section ? { section } : {};
  if (parts.length === 1 && parts[0])
    return { taskId: parts[0], ...detailSection };
  if (parts.length === 3 && parts[1] === "checklists" && parts[2])
    return { taskId: parts[0], itemId: parts[2], ...detailSection };
  return null;
}
export function interceptTaskLink(
  event: MouseEvent,
  projectId: string,
  onOpen: (value: PreviewTarget) => void,
) {
  if (
    event.defaultPrevented ||
    event.button !== 0 ||
    event.metaKey ||
    event.ctrlKey ||
    event.shiftKey ||
    event.altKey
  )
    return;
  const anchor = (event.target as Element).closest<HTMLAnchorElement>(
    "a[href]",
  );
  if (
    !anchor ||
    anchor.target === "_blank" ||
    anchor.origin !== window.location.origin
  )
    return;
  const target = taskPreviewTarget(anchor.href, projectId);
  if (target) {
    event.preventDefault();
    onOpen(target);
  }
}
export function TaskPreview({
  projectId,
  target,
  taskIds,
  onChange,
  onClose,
}: {
  projectId: string;
  target: PreviewTarget;
  taskIds: string[];
  onChange: (target: PreviewTarget) => void;
  onClose: () => void;
}) {
  const params = useSearchParams();
  const index = taskIds.indexOf(target.taskId);
  const scrollPanel = useRef<HTMLDivElement>(null);
  const nextScroll = useRef<number | null>(null);
  const [trail, setTrail] = useState<
    { target: PreviewTarget; scrollTop: number }[]
  >([]);
  const previous = trail.at(-1);
  useLayoutEffect(() => {
    if (nextScroll.current === null || !scrollPanel.current) return;
    scrollPanel.current.scrollTop = nextScroll.current;
    nextScroll.current = null;
  }, [target]);

  function showPreview(next: PreviewTarget, scrollTop = 0) {
    const url = new URL(window.location.href);
    if (next.section) url.searchParams.set("section", next.section);
    else url.searchParams.delete("section");
    nextScroll.current = scrollTop;
    window.history.replaceState(null, "", url);
    onChange(next);
  }

  function goBack() {
    if (previous) {
      setTrail((entries) => entries.slice(0, -1));
      showPreview(previous.target, previous.scrollTop);
    } else if (target.itemId) {
      showPreview({ taskId: target.taskId });
    }
  }

  function followLink(next: PreviewTarget) {
    if (
      previous?.target.taskId === next.taskId &&
      previous.target.itemId === next.itemId &&
      !next.section
    ) {
      goBack();
      return;
    }
    setTrail((entries) => [
      ...entries,
      {
        target: { ...target, section: params.get("section") ?? undefined },
        scrollTop: scrollPanel.current?.scrollTop ?? 0,
      },
    ]);
    showPreview(next);
  }
  const href = `/projects/${projectId}/tasks/${target.taskId}${target.itemId ? `/checklists/${target.itemId}` : ""}${params.get("section") ? `?section=${encodeURIComponent(params.get("section")!)}` : ""}`;
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <DialogPortal>
        <DialogOverlay className="fixed inset-0 z-45 bg-slate-900/25" />
        <DialogContent
          ref={scrollPanel}
          data-work-preview
          className="fixed inset-y-0 right-0 z-46 w-[min(1240px,100vw)] overflow-y-auto bg-slate-50 p-4 shadow-2xl sm:p-7"
        >
          <div className="sticky top-0 z-10 mb-3 flex flex-wrap items-center justify-end gap-2 border-b border-slate-200 bg-slate-50 py-2 sm:mb-5">
            <DialogTitle className="sr-only">Work detail preview</DialogTitle>
            {previous || target.itemId ? (
              <Button variant="ghost" className="mr-auto" onClick={goBack}>
                <ArrowLeft size={15} aria-hidden="true" />
                {previous?.target.itemId ? "Back to checklist" : "Back to task"}
              </Button>
            ) : (
              taskIds.length > 1 && (
                <div className="mr-auto flex gap-2">
                  <Button
                    variant="ghost"
                    disabled={index <= 0}
                    onClick={() => showPreview({ taskId: taskIds[index - 1] })}
                  >
                    ← Previous
                  </Button>
                  <Button
                    variant="ghost"
                    disabled={index < 0 || index >= taskIds.length - 1}
                    onClick={() => showPreview({ taskId: taskIds[index + 1] })}
                  >
                    Next →
                  </Button>
                </div>
              )
            )}
            <div className="flex items-center gap-3">
              <Link className="text-xs text-emerald-800 underline" href={href}>
                Open full page ↗
              </Link>
              <DialogClose
                aria-label="Close work preview"
                className="rounded-md border border-slate-200 bg-white p-2"
              >
                <X size={18} />
              </DialogClose>
            </div>
          </div>
          <div
            onClickCapture={(event) =>
              interceptTaskLink(event, projectId, followLink)
            }
            key={`${target.taskId}:${target.itemId ?? ""}`}
          >
            {target.itemId ? (
              <ChecklistDetailPage
                projectId={projectId}
                taskId={target.taskId}
                itemId={target.itemId}
              />
            ) : (
              <TaskDetailPage projectId={projectId} taskId={target.taskId} />
            )}
          </div>
        </DialogContent>
      </DialogPortal>
    </Dialog>
  );
}
