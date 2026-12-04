"use client";
import { decodeDisplayText } from "@/shared/lib/normalize-text";

import { userMessage } from "@/shared/lib/user-message";
import { Button } from "@/shared/ui/button";
import { Input } from "@/shared/ui/input";

import type { components } from "@/shared/api/schema";
import { useState } from "react";
type Documents =
  components["schemas"]["TaskSubmissionInput"]["starterDocuments"];
export function StarterDocumentPicker({
  files,
  documents,
  onChange,
}: {
  files: Record<string, File>;
  documents: Documents;
  onChange: (files: Record<string, File>, documents: Documents) => void;
}) {
  const [error, setError] = useState("");
  return (
    <>
      <p className="muted [color:var(--muted)]">
        Add general starter documents. Uploads are submitted with the task in
        one package.
      </p>
      <label>
        Choose files
        <Input
          type="file"
          multiple
          onChange={(e) => {
            const selected = Array.from(e.target.files ?? []);
            if (Object.keys(files).length + selected.length > 25) {
              setError("A package can contain at most 25 files.");
              return;
            }
            const oversized = selected.find(
              (file) => file.size > 10 * 1024 * 1024,
            );
            if (oversized) {
              setError(`${oversized.name} exceeds the 10 MiB limit.`);
              return;
            }
            const nextFiles = { ...files };
            const nextDocuments = [...documents];
            for (const file of selected) {
              const key = crypto.randomUUID();
              nextFiles[key] = file;
              nextDocuments.push({
                mode: "UPLOAD",
                name: file.name.slice(0, 160),
                description: "",
                fileKey: key,
              });
            }
            onChange(nextFiles, nextDocuments);
            setError("");
            e.target.value = "";
          }}
        />
      </label>
      {error && (
        <p
          className="error [padding:12px_15px] [background:#fff0ef] [color:#a33e3b] [border:1px_solid_#f5d8d5] [border-radius:7px] [overflow-wrap:anywhere]"
          role="alert"
        >
          {userMessage(
            error,
            "We couldn’t complete that just now. Please try again.",
          )}
        </p>
      )}
      {documents.map((doc, index) => (
        <div
          className="checklist-heading flex justify-between [gap:15px]"
          key={index}
        >
          <span>{decodeDisplayText(doc.name)}</span>
          <Button
            variant="secondary"
            type="button"
            onClick={() => {
              const nextFiles = { ...files };
              if (doc.mode === "UPLOAD" && doc.fileKey)
                delete nextFiles[doc.fileKey];
              onChange(
                nextFiles,
                documents.filter((_, i) => i !== index),
              );
            }}
          >
            Remove
          </Button>
        </div>
      ))}
      <p className="fine [font-size:11px] [line-height:1.7] [color:var(--muted)]">
        Maximum 25 files, 10 MiB each. Referencing existing deliverables is not
        implemented yet.
      </p>
    </>
  );
}
