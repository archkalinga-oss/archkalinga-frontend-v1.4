"use client";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "./select";
import type { ComponentProps, ReactNode, Ref } from "react";

type Option = { value: string; label: ReactNode; disabled?: boolean };
type Props = Pick<
  ComponentProps<"button">,
  | "id"
  | "className"
  | "aria-label"
  | "aria-labelledby"
  | "aria-describedby"
  | "aria-invalid"
  | "onBlur"
> & {
  options: Option[];
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  name?: string;
  required?: boolean;
  disabled?: boolean;
  ref?: Ref<HTMLInputElement>;
};

/** Shared single-choice control; values stay strings for existing forms and API contracts. */
export function SelectField({
  options,
  value,
  defaultValue,
  onValueChange,
  name,
  required,
  disabled,
  ref,
  className,
  id,
  onBlur,
  ...labelProps
}: Props) {
  return (
    <Select<string>
      items={options}
      value={value}
      defaultValue={defaultValue ?? options[0]?.value ?? ""}
      onValueChange={(next) => onValueChange?.(next ?? "")}
      inputRef={ref}
      name={name}
      required={required}
      disabled={disabled}
      id={id}
    >
      <SelectTrigger className={className} onBlur={onBlur} {...labelProps}>
        <SelectValue
          placeholder={
            options.find((option) => option.value === "")?.label ??
            "Choose an option"
          }
        />
      </SelectTrigger>
      <SelectContent>
        {options.map((option) => (
          <SelectItem
            key={option.value}
            value={option.value}
            disabled={option.disabled}
          >
            {option.label}
          </SelectItem>
        ))}
        {!options.length && (
          <p className="px-2.5 py-2 text-sm text-muted-foreground">
            No options available
          </p>
        )}
      </SelectContent>
    </Select>
  );
}
