import { miniSerializeError } from "@reduxjs/toolkit";
import { ApiError } from "./client";

/** Keep the HTTP status when Redux serializes a rejected command. */
export function serializeCommandError(error: unknown) {
  return {
    ...miniSerializeError(error),
    ...(error instanceof ApiError ? { status: error.status } : {}),
  };
}
export function outcomeIsUnknown(error: unknown): boolean {
  if (
    typeof error === "object" &&
    error !== null &&
    "status" in error &&
    typeof error.status === "number"
  )
    return error.status >= 500 || error.status === 408 || error.status === 0;
  return true;
}
