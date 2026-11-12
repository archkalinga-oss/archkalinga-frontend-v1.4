"use client";
import { useCallback, useEffect, useRef, useState } from "react";

export function useMobileNavigation() {
  const [mobile, setMobile] = useState(false);
  const closeMobile = useCallback(() => setMobile(false), []);
  const sidebar = useRef<HTMLElement>(null);
  const menuButton = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!mobile) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const trigger = menuButton.current;
    const panel = sidebar.current;
    const focusTimer = window.setTimeout(() => {
      panel?.querySelector<HTMLElement>("a[href],button")?.focus();
    }, 220);
    const keyboard = (event: KeyboardEvent) => {
      if (
        event.defaultPrevented ||
        document.querySelector('[role="listbox"], [role="menu"]')
      )
        return;
      if (event.key === "Escape") setMobile(false);
      if (event.key !== "Tab") return;
      const items = panel?.querySelectorAll<HTMLElement>(
        "a[href],button:not([disabled])",
      );
      if (!items?.length) return;
      const first = items[0],
        last = items[items.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", keyboard);
    return () => {
      window.clearTimeout(focusTimer);
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", keyboard);
      trigger?.focus();
    };
  }, [mobile]);
  return { mobile, setMobile, closeMobile, sidebar, menuButton };
}
