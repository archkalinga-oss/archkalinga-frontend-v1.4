"use client";
import { userMessage } from "@/shared/lib/user-message";
import { SelectField } from "@/shared/ui/select-field";

import {
  loadWorkspaceProjects,
  loadWorkspaces,
} from "@/features/projects/thunks/project-thunks";
import { PageHeading } from "@/shared/components/page-heading";
import { Button } from "@/shared/ui/button";
import { Input } from "@/shared/ui/input";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import Link from "next/link";
import { useState } from "react";
import { decideInvitation } from "../thunks/access-thunks";
export function InvitationDecision({
  initialToken = "",
}: {
  initialToken?: string;
}) {
  const dispatch = useAppDispatch();
  const state = useAppSelector((s) => s.access);
  const workspaceId = useAppSelector((s) => s.projects.workspaceId);
  const [accepted, setAccepted] = useState<"workspace" | "project" | null>(
    null,
  );
  const [token, setToken] = useState(initialToken);
  const [kind, setKind] = useState<"workspace" | "project">("workspace");
  return (
    <>
      <PageHeading
        title="Respond to an invitation"
        description="Use the code from your invitation email."
      />
      <form
        className="grid max-w-xl gap-4 rounded-xl border border-slate-200 bg-white p-6"
        onSubmit={(e) => e.preventDefault()}
      >
        <label className="grid gap-2 text-xs">
          Invitation scope
          <SelectField
            value={kind}
            onValueChange={(next) => {
              setKind(next as typeof kind);
              setAccepted(null);
            }}
            aria-label="Invitation type"
            options={[
              { value: "workspace", label: "Workspace" },
              { value: "project", label: "Project" },
            ]}
          />
        </label>
        {kind === "project" && (
          <p className="text-sm text-slate-600">
            Join the workspace first, then accept its project invitation. If you
            only received a project code, ask the inviter for a workspace
            invitation.
          </p>
        )}
        <label className="grid gap-2 text-xs">
          Invitation code
          <Input
            required
            minLength={20}
            maxLength={200}
            value={token}
            onChange={(e) => setToken(e.target.value)}
          />
        </label>
        {state.error && (
          <p role="alert" className="text-red-700">
            {userMessage(
              state.error,
              "We couldn’t update this information just now. Please try again.",
            )}
          </p>
        )}
        {accepted && (
          <div
            className="rounded-lg border border-emerald-200 bg-emerald-50 p-4"
            role="status"
          >
            <p className="text-sm text-emerald-900">
              {accepted === "workspace"
                ? "Workspace joined. You can now accept a project invitation or open your projects."
                : "Project joined. Open your projects to get started."}
            </p>
            <Button
              nativeButton={false}
              className="mt-3"
              render={<Link href="/" />}
            >
              Open projects
            </Button>
          </div>
        )}
        {!accepted && state.notice && (
          <p role="status" className="text-emerald-700">
            Invitation response saved.
          </p>
        )}
        <div className="flex gap-3">
          <Button
            disabled={state.saving || token.length < 20}
            onClick={async () => {
              const result = await dispatch(
                decideInvitation({ kind, token, accept: true }),
              );
              if (decideInvitation.fulfilled.match(result)) {
                setAccepted(kind);
                setToken("");
                await dispatch(loadWorkspaces());
                if (workspaceId)
                  await dispatch(loadWorkspaceProjects(workspaceId));
              }
            }}
          >
            Accept invitation
          </Button>
          <Button
            variant="secondary"
            disabled={state.saving || token.length < 20}
            onClick={() =>
              void dispatch(decideInvitation({ kind, token, accept: false }))
            }
          >
            Decline
          </Button>
        </div>
      </form>
    </>
  );
}
