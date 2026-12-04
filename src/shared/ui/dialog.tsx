"use client";
import { decodeDisplayText, normalizeText } from "@/shared/lib/normalize-text";
import { Dialog as DialogPrimitive } from "@base-ui/react/dialog";
import { X } from "lucide-react";
import type { ReactNode } from "react";

const Dialog = DialogPrimitive.Root;
const DialogPortal = DialogPrimitive.Portal;

function DialogOverlay(props: DialogPrimitive.Backdrop.Props) {
  return <DialogPrimitive.Backdrop data-slot="dialog-overlay" {...props} />;
}
function DialogContent(props: DialogPrimitive.Popup.Props) {
  return <DialogPrimitive.Popup data-slot="dialog-content" {...props} />;
}
function DialogTitle(props: DialogPrimitive.Title.Props) {
  return <DialogPrimitive.Title data-slot="dialog-title" {...props} />;
}
function DialogDescription(props: DialogPrimitive.Description.Props) {
  return (
    <DialogPrimitive.Description data-slot="dialog-description" {...props} />
  );
}
function DialogClose(props: DialogPrimitive.Close.Props) {
  return <DialogPrimitive.Close data-slot="dialog-close" {...props} />;
}

export {
  Dialog,
  DialogPortal,
  DialogOverlay,
  DialogContent,
  DialogTitle,
  DialogDescription,
  DialogClose,
};

export function Modal({
  open,
  onOpenChange,
  title,
  description,
  children,
  wide = false,
  initialFocus,
  finalFocus,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: string;
  children: ReactNode;
  wide?: boolean;
} & Pick<DialogPrimitive.Popup.Props, "initialFocus" | "finalFocus">) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogPortal>
        <DialogOverlay className="modal-backdrop fixed top-0 right-0 bottom-0 left-0 bg-[#11182755] bg-none z-50 [backdrop-filter:blur(2px)]" />
        <DialogContent
          initialFocus={initialFocus}
          finalFocus={finalFocus}
          className={`modal fixed left-1/2 top-1/2 transform-[translate(-50%,-50%)] bg-white bg-none w-[min(560px,calc(100vw-32px))] max-h-[90dvh] overflow-auto rounded-xl p-6 shadow-[0_24px_80px_#11182733] z-51 [@media(max-width:600px)]:p-5 ${wide ? "modal-wide w-[min(850px,calc(100vw-32px))]" : ""}`}
        >
          <div className="modal-heading flex justify-between gap-4 mb-6 [&_h2]:text-[20px] [&_p]:text-(--muted) [&_p]:mt-1.25 [&_p]:text-[12px]">
            <div>
              <DialogTitle>{decodeDisplayText(title)}</DialogTitle>
              {description && (
                <DialogDescription>
                  {normalizeText(description)}
                </DialogDescription>
              )}
            </div>
            <DialogClose
              className="icon-button p-0 shrink-0 border border-solid border-(--border) rounded-md bg-white bg-none w-8 h-8 inline-flex items-center justify-center"
              aria-label="Close dialog"
            >
              <X size={18} className="shrink-0" />
            </DialogClose>
          </div>
          {children}
        </DialogContent>
      </DialogPortal>
    </Dialog>
  );
}
