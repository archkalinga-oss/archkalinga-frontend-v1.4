"use client";
import { decodeDisplayText } from "@/shared/lib/normalize-text";
import { Button } from "@/shared/ui/button";
import { Input } from "@/shared/ui/input";
import { useState, type ComponentPropsWithRef } from "react";
import { Eye, EyeOff } from "lucide-react";

/** Keeps the original input/ref and form behavior; visibility is local to each field. */
export function PasswordInput({
  visibilityLabel = "password",
  ...props
}: Omit<ComponentPropsWithRef<"input">, "type"> & {
  visibilityLabel?: string;
}) {
  const [visible, setVisible] = useState(false);
  return (
    <span className="password-input-control relative block w-full [&_>_input]:pr-11.5">
      <Input {...props} type={visible ? "text" : "password"} />
      <Button
        variant="unstyled"
        type="button"
        className="password-input-toggle absolute top-0 right-0 bottom-0 left-auto grid place-items-center w-11 p-0 border-0 border-none border-[currentColor] rounded-[0_6px_6px_0] bg-transparent bg-none text-(--muted) [&:hover]:text-(--accent)"
        aria-label={decodeDisplayText(
          `${visible ? "Hide" : "Show"} ${visibilityLabel}`,
        )}
        aria-pressed={visible}
        disabled={props.disabled}
        onClick={() => setVisible((value) => !value)}
      >
        {visible ? (
          <EyeOff size={18} aria-hidden="true" />
        ) : (
          <Eye size={18} aria-hidden="true" />
        )}
      </Button>
    </span>
  );
}
