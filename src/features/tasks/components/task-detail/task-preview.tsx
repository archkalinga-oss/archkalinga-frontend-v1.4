"use client";
import type { MouseEvent } from "react";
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
