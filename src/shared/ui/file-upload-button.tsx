"use client";
import { decodeDisplayText, normalizeText } from "@/shared/lib/normalize-text";

import { useRef } from "react";
import { Upload } from "lucide-react";
import { Button } from "./button";
import { Input } from "./input";

export function FileUploadButton({
  label,
  name,
  disabled,
  busy = false,
  onFile,
}: {
  label: string;
  name: string;
  disabled?: boolean;
  busy?: boolean;
  onFile: (file: File) => void;
}) {
  const input = useRef<HTMLInputElement>(null);
  return (
    <>
      <Button
        type="button"
        disabled={disabled || busy}
        aria-busy={busy}
        aria-label={decodeDisplayText(`${label} for ${name}`)}
        onClick={() => input.current?.click()}
      >
        <Upload size={14} />
        {normalizeText(busy ? "Uploading…" : label)}
      </Button>
      <Input
        ref={input}
        className="hidden"
        type="file"
        disabled={disabled || busy}
        tabIndex={-1}
        aria-hidden="true"
        onChange={(event) => {
          const file = event.target.files?.[0];
          event.target.value = "";
          if (file) onFile(file);
        }}
      />
    </>
  );
}
