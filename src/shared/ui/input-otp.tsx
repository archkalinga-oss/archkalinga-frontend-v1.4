"use client";
import { decodeDisplayText, normalizeText } from "@/shared/lib/normalize-text";

import { useId, useRef } from "react";
import { Input } from "./input";
import { replaceOtpDigits } from "./input-otp-utils";

export function InputOTP({
  value,
  onChange,
  onComplete,
  disabled,
  invalid,
  label = "Verification code",
  hint = "Paste the six-digit code from your email.",
}: {
  value: string;
  onChange: (value: string) => void;
  onComplete?: (value: string) => void;
  disabled?: boolean;
  invalid?: boolean;
  label?: string;
  hint?: string;
}) {
  const hintId = useId();
  const inputs = useRef<(HTMLInputElement | null)[]>([]);
  const completed = useRef<string | null>(null);
  function update(index: number, incoming: string) {
    const next = replaceOtpDigits(value, index, incoming);
    onChange(next.value);
    inputs.current[next.focus]?.focus();
    if (/^[0-9]{6}$/.test(next.value)) {
      if (completed.current !== next.value) {
        completed.current = next.value;
        onComplete?.(next.value);
      }
    } else completed.current = null;
  }
  return (
    <fieldset
      className="otp-field"
      disabled={disabled}
      aria-describedby={hintId}
    >
      <legend>{normalizeText(label)}</legend>
      <div className="otp-cells">
        {Array.from({ length: 6 }, (_, index) => (
          <Input
            key={index}
            ref={(element) => {
              inputs.current[index] = element;
            }}
            type="text"
            inputMode="numeric"
            pattern="[0-9]"
            maxLength={6}
            required
            autoComplete={index === 0 ? "one-time-code" : "off"}
            aria-label={decodeDisplayText(`Digit ${index + 1} of 6`)}
            aria-invalid={invalid || undefined}
            value={value[index]?.trim() ?? ""}
            onFocus={(event) => event.currentTarget.select()}
            onChange={(event) => update(index, event.target.value)}
            onPaste={(event) => {
              event.preventDefault();
              update(index, event.clipboardData.getData("text"));
            }}
            onKeyDown={(event) => {
              if (
                event.key === "Backspace" &&
                !value[index]?.trim() &&
                index > 0
              ) {
                event.preventDefault();
                onChange(replaceOtpDigits(value, index - 1, "").value);
                completed.current = null;
                inputs.current[index - 1]?.focus();
              } else if (
                ["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)
              ) {
                event.preventDefault();
                const target =
                  event.key === "Home"
                    ? 0
                    : event.key === "End"
                      ? 5
                      : index + (event.key === "ArrowLeft" ? -1 : 1);
                inputs.current[Math.max(0, Math.min(5, target))]?.focus();
              }
            }}
          />
        ))}
      </div>
      <p id={hintId}>{decodeDisplayText(hint)}</p>
    </fieldset>
  );
}
