import { useMemo } from "react";
import { useAppSelector } from "@/store/hooks";
import { requestParticipantNames } from "../utils/request-participant-names";

export function useRequestParticipantName() {
  const user = useAppSelector((s) => s.identity.profile);
  const tasks = useAppSelector((s) => s.tasks.entities);
  const members = useAppSelector((s) => s.projects.members);
  const loading = useAppSelector((s) => s.tasks.tree.loading);
  const names = useMemo(
    () => requestParticipantNames(Object.values(tasks)),
    [tasks],
  );
  return (id: string | null) =>
    !id
      ? "System"
      : id === user?.id
        ? `${user.displayName} (you)`
        : (names[id] ??
          members.find((member) => member.membership.userId === id)
            ?.displayName ??
          (loading ? "Loading participant…" : "Participant name unavailable"));
}
