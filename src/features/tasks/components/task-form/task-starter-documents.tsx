"use client";
import { decodeDisplayText } from "@/shared/lib/normalize-text";

import { Button } from "@/shared/ui/button";
import { Input } from "@/shared/ui/input";
import { Textarea } from "@/shared/ui/textarea";
import { FileText, FolderOpen, Trash2, Upload } from "lucide-react";
import { useRef, useState } from "react";
import type {
  TaskBundleInput,
  TaskBundleUpload,
} from "../../api/task-bundle-api";
import { StarterDocumentPreview } from "./starter-document-preview";

import { DeliverableVersionPicker } from "../../../documents/components/deliverable-version-picker";
export function TaskStarterDocuments({
  projectId,
  documents,
  files,
  onChange,
  onFiles,
}: {
  projectId: string;
  documents: TaskBundleInput["starterDocuments"];
  files: TaskBundleUpload[];
  onChange: (docs: TaskBundleInput["starterDocuments"]) => void;
  onFiles: (files: TaskBundleUpload[]) => void;
}) {
  const [source, setSource] = useState(false);
  const [editing, setEditing] = useState<number | null>(null);
  const [preview, setPreview] = useState<File>();
  const upload = useRef<HTMLInputElement>(null);
  return (
    <section className="stack grid gap-4 min-w-0 *:min-w-0">
      <div className="package-section-heading flex items-center justify-between gap-3 pb-4 border-b border-b-[#e4e7ec] [&_h3]:m-0 [&_p]:mr-0 [&_p]:mb-0 [&_p]:ml-0 [&_p]:mt-1.5 [&_p]:text-[13px] [@media(max-width:600px)]:flex-wrap">
        <div>
          <h3>
            Input documents{" "}
            <span className="package-count inline-flex items-center rounded-md bg-[#f1f5fa] bg-none text-[#52647c] pt-0.75 pr-2 pb-0.75 pl-2 text-[12px] font-medium ml-1.5">
              {documents.length}
            </span>
          </h3>
          <p className="muted text-[var(--muted)]">
            Reference files your team needs before starting work.
          </p>
        </div>
        <FileText size={22} />
      </div>
      {!documents.length && (
        <div className="package-empty flex flex-col items-center gap-2.5 text-center pt-8 pr-5 pb-8 pl-5 border border-dashed border-[#cdd7e5] rounded-[10px] bg-[#f8fafd] bg-none text-[#687386] [&_strong]:text-[#243248] [&_strong]:text-[15px] [&_p]:m-0 [&_p]:text-[13px]">
          <Upload size={28} />
          <strong>Add the context your team needs</strong>
          <p>Upload files or select an existing project deliverable.</p>
        </div>
      )}
      {documents.map((doc, index) => (
        <div
          className="package-card border border-solid border-[#e1e6ee] rounded-[10px] pt-3.5 pr-4 pb-3.5 pl-4 bg-[#fff] bg-none [&_>_.actions]:mt-2 [&_>_.actions]:justify-end"
          key={index}
          onInvalidCapture={() => setEditing(index)}
        >
          <div className="package-item-heading flex items-center justify-between gap-3 [@media(max-width:600px)]:flex-wrap [@media(max-width:600px)]:[&_>_.package-badge]:hidden">
            <span className="package-file-icon grid place-items-center w-9 h-9 shrink-0 rounded-lg bg-[#edf3fb] bg-none text-[#3469b3]">
              <FileText size={22} />
            </span>
            <div className="package-item-copy [&_p]:mr-0 [&_p]:mb-0 [&_p]:ml-0 [&_p]:text-[#687386] [&_p]:text-[12px] [&_p]:mt-1 [&_p]:wrap-anywhere min-w-0 flex-1 [&_strong]:block [&_strong]:wrap-anywhere [&_strong]:text-[14px] [&_.package-description]:[-webkit-line-clamp:1]">
              <strong>
                {decodeDisplayText(doc.name || "Untitled document")}
              </strong>
              <p>
                {decodeDisplayText(
                  doc.id
                    ? "Existing definition · file versions remain in document history"
                    : doc.mode === "UPLOAD"
                      ? (() => {
                          const file = files.find(
                            (f) => f.fileKey === doc.fileKey,
                          )?.file;
                          return file
                            ? file.name +
                                " · " +
                                (file.size / 1024).toFixed(1) +
                                " KB"
                            : "Missing file";
                        })()
                      : "Project deliverable · pinned version",
                )}
              </p>
            </div>
            <span className="package-badge inline-flex items-center rounded-md bg-[#f1f5fa] bg-none text-[#52647c] pt-0.75 pr-2 pb-0.75 pl-2 text-[12px] font-medium">
              {doc.id
                ? "Existing"
                : doc.mode === "UPLOAD"
                  ? "Upload"
                  : "From project"}
            </span>
            {doc.mode === "UPLOAD" && (
              <Button
                type="button"
                variant="ghost"
                onClick={() =>
                  setPreview(files.find((f) => f.fileKey === doc.fileKey)?.file)
                }
              >
                Preview
              </Button>
            )}
            <Button
              type="button"
              variant="ghost"
              aria-expanded={editing === index}
              onClick={() => setEditing(editing === index ? null : index)}
            >
              {editing === index ? "Done" : "Edit"}
            </Button>
          </div>
          <div
            className="stack package-item-editor grid gap-4 min-w-0 *:min-w-0 border-t border-t-[#e4e7ec] mt-3.5 pt-4.5 [[hidden]]:hidden"
            hidden={editing !== index}
          >
            <label>
              Document name
              <Input
                required
                maxLength={160}
                value={doc.name}
                onChange={(e) =>
                  onChange(
                    documents.map((v, i) =>
                      i === index ? { ...v, name: e.target.value } : v,
                    ),
                  )
                }
              />
            </label>
            <label>
              Description
              <Textarea
                maxLength={4000}
                value={doc.description}
                onChange={(e) =>
                  onChange(
                    documents.map((v, i) =>
                      i === index ? { ...v, description: e.target.value } : v,
                    ),
                  )
                }
              />
            </label>
          </div>
          <Button
            type="button"
            variant="ghost"
            aria-label={decodeDisplayText(`Remove document ${index + 1}`)}
            onClick={() => {
              setEditing(null);
              onChange(documents.filter((_, i) => i !== index));
              if (doc.mode === "UPLOAD")
                onFiles(files.filter((f) => f.fileKey !== doc.fileKey));
            }}
          >
            <Trash2 size={16} /> Remove
          </Button>
        </div>
      ))}
      <div className="actions flex gap-2 items-center flex-wrap [@media(max-width:600px)]:gap-1.5">
        <Button
          type="button"
          variant="secondary"
          disabled={documents.length >= 100}
          onClick={() => upload.current?.click()}
        >
          <Upload size={16} /> Upload files
        </Button>
        <label hidden>
          Upload files
          <Input
            ref={upload}
            type="file"
            multiple
            disabled={documents.length >= 100}
            onChange={(e) => {
              const added = Array.from(e.target.files ?? []).map((file) => ({
                file,
                fileKey: crypto.randomUUID(),
              }));
              onFiles([...files, ...added]);
              onChange([
                ...documents,
                ...added.map(({ file, fileKey }) => ({
                  mode: "UPLOAD" as const,
                  name: file.name.slice(0, 160),
                  description: "",
                  fileKey,
                })),
              ]);
              e.target.value = "";
            }}
          />
        </label>
        <Button
          type="button"
          variant="secondary"
          disabled={documents.length >= 100}
          onClick={() => setSource((v) => !v)}
        >
          <FolderOpen size={16} />{" "}
          {source ? "Close picker" : "Use an existing output version"}
        </Button>
      </div>
      {source && (
        <DeliverableVersionPicker
          projectId={projectId}
          onSelect={(doc) => {
            onChange([...documents, doc]);
            setSource(false);
          }}
        />
      )}
      {preview && (
        <StarterDocumentPreview
          file={preview}
          onClose={() => setPreview(undefined)}
        />
      )}
    </section>
  );
}
