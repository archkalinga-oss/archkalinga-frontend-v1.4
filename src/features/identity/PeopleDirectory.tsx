"use client";
import { userMessage } from "@/shared/lib/user-message";

import { useEffect, useState } from "react";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { Button } from "@/shared/ui/button";
import { Input } from "@/shared/ui/input";
import { PageHeading } from "@/shared/components/page-heading";
import { discoverPeople } from "./userManagementThunks";
export function PeopleDirectory() {
  const dispatch = useAppDispatch();
  const workspaceId = useAppSelector((s) => s.projects.workspaceId);
  const state = useAppSelector((s) => s.users);
  const [search, setSearch] = useState("");
  useEffect(() => {
    if (workspaceId) {
      const pending = dispatch(discoverPeople({ workspaceId, search: "" }));
      return () => pending.abort();
    }
  }, [dispatch, workspaceId, state.version]);
  return (
    <>
      <PageHeading
        title="People"
        description="Discover people who opted into your workspace directory."
      />
      <form
        className="mb-5 flex gap-3"
        onSubmit={(e) => {
          e.preventDefault();
          void dispatch(discoverPeople({ workspaceId, search }));
        }}
      >
        <Input
          aria-label="Find people"
          placeholder="Search by name or profession…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <Button type="submit" disabled={!workspaceId || state.loading}>
          Search
        </Button>
      </form>
      {!workspaceId && (
        <p className="text-sm text-slate-500">Choose a workspace first.</p>
      )}
      {state.error && (
        <p role="alert" className="text-red-700">
          {userMessage(
            state.error,
            "We couldn’t complete that just now. Please try again.",
          )}
        </p>
      )}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {state.people.map((person) => (
          <article
            key={person.id}
            className="rounded-xl border border-slate-200 bg-white p-5"
          >
            <h2 className="m-0 text-sm font-semibold">{person.displayName}</h2>
            <p className="text-xs text-blue-600">
              {[person.profession, person.specialty]
                .filter(Boolean)
                .join(" · ")}
            </p>
            <p className="text-xs text-slate-500">{person.bio}</p>
          </article>
        ))}
      </div>
      {state.loading && <p>Loading directory…</p>}
      {state.people.length > 0 && state.people.length % 50 === 0 && (
        <Button
          onClick={() =>
            void dispatch(
              discoverPeople({
                workspaceId,
                search,
                offset: state.people.length,
              }),
            )
          }
        >
          More people
        </Button>
      )}
    </>
  );
}
