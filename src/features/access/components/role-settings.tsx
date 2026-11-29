"use client";
import { LockKeyhole, ShieldCheck } from "lucide-react";
import { Button } from "@/shared/ui/button";
import { Checkbox } from "@/shared/ui/checkbox";
import { Input } from "@/shared/ui/input";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { useState } from "react";
import {
  type AccessScope,
  type Permission,
  type ScopeDetail,
} from "../api/access-api";
import { permissionCatalog } from "../enums/permissions";
import { createRole, deleteRole, updateRole } from "../thunks/access-thunks";
export function RoleSettings({
  scope,
  detail,
}: {
  scope: AccessScope;
  detail: ScopeDetail;
}) {
  const dispatch = useAppDispatch();
  const saving = useAppSelector((s) => s.access.saving);
  const [editing, setEditing] = useState<string>();
  const [name, setName] = useState("");
  const [permissions, setPermissions] = useState<Permission[]>([]);
  const selected = detail.roles.find((role) => role.id === editing);
  return (
    <div className="grid items-start gap-5 lg:grid-cols-[1fr_1fr]">
      <section className="access-role-list divide-y rounded-xl border border-slate-200 bg-white">
        <header className="p-5">
          <h2 className="m-0 text-sm font-semibold">
            Available roles{" "}
            <span className="access-count">{detail.roles.length}</span>
          </h2>
          <p className="mt-1 text-xs text-slate-500">
            System roles and custom access for your team.
          </p>
        </header>
        {detail.roles.map((role) => (
          <article
            key={role.id}
            className="flex items-center justify-between gap-3 p-4"
          >
            <div className="flex items-center gap-3">
              <span className="access-role-icon">
                {role.protected ? (
                  <LockKeyhole size={17} />
                ) : (
                  <ShieldCheck size={17} />
                )}
              </span>
              <div>
                <h3 className="m-0 text-sm">{role.name}</h3>
                <p className="mt-1 text-xs text-slate-400">
                  {role.protected ? "Protected system role" : "Custom role"}
                </p>
              </div>
            </div>
            <div className="flex gap-1">
              {!role.protected && (
                <>
                  <Button
                    variant="ghost"
                    disabled={role.protected}
                    onClick={() => {
                      setEditing(role.id);
                      setName(role.name);
                      setPermissions(
                        permissionCatalog.filter(
                          (p) =>
                            Array.isArray(role.permissions) &&
                            role.permissions.includes(p),
                        ),
                      );
                    }}
                  >
                    Edit
                  </Button>
                  <Button
                    variant="danger"
                    disabled={role.protected || saving}
                    onClick={() =>
                      void dispatch(
                        deleteRole({
                          scope,
                          roleId: role.id,
                          expectedRevision: role.revision,
                        }),
                      )
                    }
                  >
                    Delete
                  </Button>
                </>
              )}
            </div>
          </article>
        ))}
      </section>
      <form
        className="grid content-start gap-4 rounded-xl border border-slate-200 bg-white p-5"
        onSubmit={async (e) => {
          e.preventDefault();
          try {
            if (selected)
              await dispatch(
                updateRole({
                  scope,
                  roleId: selected.id,
                  name,
                  permissions,
                  expectedRevision: selected.revision,
                }),
              ).unwrap();
            else
              await dispatch(createRole({ scope, name, permissions })).unwrap();
            setEditing(undefined);
            setName("");
            setPermissions([]);
          } catch {
            /* Keep role definition after failure. */
          }
        }}
      >
        <h2 className="m-0 text-base">
          {selected ? "Edit role" : "Create role"}
        </h2>
        <p className="-mt-2 text-xs leading-5 text-slate-500">
          Give this role a name, then choose the access it needs.
        </p>
        <label className="grid gap-2 text-xs">
          Role name
          <Input
            placeholder="e.g. Project coordinator"
            required
            maxLength={120}
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
        </label>
        <fieldset className="grid gap-2">
          <legend className="mb-2 text-xs text-slate-500">Permissions</legend>
          {permissionCatalog.map((permission) => (
            <label
              key={permission}
              className="access-permission flex items-center gap-3 text-xs"
            >
              <Checkbox
                checked={permissions.includes(permission)}
                onCheckedChange={(checked) =>
                  setPermissions(
                    checked
                      ? [...permissions, permission]
                      : permissions.filter((p) => p !== permission),
                  )
                }
              />
              {permission
                .replaceAll("_", " ")
                .split(".")
                .reverse()
                .join(" ")
                .replace(/^./, (letter) => letter.toUpperCase())}
            </label>
          ))}
        </fieldset>
        <div className="flex gap-2">
          <Button type="submit" disabled={saving}>
            {selected ? "Save role" : "Create role"}
          </Button>
          {selected && (
            <Button
              type="button"
              variant="ghost"
              onClick={() => {
                setEditing(undefined);
                setName("");
                setPermissions([]);
              }}
            >
              Cancel editing
            </Button>
          )}
        </div>
      </form>
    </div>
  );
}
