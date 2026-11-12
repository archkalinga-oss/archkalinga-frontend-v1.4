"use client";
import { Button } from "@/shared/ui/button";
import { Checkbox } from "@/shared/ui/checkbox";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/shared/ui/collapsible";
import { SelectField } from "@/shared/ui/select-field";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { useRef, useState } from "react";
import type { AccessScope, ScopeDetail, ScopeMember } from "../api/access-api";
import { transferOwnership } from "../thunks/access-thunks";
export function OwnershipSettings({
  scope,
  detail,
  members,
}: {
  scope: AccessScope;
  detail: ScopeDetail;
  members: ScopeMember[];
}) {
  const dispatch = useAppDispatch();
  const saving = useAppSelector((s) => s.access.saving);
  const userId = useAppSelector((s) => s.identity.profile?.id);
  const [successor, setSuccessor] = useState("");
  const [confirmed, setConfirmed] = useState(false);
  const retry = useRef<{ json: string; key: string }>(undefined);
  const candidate = members.find((m) => m.membership.userId === successor);
  return (
    <Collapsible className="advanced-settings">
      <CollapsibleTrigger>
        Ownership settings
        <span>Transfer this workspace or project to another member</span>
      </CollapsibleTrigger>
      <CollapsibleContent keepMounted>
        <form
          className="grid max-w-2xl gap-4 p-5"
          onSubmit={async (e) => {
            e.preventDefault();
            if (!candidate || !confirmed) return;
            const body = {
              successorUserId: successor,
              expectedRevision: detail.membership.revision,
              successorExpectedRevision: candidate.membership.revision,
              idempotencyKey: "",
            };
            const json = JSON.stringify(body);
            if (retry.current?.json !== json)
              retry.current = { json, key: crypto.randomUUID() };
            body.idempotencyKey = retry.current.key;
            try {
              await dispatch(transferOwnership({ scope, body })).unwrap();
              setConfirmed(false);
            } catch {
              /* Retain the transfer intent for recovery. */
            }
          }}
        >
          <h2 className="m-0 text-base">Transfer ownership</h2>
          <p className="text-xs text-slate-500">
            Choose the member who will take over ownership and manage access.
            You may lose owner-only access after the transfer.
          </p>
          <label className="grid gap-2 text-xs">
            New owner
            <SelectField
              required
              value={successor}
              onValueChange={setSuccessor}
              options={[
                { value: "", label: "Choose an active member" },
                ...members
                  .filter(
                    (m) =>
                      m.membership.active && m.membership.userId !== userId,
                  )
                  .map((m) => ({
                    value: m.membership.userId,
                    label: m.displayName,
                  })),
              ]}
            />
          </label>
          <label className="flex items-center gap-2 text-xs">
            <Checkbox
              checked={confirmed}
              onCheckedChange={(checked) => setConfirmed(checked)}
            />
            I understand that ownership will move to this member.
          </label>
          <Button
            type="submit"
            variant="secondary"
            disabled={saving || !candidate || !confirmed}
          >
            Transfer ownership
          </Button>
        </form>
      </CollapsibleContent>
    </Collapsible>
  );
}
