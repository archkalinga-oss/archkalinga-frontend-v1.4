import type { components } from "@/shared/api/schema";
type CreationInput = components["schemas"]["TaskSubmissionInput"];
type Identity = { id?: string; expectedRevision?: number };
export type TaskBundleInput = Omit<
  CreationInput,
  "checklists" | "starterDocuments" | "task"
> & {
  task: Omit<
    CreationInput["task"],
    "assigneeMembershipIds" | "assigneeUserIds"
  > & { assigneeUserIds: string[] };
  checklists: (Omit<CreationInput["checklists"][number], "deliverables"> &
    Identity & {
      deliverables: (CreationInput["checklists"][number]["deliverables"][number] &
        Identity)[];
    })[];
  starterDocuments: (CreationInput["starterDocuments"][number] & Identity)[];
};
export type TaskBundleUpload = { fileKey: string; file: File };
export const defaultTaskBundleLimits = {
  checklists: 100,
  files: 25,
  fileBytes: 10 * 1024 * 1024,
  jsonBytes: 2 * 1024 * 1024,
};
export type TaskBundleLimits = typeof defaultTaskBundleLimits;

export function validateTaskBundleFiles(
  input: TaskBundleInput,
  files: readonly TaskBundleUpload[],
  limits: TaskBundleLimits,
) {
  for (const item of [input.task, ...input.checklists]) {
    if (
      item.durationDays != null &&
      (!Number.isInteger(item.durationDays) ||
        item.durationDays < 1 ||
        item.durationDays > 10000)
    )
      throw new Error(
        "Duration must be a whole number between 1 and 10,000 days.",
      );
  }
  for (const edge of [...input.dependencies, ...input.taskDependencies]) {
    if (!Number.isInteger(edge.lagDays) || Math.abs(edge.lagDays) > 10000)
      throw new Error(
        "Dependency lag must be a whole number between −10,000 and 10,000 days.",
      );
  }
  if (input.checklists.length > limits.checklists)
    throw new Error(
      `At most ${limits.checklists} checklist items are allowed.`,
    );
  if (files.length > limits.files)
    throw new Error(`At most ${limits.files} uploads are allowed.`);
  if (files.some(({ file }) => file.size > limits.fileBytes))
    throw new Error(
      `Each upload must be at most ${limits.fileBytes / 1024 / 1024} MiB.`,
    );
  if (new Blob([JSON.stringify(input)]).size > limits.jsonBytes)
    throw new Error(
      "The package description exceeds the configured JSON size limit.",
    );
  const keys = files.map((f) => f.fileKey);
  if (new Set(keys).size !== keys.length)
    throw new Error("Upload fields must be unique.");
  for (const doc of input.starterDocuments) {
    if (doc.id) continue;
    if (
      doc.mode === "UPLOAD" &&
      (!doc.fileKey ||
        doc.sourceAttachmentId ||
        doc.sourceDocumentId ||
        doc.sourceTaskId)
    )
      throw new Error(
        "Uploads require a file key and cannot reference source evidence.",
      );
    if (
      doc.mode === "FROM_DELIVERABLE" &&
      (!doc.sourceAttachmentId || doc.fileKey)
    )
      throw new Error(
        "Deliverable references require source evidence and cannot include a file key.",
      );
  }
  const required = input.starterDocuments
    .filter((d) => d.mode === "UPLOAD")
    .map((d) => d.fileKey);
  if (
    new Set(required).size !== required.length ||
    required.length !== keys.length ||
    required.some((key) => !key || !keys.includes(key))
  )
    throw new Error("Every uploaded starter must retain its selected file.");
}
