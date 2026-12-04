"use client";
import { decodeDisplayText, normalizeText } from "@/shared/lib/normalize-text";
import { TaskDiscussion } from "@/features/collaboration/components/task-discussion";
import { loadProjectActivity } from "@/features/collaboration/thunks/collaboration-thunks";
import { displayDateTime, stageLabel } from "@/shared/lib/display-format";
import { Button } from "@/shared/ui/button";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/shared/ui/collapsible";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogPortal,
  DialogTitle,
} from "@/shared/ui/dialog";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { X } from "lucide-react";
import { useEffect } from "react";
export function ActivityPanel({
  projectId,
  taskId,
  onClose,
}: {
  projectId: string;
  taskId: string;
  onClose: () => void;
}) {
  const dispatch = useAppDispatch();
  const state = useAppSelector((s) => s.collaboration);
  useEffect(() => {
    const request = dispatch(loadProjectActivity({ projectId }));
    return () => request.abort();
  }, [dispatch, projectId, state.version]);
  const taskTitle = useAppSelector((s) => s.tasks.entities[taskId]?.title);
  const events = state.activity.filter((event) => event.taskId === taskId);
  return (
    <Dialog
      open
      modal={false}
      onOpenChange={(open, details) => {
        if (!open && !["outside-press", "focus-out"].includes(details.reason))
          onClose();
      }}
    >
      <DialogPortal>
        <DialogContent className="fixed inset-y-0 right-0 z-60 w-[min(420px,100vw)] overflow-y-auto border-l border-slate-200 bg-white p-5 shadow-2xl sm:top-15">
          <div className="mb-5 flex items-center justify-between gap-3">
            <DialogTitle className="text-base font-semibold">
              Activity & comments
            </DialogTitle>
            <DialogClose
              aria-label="Close activity panel"
              className="rounded-md border border-slate-200 p-2"
            >
              <X size={16} />
            </DialogClose>
          </div>
          <DialogDescription className="mb-5 text-xs text-slate-500">
            {decodeDisplayText(taskTitle ?? "Task discussion and updates")}
          </DialogDescription>
          <TaskDiscussion projectId={projectId} taskId={taskId} />
          <Collapsible
            defaultOpen
            className="mt-6 border-t border-slate-200 pt-4"
          >
            <CollapsibleTrigger className="cursor-pointer text-sm font-semibold">
              Task updates
            </CollapsibleTrigger>
            <CollapsibleContent keepMounted>
              <div className="mt-4 grid gap-3">
                {events.map((event) => (
                  <article
                    key={event.id}
                    className="border-l-2 border-emerald-100 pl-3"
                  >
                    <p className="text-xs font-medium">
                      {stageLabel(event.eventType.replaceAll(".", " "))}
                    </p>
                    {event.reason && (
                      <p className="mt-2 whitespace-pre-wrap text-sm text-slate-700">
                        Reason for reopening: {normalizeText(event.reason)}
                      </p>
                    )}
                    <time className="text-xs text-slate-500">
                      {displayDateTime(event.createdAt)}
                    </time>
                  </article>
                ))}
                {!events.length && (
                  <p className="text-xs text-slate-500">
                    No task updates in the loaded project history.
                  </p>
                )}
                {state.activity.length > 0 &&
                  state.activity.length % 30 === 0 && (
                    <Button
                      variant="ghost"
                      onClick={() =>
                        void dispatch(
                          loadProjectActivity({
                            projectId,
                            offset: state.activity.length,
                          }),
                        )
                      }
                    >
                      Load older updates
                    </Button>
                  )}
              </div>
            </CollapsibleContent>
          </Collapsible>
        </DialogContent>
      </DialogPortal>
    </Dialog>
  );
}
