"use client";
import { decodeDisplayText } from "@/shared/lib/normalize-text";

import { Button } from "@/shared/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverTitle,
  PopoverTrigger,
} from "@/shared/ui/popover";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { ArrowUpRight, Bell, RefreshCw } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { loadNotifications } from "../thunks/collaboration-thunks";
import { NotificationRow } from "./notification-row";
export function NotificationsMenu() {
  const dispatch = useAppDispatch();
  const state = useAppSelector((s) => s.collaboration);
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const request = dispatch(loadNotifications(undefined));
    return () => request.abort();
  }, [dispatch, state.version]);
  const unread = state.summary?.unreadCount ?? 0;
  const items = state.notifications.items
    .filter((n) => !n.dismissedAt)
    .slice(0, 5);
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        className="icon-button notification-bell"
        aria-label={decodeDisplayText(
          unread
            ? `Open notifications, ${unread} unread`
            : "Open notifications",
        )}
        title="Notifications"
      >
        <Bell size={18} aria-hidden="true" />
        {unread > 0 && (
          <span className="notification-count" aria-hidden="true">
            {unread > 99 ? "99+" : unread}
          </span>
        )}
      </PopoverTrigger>
      <PopoverContent
        align="end"
        sideOffset={12}
        className="notification-preview"
        aria-label="Notifications"
      >
        <header className="notification-preview-heading">
          <div>
            <PopoverTitle>Notifications</PopoverTitle>
            <p>
              {decodeDisplayText(
                state.summary
                  ? unread
                    ? `${unread} unread updates`
                    : "You’re all caught up"
                  : "Your latest updates",
              )}
            </p>
          </div>
          <Button
            variant="ghost"
            aria-label="Refresh notifications"
            disabled={state.notificationLoading}
            onClick={() => void dispatch(loadNotifications(undefined))}
          >
            <RefreshCw size={16} />
          </Button>
        </header>
        <div className="notification-preview-scroll">
          {state.notificationError && (
            <div role="alert" className="inbox-feedback">
              Notifications couldn’t update.{" "}
              <Button
                variant="ghost"
                onClick={() => void dispatch(loadNotifications(undefined))}
              >
                Try again
              </Button>
            </div>
          )}
          {!state.notificationLoaded && state.notificationLoading && (
            <p role="status" className="inbox-feedback">
              Loading notifications…
            </p>
          )}
          {items.map((item) => (
            <NotificationRow
              key={item.id}
              item={item}
              compact
              onNavigate={() => setOpen(false)}
            />
          ))}
          {state.notificationLoaded &&
            !state.notificationLoading &&
            !state.notificationError &&
            !items.length && (
              <div className="inbox-empty compact">
                <Bell size={26} />
                <h2>A little quiet here</h2>
                <p>
                  Reviews, invitations and project updates will appear here.
                </p>
              </div>
            )}
        </div>
        <Button
          nativeButton={false}
          variant="ghost"
          className="notification-preview-footer"
          render={<Link href="/notifications" />}
          onClick={() => setOpen(false)}
        >
          View all notifications <ArrowUpRight size={15} />
        </Button>
      </PopoverContent>
    </Popover>
  );
}
