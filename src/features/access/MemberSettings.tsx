"use client";
import {
  Table,
  TableHeader,
  TableRow,
  TableHead,
  TableBody,
  TableCell,
} from "@/shared/ui/table";
import { Checkbox } from "@/shared/ui/checkbox";
import { useState } from "react";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { Button } from "@/shared/ui/button";
import { SelectField } from "@/shared/ui/select-field";
import { updateMembership } from "./accessThunks";
import type { AccessScope, ScopeMember, ScopeDetail } from "./api/access-api";
export function MemberSettings({
  scope,
  members,
  detail,
}: {
  scope: AccessScope;
  members: ScopeMember[];
  detail: ScopeDetail;
}) {
  return (
    <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
      <Table className="w-full text-left">
        <TableHeader>
          <TableRow>
            <TableHead>Member</TableHead>
            <TableHead>
              {scope.kind === "workspace" ? "Workspace role" : "Project role"}
            </TableHead>
            <TableHead>Status</TableHead>
            <TableHead>Manage</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {members.map((member) => (
            <MemberRow
              key={member.membership.id}
              member={member}
              scope={scope}
              detail={detail}
            />
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
function MemberRow({
  member,
  scope,
  detail,
}: {
  member: ScopeMember;
  scope: AccessScope;
  detail: ScopeDetail;
}) {
  const dispatch = useAppDispatch();
  const saving = useAppSelector((s) => s.access.saving);
  const [editing, setEditing] = useState(false);
  const [roleId, setRoleId] = useState(member.membership.roleId);
  const [active, setActive] = useState(member.membership.active);
  return (
    <TableRow>
      <TableCell>
        <strong className="text-xs">{member.displayName}</strong>
        <small className="block text-slate-400">{member.email}</small>
      </TableCell>
      <TableCell>
        {editing ? (
          <SelectField
            value={roleId}
            onValueChange={setRoleId}
            options={detail.roles.map((role) => ({
              value: role.id,
              label: role.name,
            }))}
          />
        ) : (
          (detail.roles.find((r) => r.id === member.membership.roleId)?.name ??
          "Unavailable role")
        )}
      </TableCell>
      <TableCell>
        {editing ? (
          <label className="flex items-center gap-2">
            <Checkbox
              checked={active}
              onCheckedChange={(checked) => setActive(checked)}
            />
            Active
          </label>
        ) : member.membership.active ? (
          "Active"
        ) : (
          "Inactive"
        )}
      </TableCell>
      <TableCell>
        <div className="flex gap-2">
          {editing ? (
            <>
              <Button
                disabled={saving}
                onClick={async () => {
                  try {
                    await dispatch(
                      updateMembership({
                        scope,
                        userId: member.membership.userId,
                        body: {
                          roleId,
                          active,
                          expectedRevision: member.membership.revision,
                        },
                      }),
                    ).unwrap();
                    setEditing(false);
                  } catch {
                    /* Keep edited grants after rejection. */
                  }
                }}
              >
                Save
              </Button>
              <Button variant="ghost" onClick={() => setEditing(false)}>
                Cancel
              </Button>
            </>
          ) : (
            <Button variant="secondary" onClick={() => setEditing(true)}>
              Edit member
            </Button>
          )}
        </div>
      </TableCell>
    </TableRow>
  );
}
