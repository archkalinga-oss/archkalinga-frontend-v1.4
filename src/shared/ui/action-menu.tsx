"use client";
import { decodeDisplayText, normalizeText } from "@/shared/lib/normalize-text";

import { Menu } from "@base-ui/react/menu";
import { ChevronDown, Ellipsis } from "lucide-react";
import type { ReactNode } from "react";
export function ActionMenu({
  label,
  ariaLabel,
  children,
  compact = false,
  variant = "secondary",
}: {
  label: string;
  ariaLabel?: string;
  compact?: boolean;
  variant?: "primary" | "secondary";
  children: ReactNode;
}) {
  return (
    <Menu.Root>
      <Menu.Trigger
        aria-label={decodeDisplayText(ariaLabel ?? label)}
        className={
          compact
            ? "inline-flex size-9 shrink-0 items-center justify-center rounded-md border-0 bg-transparent p-0 text-slate-500 hover:bg-slate-100 hover:text-slate-900 data-popup-open:bg-slate-100 focus-visible:outline-2 focus-visible:outline-emerald-700"
            : variant === "primary"
              ? "inline-flex min-h-9 items-center gap-2 rounded-md border border-[#38634e] bg-[#38634e] px-3 text-xs font-medium text-white shadow-sm hover:bg-[#2c503e] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700"
              : "inline-flex min-h-9 items-center gap-2 rounded-md border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 hover:bg-slate-50"
        }
        title={decodeDisplayText(compact ? label : undefined)}
      >
        {compact ? (
          <Ellipsis size={17} aria-hidden="true" />
        ) : (
          <>
            {normalizeText(label)}
            <ChevronDown size={13} aria-hidden="true" />
          </>
        )}
      </Menu.Trigger>
      <Menu.Portal>
        <Menu.Positioner
          sideOffset={6}
          align={compact ? "end" : "center"}
          className="z-50"
        >
          <Menu.Popup className="action-menu-content max-h-[min(28rem,var(--available-height,80dvh))] min-w-52 max-w-[calc(100vw-1.5rem)] overflow-y-auto rounded-xl border border-slate-200 bg-white p-1.5 shadow-lg outline-none">
            {children}
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  );
}
export function ActionMenuItem({
  children,
  onClick,
  danger = false,
  disabled = false,
  icon,
}: {
  children: ReactNode;
  onClick: () => void;
  danger?: boolean;
  disabled?: boolean;
  icon?: ReactNode;
}) {
  return (
    <Menu.Item
      disabled={disabled}
      onClick={onClick}
      className={`action-menu-item flex min-h-9 cursor-pointer items-center rounded-md px-3 py-2 text-xs outline-none data-[highlighted]:bg-slate-100 data-[disabled]:opacity-40 ${danger ? "text-rose-700" : "text-slate-700"}`}
    >
      {icon && (
        <span className="action-menu-icon" aria-hidden="true">
          {icon}
        </span>
      )}
      <span className="min-w-0 flex-1">{children}</span>
    </Menu.Item>
  );
}

export function ActionMenuSeparator() {
  return <Menu.Separator className="action-menu-separator" />;
}
