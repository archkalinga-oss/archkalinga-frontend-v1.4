"use client";
import { decodeDisplayText, normalizeText } from "@/shared/lib/normalize-text";
import { formatLabel } from "@/shared/lib/normalize-text";
import { userMessage } from "@/shared/lib/user-message";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/shared/ui/table";

import { PageHeading } from "@/shared/components/page-heading";
import { Button } from "@/shared/ui/button";
import { Modal } from "@/shared/ui/dialog";
import { Input } from "@/shared/ui/input";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import Link from "next/link";
import { useEffect, useState } from "react";
import {
  loadAdminUsers,
  loadUserOffboarding,
  setUserDisabled,
} from "../thunks/user-management-thunks";
export function UserAdministration() {
  const dispatch = useAppDispatch();
  const state = useAppSelector((s) => s.users);
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState<string>();
  const user = state.users.find((row) => row.id === selected);
  useEffect(() => {
    const pending = dispatch(loadAdminUsers({}));
    return () => pending.abort();
  }, [dispatch, state.version]);
  return (
    <>
      <PageHeading
        title="User administration"
        description="Manage accounts and review access."
      />
      <form
        className="mb-5 flex gap-3"
        onSubmit={(e) => {
          e.preventDefault();
          void dispatch(loadAdminUsers({ search }));
        }}
      >
        <Input
          aria-label="Find accounts"
          placeholder="Search accounts…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <Button type="submit" disabled={state.loading}>
          Search
        </Button>
      </form>
      {state.error && (
        <p
          role="alert"
          className="mb-4 rounded-lg bg-red-50 p-3 text-xs text-red-700"
        >
          {userMessage(
            state.error,
            "We couldn’t complete that just now. Please try again.",
          )}
        </p>
      )}
      <div className="overflow-auto rounded-xl border border-slate-200 bg-white">
        <Table className="w-full text-left">
          <TableHeader>
            <TableRow>
              <TableHead>Account</TableHead>
              <TableHead>Email</TableHead>
              <TableHead>State</TableHead>
              <TableHead>Manage</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {state.users.map((row) => (
              <TableRow key={row.id}>
                <TableCell>{decodeDisplayText(row.displayName)}</TableCell>
                <TableCell>{decodeDisplayText(row.email)}</TableCell>
                <TableCell>
                  {row.disabledAt
                    ? "Disabled"
                    : row.emailVerifiedAt
                      ? "Active"
                      : "Unverified"}
                </TableCell>
                <TableCell>
                  <Button
                    variant="secondary"
                    onClick={() => {
                      setSelected(row.id);
                      void dispatch(loadUserOffboarding({ userId: row.id }));
                    }}
                  >
                    Review account
                  </Button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
      {state.users.length > 0 && state.users.length % 50 === 0 && (
        <Button
          onClick={() =>
            void dispatch(
              loadAdminUsers({ search, offset: state.users.length }),
            )
          }
        >
          More accounts
        </Button>
      )}
      <Modal
        open={!!selected}
        onOpenChange={(open) => {
          if (!open) setSelected(undefined);
        }}
        title={decodeDisplayText(
          user ? `Account: ${user.displayName}` : "Account review",
        )}
      >
        {user && (
          <div className="grid gap-4">
            <p className="text-xs text-slate-500">
              Review unresolved reportee duties and protected ownership grants
              before disabling this account.
            </p>
            {state.offboarding ? (
              <>
                <h3 className="text-sm">Reportee duties</h3>
                {state.offboarding.reporteeDuties.map((duty) => (
                  <Link
                    key={duty.taskId}
                    className="text-xs text-blue-600"
                    href={`/projects/${duty.projectId}/tasks/${duty.taskId}`}
                  >
                    {formatLabel(duty.nextAction)} → Open task
                  </Link>
                ))}
                <h3 className="text-sm">Workspace and project grants</h3>
                {state.offboarding.workspaces.map((grant) => (
                  <p key={grant.workspaceId} className="text-xs">
                    {normalizeText(grant.role)} ·{" "}
                    {formatLabel(grant.nextAction)}
                  </p>
                ))}
                {state.offboarding.projects.map((grant) => (
                  <Link
                    key={grant.projectId}
                    href={`/projects/${grant.projectId}/team`}
                    className="text-xs text-blue-600"
                  >
                    {normalizeText(grant.role)} ·{" "}
                    {formatLabel(grant.nextAction)} → Project team
                  </Link>
                ))}
                {state.offboarding.nextOffset !== null && (
                  <Button
                    variant="secondary"
                    onClick={() =>
                      void dispatch(
                        loadUserOffboarding({
                          userId: user.id,
                          offset: state.offboarding?.nextOffset ?? 0,
                        }),
                      )
                    }
                  >
                    More offboarding records
                  </Button>
                )}
              </>
            ) : (
              <p role="status">Loading offboarding responsibilities…</p>
            )}
            {state.error && (
              <p role="alert" className="text-red-700">
                {userMessage(
                  state.error,
                  "We couldn’t complete that just now. Please try again.",
                )}
              </p>
            )}
            <Button
              variant={user.disabledAt ? "secondary" : "danger"}
              disabled={state.saving || !state.offboarding}
              onClick={async () => {
                try {
                  await dispatch(
                    setUserDisabled({
                      userId: user.id,
                      disabled: !user.disabledAt,
                    }),
                  ).unwrap();
                  setSelected(undefined);
                } catch {
                  /* Current offboarding policy remains authoritative. */
                }
              }}
            >
              {user.disabledAt ? "Enable account" : "Disable account"}
            </Button>
          </div>
        )}
      </Modal>
    </>
  );
}
