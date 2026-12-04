"use client";
import { decodeDisplayText, normalizeText } from "@/shared/lib/normalize-text";
import { NotificationAssignment } from "@/features/tasks/components/assignments/assignment-requests";
import { displayDateTime } from "@/shared/lib/display-format";
import { Button } from "@/shared/ui/button";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import {
  Archive,
  Bell,
  Check,
  ClipboardCheck,
  Mail,
  MessageSquare,
} from "lucide-react";
import Link from "next/link";
import { updateNotification } from "../thunks/collaboration-thunks";
import {
  notificationCategory,
  notificationTarget,
  notificationTitle,
  type InboxNotification,
} from "../utils/notification-presentation";
export function NotificationRow({
  item,
  compact = false,
  onNavigate,
}: {
  item: InboxNotification;
  compact?: boolean;
  onNavigate?: () => void;
}) {
  const dispatch = useAppDispatch();
  const busy = useAppSelector(
    (s) => !!s.collaboration.notificationMutations?.[item.id],
  );
  const assignmentRequest = item.kind === "TASK_ASSIGNMENT_REQUESTED";
  const target = notificationTarget(item);
  const title = notificationTitle(item);
  const Icon = /INVIT/.test(item.kind)
    ? Mail
    : /COMMENT/.test(item.kind)
      ? MessageSquare
      : /SUBMIT|ACCEPT|REJECT/.test(item.kind)
        ? ClipboardCheck
        : Bell;
  const unread = !item.readAt;
  function read() {
    if (unread && !busy)
      void dispatch(updateNotification({ id: item.id, action: "READ" }));
  }
  return (
    <article
      className={`inbox-row ${unread ? "is-unread" : ""} ${compact ? "is-compact" : ""}`}
    >
      <span className="inbox-event-icon">
        <Icon size={18} aria-hidden="true" />
      </span>
      <div className="inbox-copy">
        <div className="inbox-meta">
          {!compact && unread && (
            <span className="inbox-unread-dot" aria-label="Unread" />
          )}
          <span>{notificationCategory(item.kind)}</span>
          <time
            dateTime={item.createdAt}
            title={decodeDisplayText(displayDateTime(item.createdAt))}
          >
            {displayDateTime(item.createdAt)}
          </time>
        </div>
        <h2>
          {target ? (
            <Link
              href={target.href}
              onClick={() => {
                read();
                onNavigate?.();
              }}
            >
              {decodeDisplayText(title)}
            </Link>
          ) : (
            title
          )}
        </h2>
        {item.body && <p>{normalizeText(item.body)}</p>}
        {assignmentRequest &&
          item.destination.kind !== "ASSIGNMENT_OFFER" &&
          item.projectId &&
          item.taskId && (
            <NotificationAssignment
              projectId={item.projectId}
              taskId={item.taskId}
            />
          )}
        {!compact && (
          <div className="inbox-row-footer">
            {target && (
              <Link
                className="inbox-destination"
                href={target.href}
                onClick={() => {
                  read();
                  onNavigate?.();
                }}
              >
                {normalizeText(target.label)} <span aria-hidden="true">→</span>
              </Link>
            )}
            <div className="inbox-row-actions">
              {unread && (
                <Button
                  variant="ghost"
                  disabled={busy}
                  aria-label={decodeDisplayText(`Mark ${title} as read`)}
                  title="Mark as read"
                  onClick={read}
                >
                  <Check size={16} />
                </Button>
              )}
              <Button
                variant="ghost"
                disabled={busy}
                aria-label={decodeDisplayText(`Dismiss ${title}`)}
                title="Dismiss notification"
                onClick={() =>
                  void dispatch(
                    updateNotification({ id: item.id, action: "DISMISS" }),
                  )
                }
              >
                <Archive size={16} />
              </Button>
            </div>
          </div>
        )}
      </div>
      {compact && unread && (
        <span className="inbox-unread-dot" aria-label="Unread" />
      )}
    </article>
  );
}
