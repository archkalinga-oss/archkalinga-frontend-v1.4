"use client";
import { decodeDisplayText } from "@/shared/lib/normalize-text";
import { Input } from "@/shared/ui/input";
import { Popover } from "@base-ui/react/popover";
import { CalendarDays, X } from "lucide-react";
import { useRef, useState, type ComponentProps } from "react";
import { DayPicker } from "react-day-picker";

type Props = Omit<
  ComponentProps<"input">,
  "type" | "value" | "defaultValue" | "onChange" | "min" | "max"
> & {
  value: string;
  onValueChange: (value: string) => void;
  min?: string;
  max?: string;
};

// Calendar dates are local civil dates, never UTC instants.
function parseDate(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return undefined;
  const [year, month, day] = value.split("-").map(Number);
  const date = new Date(0);
  date.setHours(12, 0, 0, 0);
  date.setFullYear(year, month - 1, day);
  return date.getFullYear() === year &&
    date.getMonth() === month - 1 &&
    date.getDate() === day
    ? date
    : undefined;
}
function formatDate(date: Date) {
  return `${String(date.getFullYear()).padStart(4, "0")}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

export function DatePicker({
  value,
  onValueChange,
  min,
  max,
  disabled,
  required,
  ref,
  ...props
}: Props) {
  const [open, setOpen] = useState(false);
  const input = useRef<HTMLInputElement | null>(null);
  const selected = parseDate(value);
  const earliest = min ? parseDate(min) : undefined;
  const latest = max ? parseDate(max) : undefined;
  const invalid =
    value && (!selected || (min && value < min) || (max && value > max));
  const validation = invalid
    ? `Enter a valid date${min ? ` on or after ${min}` : ""}${max ? ` on or before ${max}` : ""} (YYYY-MM-DD).`
    : "";
  return (
    <span className="date-field relative flex w-full min-w-0 [&_input]:w-full [&_input]:pr-11 [&_input]:tabular-nums">
      <Input
        {...props}
        ref={(element) => {
          input.current = element;
          element?.setCustomValidity(validation);
          if (typeof ref === "function") ref(element);
          else if (ref) ref.current = element;
        }}
        type="text"
        placeholder="YYYY-MM-DD"
        pattern="[0-9]{4}-[0-9]{2}-[0-9]{2}"
        maxLength={10}
        value={value}
        disabled={disabled}
        required={required}
        onChange={(event) => onValueChange(event.target.value)}
      />
      <Popover.Root open={open} onOpenChange={setOpen}>
        <Popover.Trigger
          className="date-field-toggle absolute right-0.75 top-0.75 bottom-0.75 w-8.5 grid place-items-center border-0 border-none border-[currentColor] rounded-md bg-transparent bg-none text-(--muted) cursor-pointer [&:hover]:bg-[#f0f3f7] [&:hover]:bg-none [&:hover]:text-[#182231] disabled:cursor-not-allowed disabled:opacity-[0.5] focus-visible:[outline:2px_solid_#4381cd] focus-visible:outline-offset-2"
          disabled={disabled}
          aria-label={decodeDisplayText(
            `Choose ${props["aria-label"] ?? "date"}`,
          )}
        >
          <CalendarDays size={17} />
        </Popover.Trigger>
        <Popover.Portal>
          <Popover.Positioner
            sideOffset={6}
            align="start"
            className="date-positioner z-100"
          >
            <Popover.Popup
              className="date-popup max-w-[calc(100vw-24px)] rounded-xl border border-(--border) bg-white p-3.5 text-[#182231] shadow-[0_12px_35px_#18223120] [&_button:focus-visible]:outline-2 [&_button:focus-visible]:outline-[#4381cd] [&_button:focus-visible]:outline-offset-2"
              aria-label="Choose date"
            >
              <DayPicker
                classNames={{
                  root: "relative text-sm",
                  months: "relative flex flex-wrap gap-8",
                  month: "relative",
                  month_caption: "flex h-11 items-center text-sm font-semibold",
                  caption_label:
                    "relative z-1 inline-flex items-center whitespace-nowrap",
                  nav: "absolute top-0 right-0 flex h-11 items-center",
                  button_previous:
                    "inline-flex size-9 items-center justify-center rounded-md border-0 bg-transparent p-0 hover:bg-[#eef3fb] disabled:opacity-50 aria-disabled:opacity-50",
                  button_next:
                    "inline-flex size-9 items-center justify-center rounded-md border-0 bg-transparent p-0 hover:bg-[#eef3fb] disabled:opacity-50 aria-disabled:opacity-50",
                  chevron: "size-6 fill-[#182231] rtl:rotate-180",
                  month_grid: "w-auto border-collapse",
                  weekday:
                    "border-0 bg-transparent px-0 py-2 text-center text-xs font-medium tracking-normal text-(--muted) normal-case",
                  day: "size-9 border-0 bg-transparent p-0 text-center tracking-normal normal-case",
                  day_button:
                    "m-0 flex size-8.5 items-center justify-center rounded-[7px] border-2 border-transparent bg-transparent p-0 text-sm text-inherit not-disabled:hover:bg-[#eef3fb] not-disabled:hover:text-[#182231]",
                  selected:
                    "[&_button]:border-[#182231] [&_button]:bg-[#182231] [&_button]:text-white",
                  today: "[&:not([data-selected])_button]:bg-[#f0f3f7]",
                  outside: "opacity-75",
                  disabled: "opacity-50",
                  hidden: "invisible",
                }}
                mode="single"
                selected={selected}
                defaultMonth={selected ?? earliest ?? latest}
                showOutsideDays
                autoFocus
                disabled={[
                  ...(earliest ? [{ before: earliest }] : []),
                  ...(latest ? [{ after: latest }] : []),
                ]}
                onSelect={(day) => {
                  if (day) onValueChange(formatDate(day));
                  setOpen(false);
                  input.current?.focus();
                }}
              />
              {!required && value && (
                <button
                  type="button"
                  className="date-clear flex items-center justify-center gap-1.5 mt-2 p-2 w-full border-r-0 border-r-[currentColor] border-b-0 border-b-[currentColor] border-l-0 border-l-[currentColor] border-t border-t-(--border) bg-white bg-none text-(--muted) cursor-pointer"
                  onClick={() => {
                    onValueChange("");
                    setOpen(false);
                    input.current?.focus();
                  }}
                >
                  <X size={14} /> Clear date
                </button>
              )}
            </Popover.Popup>
          </Popover.Positioner>
        </Popover.Portal>
      </Popover.Root>
    </span>
  );
}
