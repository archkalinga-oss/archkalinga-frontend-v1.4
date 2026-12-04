"use client";
import { decodeDisplayText } from "@/shared/lib/normalize-text";
import { Button as BaseButton } from "@base-ui/react/button";
import { cn } from "@/shared/lib/utils";
const variants = {
  unstyled: "",
  primary:
    "button-primary bg-[#38634e] bg-none text-white shadow-[0_2px_3px_#18202e12] [&:hover]:bg-[#2c503e] [&:hover]:bg-none",
  secondary:
    "button-secondary border-[#e3e6ec] bg-white bg-none text-[#374151] [&:hover]:bg-[#f1f4f8] [&:hover]:bg-none",
  ghost:
    "button-ghost [&:hover]:bg-[#f1f4f8] [&:hover]:bg-none bg-transparent bg-none text-[#626b78]",
  danger: "button-danger bg-[#fff1f2] bg-none border-[#fecdd3] text-[#be123c]",
} as const;
export function Button({
  className,
  children,
  variant = "primary",
  ...props
}: BaseButton.Props & {
  variant?: keyof typeof variants;
}) {
  return (
    <BaseButton
      data-slot="button"
      className={cn(
        variant !== "unstyled" &&
          "button inline-flex items-center justify-center gap-1.75 min-h-9 pt-2 pr-3.25 pb-2 pl-3.25 border border-solid border-transparent rounded-md whitespace-nowrap text-[12px] font-[550] [transition:background_0.15s] [@media(max-width:600px)]:min-h-11",
        variants[variant],
        className,
      )}
      {...props}
    >
      {typeof children === "string" ? decodeDisplayText(children) : children}
    </BaseButton>
  );
}
