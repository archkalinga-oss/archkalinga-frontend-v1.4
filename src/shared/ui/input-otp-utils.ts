export const otpDigits = (value: string) =>
  value.replace(/[^0-9]/g, "").slice(0, 6);

export function replaceOtpDigits(
  value: string,
  index: number,
  incoming: string,
) {
  const digits = otpDigits(incoming);
  const cells = Array.from({ length: 6 }, (_, i) => value[i]?.trim() ?? "");
  const start = digits.length === 6 ? 0 : index;
  if (!incoming) cells[index] = "";
  else if (!digits) return { value, focus: index };
  else
    [...digits].forEach((digit, offset) => {
      if (start + offset < 6) cells[start + offset] = digit;
    });
  return {
    value: cells
      .map((cell) => cell || " ")
      .join("")
      .trimEnd(),
    focus: digits ? Math.min(start + digits.length, 5) : index,
  };
}
