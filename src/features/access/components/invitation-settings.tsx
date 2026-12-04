"use client";
import { decodeDisplayText } from "@/shared/lib/normalize-text";

import { Button } from "@/shared/ui/button";
import { Input } from "@/shared/ui/input";
import { SelectField } from "@/shared/ui/select-field";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { useState } from "react";
import type { AccessScope, ScopeDetail } from "../api/access-api";
import { inviteMember, revokeInvitation } from "../thunks/access-thunks";
export function InvitationSettings({
  scope,
  detail,
}: {
  scope: AccessScope;
  detail: ScopeDetail;
}) {
  const dispatch = useAppDispatch();
  const state = useAppSelector((s) => s.access);
  const [email, setEmail] = useState("");
  const [roleId, setRoleId] = useState("");
  const [inviteId, setInviteId] = useState("");
  return (
    <div className="grid items-start gap-5 lg:grid-cols-2">
      <form
        className="grid gap-4 rounded-xl border border-slate-200 bg-white p-5"
        onSubmit={async (e) => {
          e.preventDefault();
          try {
            await dispatch(inviteMember({ scope, email, roleId })).unwrap();
            setEmail("");
          } catch {
            /* Preserve invitation draft. */
          }
        }}
      >
        <h2 className="m-0 text-base">Invite a member</h2>
        <p className="text-xs text-slate-500">
          The recipient must accept before joining{" "}
          {decodeDisplayText(detail.name)}.
          {scope.kind === "project" &&
            " They must join this project’s workspace first. Invite new teammates from Workspace settings before sending their project invitation."}
        </p>
        <label className="grid gap-2 text-xs">
          Email address
          <Input
            required
            type="email"
            placeholder="teammate@company.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </label>
        <label className="grid gap-2 text-xs">
          Proposed role
          <SelectField
            required
            value={roleId}
            onValueChange={setRoleId}
            options={[
              { value: "", label: "Choose role" },
              ...detail.roles
                .filter((r) => !(r.protected && r.name === "Owner"))
                .map((r) => ({ value: r.id, label: r.name })),
            ]}
          />
        </label>
        <Button
          type="submit"
          disabled={state.saving || !roleId || !email.trim()}
        >
          Send invitation
        </Button>
        {state.createdInvitation && (
          <div
            className="rounded-lg bg-emerald-50 p-3 text-sm text-emerald-900"
            role="status"
          >
            Invitation sent. Ask the recipient to check their email and accept
            it.
            <details className="mt-2 text-xs text-slate-600">
              <summary className="cursor-pointer">Invitation reference</summary>
              <p className="mt-1 break-all">
                {decodeDisplayText(state.createdInvitation)}
              </p>
            </details>
          </div>
        )}
      </form>
      <form
        className="grid gap-4 rounded-xl border border-slate-200 bg-white p-5"
        onSubmit={(e) => {
          e.preventDefault();
          void dispatch(revokeInvitation({ scope, inviteId }));
        }}
      >
        <h2 className="m-0 text-base">Revoke an invitation</h2>
        <p className="text-xs text-slate-500">
          Paste the invitation ID from the invitation you want to cancel.
        </p>
        <label className="grid gap-2 text-xs">
          Invitation ID
          <Input
            required
            placeholder="Enter invitation reference"
            value={inviteId}
            onChange={(e) => setInviteId(e.target.value)}
          />
        </label>
        <Button
          type="submit"
          variant="secondary"
          disabled={state.saving || !inviteId.trim()}
        >
          Revoke invitation
        </Button>
      </form>
    </div>
  );
}
