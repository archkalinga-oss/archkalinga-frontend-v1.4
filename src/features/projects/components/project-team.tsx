"use client";
import { decodeDisplayText } from "@/shared/lib/normalize-text";

import { successMessage, userMessage } from "@/shared/lib/user-message";
import { Button } from "@/shared/ui/button";
import { Input } from "@/shared/ui/input";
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
import { useEffect, useState } from "react";
import {
  inviteProjectMember,
  loadProjectMembers,
} from "../thunks/project-thunks";
export function ProjectTeam({ projectId }: { projectId: string }) {
  const dispatch = useAppDispatch();
  const state = useAppSelector((s) => s.projects);
  const [email, setEmail] = useState("");
  const [roleId, setRoleId] = useState("");
  const [inviting, setInviting] = useState(false);
  useEffect(() => {
    const request = dispatch(loadProjectMembers(projectId));
    return () => request.abort();
  }, [dispatch, projectId]);
  return (
    <>
      <div className="page-heading flex justify-between items-center [gap:18px] [margin-bottom:26px] [&_p]:[margin-bottom:0] [@media(max-width:760px)]:[align-items:flex-start]">
        <div>
          <div className="eyebrow [font-size:10px] [letter-spacing:1.4px] font-semibold [color:#8b93a1] [text-transform:uppercase]">
            PROJECT WORKSPACE
          </div>
          <h1>Team</h1>
          <p className="muted [color:var(--muted)]">
            The people and responsibilities behind your project.
          </p>
        </div>
        <Button
          type="button"
          variant="secondary"
          onClick={() => setInviting(!inviting)}
        >
          Invite member
        </Button>
      </div>
      {state.error && (
        <p
          role="alert"
          className="error [padding:12px_15px] [background:#fff0ef] [color:#a33e3b] [border:1px_solid_#f5d8d5] [border-radius:7px] [overflow-wrap:anywhere]"
        >
          {userMessage(
            state.error,
            "We couldn’t load the latest project information. Please try again.",
          )}
        </p>
      )}
      {state.notice && (
        <p
          className="notice [padding:11px_15px] [background:#edf6ef] [color:#397a50] [border-radius:7px]"
          role="status"
        >
          {successMessage(state.notice)}
        </p>
      )}
      {inviting && (
        <form
          className="panel bg-white [border:1px_solid_var(--border)] [border-radius:12px] [padding:28px] [margin:22px_0] [@media(max-width:760px)]:[padding:20px] stack grid [gap:18px] form-panel [max-width:700px] [&_h2]:[margin-top:0] [&_.primary]:[justify-self:start]"
          onSubmit={async (e) => {
            e.preventDefault();
            try {
              await dispatch(
                inviteProjectMember({ projectId, email, roleId }),
              ).unwrap();
              setEmail("");
              setInviting(false);
            } catch {
              /* Preserve invitation draft. */
            }
          }}
        >
          <h2>Invite to this project</h2>
          <label>
            Email
            <Input
              required
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </label>
          <label>
            Project role
            <SelectField
              required
              value={roleId}
              onValueChange={(next) => setRoleId(next)}
              aria-label="Role"
              options={[
                { value: "", label: "Choose role" },
                ...(state.current?.roles
                  .filter((r) => !r.protected)
                  .map((role) => ({ value: role.id, label: role.name })) ?? []),
              ]}
            />
          </label>
          <Button
            type="submit"
            className="primary [background:var(--navy)] [color:white] [border-color:var(--navy)]"
            disabled={state.saving}
          >
            Send invitation
          </Button>
        </form>
      )}
      <div className="table-wrap overflow-auto bg-white [border:1px_solid_var(--border)] [border-radius:10px]">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Member</TableHead>
              <TableHead>Email</TableHead>
              <TableHead>Role</TableHead>
              <TableHead>Status</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {state.members.map((member) => (
              <TableRow key={member.membership.id}>
                <TableCell>{decodeDisplayText(member.displayName)}</TableCell>
                <TableCell>{decodeDisplayText(member.email)}</TableCell>
                <TableCell>
                  {decodeDisplayText(
                    state.current?.roles.find(
                      (r) => r.id === member.membership.roleId,
                    )?.name ?? "Project role",
                  )}
                </TableCell>
                <TableCell>
                  <span className="badge [font-size:10px] inline-flex items-center [padding:4px_8px] [border-radius:5px] [background:#edf2f8] [color:#52637e] [white-space:nowrap] [&.DONE]:[background:#edf6ef] [&.DONE]:[color:#3d8d58] [&.IN_REVIEW]:[background:#fff5e1] [&.IN_REVIEW]:[color:#9b762d] [&.IN_PROGRESS]:[background:#edf2fe] [&.IN_PROGRESS]:[color:#466eaf]">
                    {member.membership.active ? "Active" : "Inactive"}
                  </span>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </>
  );
}
