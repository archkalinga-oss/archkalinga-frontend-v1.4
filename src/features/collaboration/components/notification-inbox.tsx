"use client";
import { decodeDisplayText } from "@/shared/lib/normalize-text";

import { userMessage } from "@/shared/lib/user-message";
import { Button } from "@/shared/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/shared/ui/tabs";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { Bell, CheckCheck, RefreshCw } from "lucide-react";
import { useState } from "react";
import { loadNotifications } from "../thunks/collaboration-thunks";
import { NotificationRow } from "./notification-row";
export function NotificationInbox() {
  const dispatch = useAppDispatch();
  const state = useAppSelector((s) => s.collaboration);
  const [filter, setFilter] = useState("all");
  const active = state.notifications.items.filter((n) => !n.dismissedAt);
  const items = active.filter((n) => filter === "all" || !n.readAt);
  const unread = state.summary?.unreadCount;
  const next = state.notifications.nextCursor;
  const checkOlderUnread = !!next && unread !== 0;
  return (
    <section className="notification-page" aria-label="Notification inbox">
      <header className="inbox-page-heading">
        <div>
          <p className="account-eyebrow">YOUR INBOX</p>
          <h1>Notifications</h1>
          <p>Stay close to the work that needs you.</p>
        </div>
        <Button
          variant="secondary"
          disabled={state.notificationLoading}
          onClick={() => void dispatch(loadNotifications(undefined))}
        >
          <RefreshCw size={15} />
          Refresh
        </Button>
      </header>
      <div className="inbox-overview">
        <span className="inbox-overview-icon">
          <Bell size={22} />
        </span>
        <div>
          <h2>
            {decodeDisplayText(
              unread === undefined
                ? "Your project updates"
                : unread
                  ? `${unread} unread ${unread === 1 ? "notification" : "notifications"}`
                  : "You’re all caught up",
            )}
          </h2>
          <p>Reviews, invitations and conversations, together in one place.</p>
        </div>
      </div>
      <Tabs value={filter} onValueChange={(v) => setFilter(String(v))}>
        <TabsList aria-label="Filter notifications" className="account-tabs">
          <TabsTrigger value="all">All updates</TabsTrigger>
          <TabsTrigger value="unread">
            Unread
            {unread !== undefined && (
              <span className="inbox-tab-count">{unread}</span>
            )}
          </TabsTrigger>
        </TabsList>
        {state.notificationError && (
          <div role="alert" className="inbox-feedback is-error">
            {userMessage(
              state.notificationError,
              "Your updates couldn’t load. Please try again.",
            )}
            <Button
              variant="ghost"
              onClick={() => void dispatch(loadNotifications(undefined))}
            >
              Try again
            </Button>
          </div>
        )}
        {["all", "unread"].map((value) => (
          <TabsContent key={value} value={value}>
            <div className="inbox-list" aria-busy={state.notificationLoading}>
              {!state.notificationLoaded && state.notificationLoading && (
                <p role="status" className="inbox-feedback">
                  Loading your updates…
                </p>
              )}
              {filter === value &&
                items.map((item) => (
                  <NotificationRow key={item.id} item={item} />
                ))}
              {state.notificationLoaded &&
                !state.notificationLoading &&
                !state.notificationError &&
                !items.length && (
                  <div className="inbox-empty">
                    <span>
                      <CheckCheck size={29} />
                    </span>
                    <h2>
                      {filter === "unread"
                        ? checkOlderUnread
                          ? "No unread updates in this batch"
                          : "You’re all caught up"
                        : "A fresh start"}
                    </h2>
                    <p>
                      {checkOlderUnread
                        ? "Load more to check earlier updates."
                        : filter === "unread"
                          ? "You’ve read every update. New notifications will appear here."
                          : "When there’s a review, invitation or project update, you’ll find it here."}
                    </p>
                    {filter === "unread" && active.length > 0 && (
                      <Button
                        variant="secondary"
                        onClick={() => setFilter("all")}
                      >
                        View all updates
                      </Button>
                    )}
                  </div>
                )}
            </div>
          </TabsContent>
        ))}
      </Tabs>
      {next && (filter === "all" || unread !== 0) && (
        <div className="inbox-load-more">
          <p>
            Showing {active.length} loaded{" "}
            {active.length === 1 ? "update" : "updates"}
            {filter === "unread" ? " · Unread filters the loaded updates" : ""}
          </p>
          <Button
            variant="secondary"
            disabled={state.notificationLoading}
            onClick={() => void dispatch(loadNotifications(next))}
          >
            {state.notificationLoading ? "Loading…" : "Load more updates"}
          </Button>
        </div>
      )}
      <p className="inbox-footnote">
        Opening an update marks it as read. Dismissing it removes it from your
        inbox.
      </p>
    </section>
  );
}
