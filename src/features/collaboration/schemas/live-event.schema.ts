import { z } from "zod";
import { LiveEventKind } from "../enums/live-event-kind";
export const liveEventSchema = z.discriminatedUnion("kind", [
  z.object({
    version: z.literal(1),
    eventId: z.string(),
    kind: z.literal(LiveEventKind.Reconcile),
    scope: z.literal("AUTHORIZED_VIEWS_AND_INBOX"),
    clearUnauthorizedViews: z.literal(true),
    refetchOnReconnect: z.literal(true),
  }),
  z.object({
    version: z.literal(1),
    eventId: z.string(),
    kind: z.enum([LiveEventKind.SessionEnded, LiveEventKind.ReconnectRequired]),
    scope: z.literal("ALL_CACHED_VIEWS"),
    clear: z.literal(true),
  }),
]);
