export const DocumentKind = {
  Starter: "STARTER",
  Reference: "REFERENCE",
  Deliverable: "DELIVERABLE",
} as const;
export type InputDocumentKind =
  | typeof DocumentKind.Starter
  | typeof DocumentKind.Reference;
