"use client";
import { useRef } from "react";
/** Keep one retry identity while the submitted fields and expected revision stay unchanged. */
export function useRetryKey() {
  const previous = useRef<{ signature: string; key: string }>(undefined);
  return function retryKey(intent: unknown) {
    const signature = JSON.stringify(intent);
    if (previous.current?.signature !== signature)
      previous.current = { signature, key: crypto.randomUUID() };
    return previous.current.key;
  };
}
