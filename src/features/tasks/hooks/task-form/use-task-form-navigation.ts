"use client";
import { useEffect } from "react";
export function useTaskFormNavigation(
  dirty: boolean,
  commandState: "idle" | "pending" | "failed" | "uncertain",
  setConfirmClose: (value: boolean) => void,
) {
  useEffect(() => {
    const warn = (event: BeforeUnloadEvent) => {
      if (dirty || commandState === "pending" || commandState === "uncertain") {
        event.preventDefault();
        event.returnValue = "";
      }
    };
    const navigate = (event: MouseEvent) => {
      const anchor =
        event.target instanceof Element
          ? event.target.closest("a[href]")
          : null;
      if (
        anchor &&
        (commandState === "pending" || commandState === "uncertain")
      ) {
        event.preventDefault();
        event.stopPropagation();
        if (commandState === "uncertain") setConfirmClose(true);
        return;
      }
      if (
        anchor &&
        (dirty || commandState === "uncertain") &&
        !window.confirm("Leave this task form and discard unsaved changes?")
      ) {
        event.preventDefault();
        event.stopPropagation();
      }
    };
    const changeScope = (event: Event) => {
      if (commandState === "pending" || commandState === "uncertain") {
        event.preventDefault();
        if (commandState === "uncertain") setConfirmClose(true);
        return;
      }
      if (
        dirty &&
        !window.confirm("Leave this task form and discard unsaved changes?")
      )
        event.preventDefault();
    };
    window.addEventListener("task-form:before-navigation", changeScope);
    window.addEventListener("beforeunload", warn);
    document.addEventListener("click", navigate, true);
    return () => {
      window.removeEventListener("task-form:before-navigation", changeScope);
      window.removeEventListener("beforeunload", warn);
      document.removeEventListener("click", navigate, true);
    };
  }, [dirty, commandState, setConfirmClose]);
}
