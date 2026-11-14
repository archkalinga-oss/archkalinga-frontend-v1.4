"use client";
import { SectionTabs } from "@/shared/components/section-tabs";
import { successMessage, userMessage } from "@/shared/lib/user-message";

import { PageHeading } from "@/shared/components/page-heading";
import { Button } from "@/shared/ui/button";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { selectAccessRefreshKey } from "@/store/refresh-selectors";
import { useRouter } from "next/navigation";
import { accessTabs } from "../utils/access-permissions";
import { useEffect, useState } from "react";
import type { AccessScope } from "../api/access-api";
import { loadAccess } from "../thunks/access-thunks";
import { InvitationSettings } from "./invitation-settings";
import { MemberSettings } from "./member-settings";
import { OwnershipSettings } from "./ownership-settings";
import { RoleSettings } from "./role-settings";
import { WorkspaceGeneralSettings } from "./workspace-general-settings";
export function AccessPage(props: { scope?: AccessScope }) {
  const workspaceId = useAppSelector((state) => state.projects.workspaceId);
  const scope = props.scope ?? { kind: "workspace", id: workspaceId };
  return <AccessPageSession key={`${scope.kind}:${scope.id}`} {...props} />;
}
function AccessPageSession({ scope: providedScope }: { scope?: AccessScope }) {
  const dispatch = useAppDispatch();
  const router = useRouter();
  const workspaceId = useAppSelector((s) => s.projects.workspaceId);
  const state = useAppSelector((s) => s.access);
  const refreshKey = useAppSelector(selectAccessRefreshKey);
  const [tab, setTab] = useState("Members");
  const scopeKind = providedScope?.kind ?? "workspace";
  const scopeId = providedScope?.id ?? workspaceId;
  const scope: AccessScope = { kind: scopeKind, id: scopeId };
  useEffect(() => {
    if (scopeId) {
      const pending = dispatch(loadAccess({ kind: scopeKind, id: scopeId }));
      return () => pending.abort();
    }
  }, [dispatch, scopeKind, scopeId, refreshKey]);
  const detailScopeKind =
    state.detail &&
    ("discoveryEnabled" in state.detail ? "workspace" : "project");
  const currentDetail =
    state.detail?.id === scopeId && detailScopeKind === scopeKind
      ? state.detail
      : undefined;
  const tabs = accessTabs(currentDetail);
  const activeTab = tabs.includes(tab) ? tab : tabs[0];
  const isAccessDenied = ["FORBIDDEN", "NOT_FOUND"].includes(
    state.errorCode ?? "",
  );
  useEffect(() => {
    if (isAccessDenied || (currentDetail && !state.loading && !tabs.length))
      router.replace("/");
  }, [currentDetail, state.loading, tabs.length, isAccessDenied, router]);
  if (scope.id && (!currentDetail || !tabs.length)) {
    if (state.error && !isAccessDenied)
      return (
        <div role="alert">
          {userMessage(
            state.error,
            "We couldn’t check your access. Please try again.",
          )}
          <Button onClick={() => void dispatch(loadAccess(scope))}>
            Retry access
          </Button>
        </div>
      );
    return null;
  }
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
        title={providedScope ? "Project team" : "Workspace access"}
        description={state.detail?.name ?? "Members, roles and invitations"}
      >
        <Button
          variant="secondary"
          onClick={() => void dispatch(loadAccess(scope))}
        >
          Refresh access
        </Button>
      </PageHeading>
      <SectionTabs items={tabs} value={activeTab ?? ""} onChange={setTab} />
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
        (activeTab === "General" ? (
          <WorkspaceGeneralSettings detail={state.detail} />
        ) : activeTab === "Members" ? (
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
        ) : activeTab === "Roles" ? (
          <RoleSettings scope={scope} detail={state.detail} />
        ) : (
          <InvitationSettings scope={scope} detail={state.detail} />
        ))}
    </>
  );
}
