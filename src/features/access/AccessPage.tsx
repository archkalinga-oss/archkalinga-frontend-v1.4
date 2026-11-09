"use client";
import { SectionTabs } from "@/shared/components/section-tabs";
import { userMessage, successMessage } from "@/shared/lib/user-message";

import { useEffect, useMemo, useState } from "react";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { PageHeading } from "@/shared/components/page-heading";
import { Button } from "@/shared/ui/button";
import { loadAccess } from "./accessThunks";
import type { AccessScope } from "./api/access-api";
import { OwnershipSettings } from "./OwnershipSettings";
import { WorkspaceGeneralSettings } from "./WorkspaceGeneralSettings";
import { MemberSettings } from "./MemberSettings";
import { RoleSettings } from "./RoleSettings";
import { InvitationSettings } from "./InvitationSettings";
export function AccessPage({ scope: given }: { scope?: AccessScope }) {
  const dispatch = useAppDispatch();
  const workspaceId = useAppSelector((s) => s.projects.workspaceId);
  const state = useAppSelector((s) => s.access);
  const settingsVersion = useAppSelector((s) => s.projects.settingsVersion);
  const [tab, setTab] = useState("Members");
  const scope = useMemo(
    () => given ?? { kind: "workspace" as const, id: workspaceId },
    [given, workspaceId],
  );
  useEffect(() => {
    if (scope.id) {
      const pending = dispatch(loadAccess(scope));
      return () => pending.abort();
    }
  }, [dispatch, scope, state.version, settingsVersion]);
  if (!scope.id)
    return (
      <>
        <PageHeading title="Workspace access" />
        <p className="rounded-xl border border-slate-200 bg-white p-6 text-sm text-slate-500">
          Choose a workspace in the sidebar.
        </p>
      </>
    );
  return (
    <>
      <PageHeading
        title={given ? "Project team" : "Workspace access"}
        description={state.detail?.name ?? "Members, roles and invitations"}
      >
        <Button
          variant="secondary"
          onClick={() => void dispatch(loadAccess(scope))}
        >
          Refresh access
        </Button>
      </PageHeading>
      <SectionTabs
        items={[
          "Members",
          "Roles",
          "Invitations",
          ...(scope.kind === "workspace" ? ["General"] : []),
        ]}
        value={tab}
        onChange={setTab}
      />
      {state.error && (
        <p
          role="alert"
          className="mb-4 rounded-lg bg-red-50 p-3 text-xs text-red-700"
        >
          {userMessage(
            state.error,
            "We couldn’t update this information just now. Please try again.",
          )}
        </p>
      )}
      {state.notice && (
        <p
          role="status"
          className="mb-4 rounded-lg bg-emerald-50 p-3 text-xs text-emerald-700"
        >
          {successMessage(state.notice)}
        </p>
      )}
      {state.loading && (
        <p role="status" className="text-slate-500">
          Loading current access…
        </p>
      )}
      {state.detail &&
        (tab === "General" ? (
          <WorkspaceGeneralSettings detail={state.detail} />
        ) : tab === "Members" ? (
          <>
            <MemberSettings
              scope={scope}
              members={state.members}
              detail={state.detail}
            />
            <OwnershipSettings
              scope={scope}
              detail={state.detail}
              members={state.members}
            />
          </>
        ) : tab === "Roles" ? (
          <RoleSettings scope={scope} detail={state.detail} />
        ) : (
          <InvitationSettings scope={scope} detail={state.detail} />
        ))}
    </>
  );
}
