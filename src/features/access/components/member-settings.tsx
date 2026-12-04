"use client";
import { decodeDisplayText } from "@/shared/lib/normalize-text";

import { Button } from "@/shared/ui/button";
import { Checkbox } from "@/shared/ui/checkbox";
import { SelectField } from "@/shared/ui/select-field";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/shared/ui/table";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { useState } from "react";
import type { AccessScope, ScopeDetail, ScopeMember } from "../api/access-api";
import { updateMembership } from "../thunks/access-thunks";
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
          {!members.length && (
            <TableRow>
              <TableCell colSpan={4}>
                <div className="py-10 text-center text-slate-500">
                  No members to display.
                </div>
              </TableCell>
            </TableRow>
          )}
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
        <div className="flex items-center gap-3">
          <span className="access-avatar" aria-hidden="true">
            {decodeDisplayText(
              member.displayName
                .split(" ")
                .map((part) => part[0])
                .slice(0, 2)
                .join("")
                .toUpperCase(),
            )}
          </span>
          <div>
            <strong className="text-sm font-medium">
              {decodeDisplayText(member.displayName)}
            </strong>
            <small className="mt-1 block text-slate-500">
              {decodeDisplayText(member.email)}
            </small>
          </div>
        </div>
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
          <span className="access-status" data-active="true">
            Active
          </span>
        ) : (
          <span className="access-status">Inactive</span>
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
