"use client";

import { Button } from "@/shared/ui/button";
import { Modal } from "@/shared/ui/dialog";
import { Search } from "lucide-react";
import { useEffect, useRef, useState, type RefObject } from "react";
import { WorkspaceSearch } from "./workspace-search";

export function SearchLauncher({
  workspaceId,
  project,
  onOpen,
  mobileTrigger,
}: {
  workspaceId: string;
  project?: { id: string; name: string };
  onOpen: () => void;
  mobileTrigger: RefObject<HTMLButtonElement | null>;
}) {
  const [open, setOpen] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => {
    function handleKey(event: KeyboardEvent) {
      if (
        !workspaceId ||
        event.key !== " " ||
        event.repeat ||
        event.isComposing ||
        event.defaultPrevented ||
        event.altKey ||
        event.ctrlKey ||
        event.metaKey ||
        event.shiftKey
      )
        return;
      if (
        event.target instanceof Element &&
        event.target.closest(
          'input, textarea, select, button, a, summary, [contenteditable]:not([contenteditable="false"]), [role="textbox"], [role="combobox"], [role="button"], [role="slider"], [role="checkbox"], [role="switch"], [role="menuitem"], [role="tab"], [role="option"]',
        )
      )
        return;
      if (
        document.querySelector(
          '[role="dialog"], [role="alertdialog"], [role="menu"], [role="listbox"]',
        )
      )
        return;
      event.preventDefault();
      onOpen();
      setOpen(true);
    }
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [onOpen, workspaceId]);
  return (
    <>
      <Button
        ref={trigger}
        variant="unstyled"
        className="min-h-10 w-full justify-start rounded-[7px] border-0 bg-transparent px-3 py-2.5 text-[13px] text-[#63715f] hover:bg-[#f0f4ed]"
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-keyshortcuts="Space"
        aria-label="Search"
        disabled={!workspaceId}
        onClick={() => {
          onOpen();
          setOpen(true);
        }}
      >
        <Search size={18} aria-hidden="true" /> Search
        <kbd
          className="ml-auto rounded border border-border px-1 text-[10px]"
          aria-hidden="true"
        >
          Spacebar
        </kbd>
      </Button>
      <Modal
        open={open}
        onOpenChange={setOpen}
        title="Search"
        description="Find projects, tasks and people in your workspace."
        initialFocus={input}
        finalFocus={() =>
          trigger.current &&
          getComputedStyle(trigger.current).visibility === "visible"
            ? trigger.current
            : mobileTrigger.current
        }
      >
        <WorkspaceSearch
          workspaceId={workspaceId}
          initialProject={project}
          inputRef={input}
          onNavigate={() => setOpen(false)}
        />
        <p className="mt-3 text-xs text-muted-foreground">
          Tab to move · Enter to open · Esc to close
        </p>
      </Modal>
    </>
  );
}
