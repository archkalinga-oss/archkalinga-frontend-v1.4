import htmlEntities from "./html-entities.json";

// HTML5 named character references, generated from Python html.entities.html5.
const entities: Record<string, string> = htmlEntities;

const standaloneCodes = new Set([
  "ESCALATE",
  "REQUIRE_WORK",
  "PROPOSE_RESOLUTION",
  "PASS_DOWN",
  "ACCEPT",
  "RETURN",
  "CLOSE",
  "REOPEN",
  "TRANSFER",
  "SUBMIT",
  "REJECT",
  "WITHDRAW",
  "OPEN",
  "CLOSED",
  "ESCALATED",
  "RESOLVED",
  "PENDING",
  "ACCEPTED",
  "REJECTED",
  "WITHDRAWN",
  "DECLINED",
  "TODO",
  "DONE",
  "LOW",
  "NORMAL",
  "HIGH",
  "URGENT",
  "SCOPE",
  "TIME",
  "COST",
  "QUALITY",
  "OTHER",
  "ACTIVE",
  "INACTIVE",
  "FAILED",
  "SUCCEEDED",
  "SUCCESS",
  "RUNNING",
  "QUEUED",
  "CANCELLED",
]);

/** Presentation only: returns plain text, never HTML. Do not use for API values or inputs. */
export function normalizeText(
  value: string | number | null | undefined,
  { label = false, trim = true }: { label?: boolean; trim?: boolean } = {},
): string {
  let text = decodeDisplayText(value);
  if (trim) text = text.trim();
  // Auto-format whole enum labels, while preserving names, URLs and ordinary prose.
  if (
    label ||
    standaloneCodes.has(text.trim()) ||
    (/^[A-Z\d_,.!?\s]+$/.test(text) && /[A-Z]_[A-Z]/.test(text))
  ) {
    const leading = trim ? "" : (text.match(/^\s*/)?.[0] ?? "");
    const trailing = trim ? "" : (text.match(/\s*$/)?.[0] ?? "");
    text = text
      .replace(/([a-z\d])([A-Z])/g, "$1 $2")
      .replace(/[_.\s]+/g, " ")
      .trim();
    if (text === text.toUpperCase()) {
      text = text
        .split(" ")
        .map((word) =>
          /^(API|HTTP|HTTPS|OTP|URL|ID|FS|SS|FF|SF)$/.test(word)
            ? word
            : word.toLowerCase(),
        )
        .join(" ");
    }
    text =
      leading +
      text.replace(/^\p{L}/u, (letter) => letter.toUpperCase()) +
      trailing;
  }
  if (!label) {
    // Backend-generated conversation entries use ACTION: explanation. Preserve
    // the explanation's case and whitespace while formatting only the prefix.
    text = text.replace(
      /^(\s*)(ESCALATE|REQUIRE_WORK|PROPOSE_RESOLUTION|PASS_DOWN|ACCEPT|RETURN|CLOSE|REOPEN|TRANSFER|SUBMIT|REJECT|WITHDRAW)(?=[ \t]*:)/gm,
      (_match, space: string, action: string) => space + formatLabel(action),
    );
    // Handle enum tokens embedded in prose; do not match paths, emails or files.
    text = text.replace(
      /(^|[\s(,;])([A-Z][A-Z\d]*(?:_[A-Z\d]+)+)(?=$|[\s),;:!?]|\.(?:\s|$))/g,
      (_match, space: string, code: string) => space + formatLabel(code),
    );
  }
  return text;
}

export function formatLabel(value: string | null | undefined): string {
  return normalizeText(value, { label: true });
}

/** Decode display text without changing authored names, filenames or identifiers. */
export function decodeDisplayText(
  value: string | number | null | undefined,
): string {
  let text = String(value ?? "");
  // Decode nested references too (for example &amp;#x20;). Each pass shortens
  // the string; unknown references are preserved and terminate the loop.
  while (true) {
    const decoded = text.replace(
      /&(#x[\da-f]+|#\d+|[a-z][\da-z]*);/gi,
      (entity, code: string) => {
        if (!code.startsWith("#"))
          return Object.hasOwn(entities, code) ? entities[code] : entity;
        const point =
          code[1].toLowerCase() === "x"
            ? Number.parseInt(code.slice(2), 16)
            : Number.parseInt(code.slice(1), 10);
        return point > 0 &&
          point <= 0x10ffff &&
          !(point >= 0xd800 && point <= 0xdfff)
          ? String.fromCodePoint(point)
          : entity;
      },
    );
    if (decoded === text) return decoded.replace(/\u00a0/g, " ");
    text = decoded;
  }
}
