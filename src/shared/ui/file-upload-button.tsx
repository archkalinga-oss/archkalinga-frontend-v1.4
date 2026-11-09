"use client";

import { useRef } from "react";
import { Upload } from "lucide-react";
import { Button } from "./button";
import { Input } from "./input";

export function FileUploadButton({
  label,
  name,
  disabled,
  onFile,
}: {
  label: string;
  name: string;
  disabled?: boolean;
  onFile: (file: File) => void;
}) {
  const input = useRef<HTMLInputElement>(null);
  return (
    <>
      <Button
        type="button"
        disabled={disabled}
        aria-label={`${label} for ${name}`}
        onClick={() => input.current?.click()}
      >
        <Upload size={14} />
        {disabled ? "Uploading…" : label}
      </Button>
      <Input
        ref={input}
        className="hidden"
        type="file"
        disabled={disabled}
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
