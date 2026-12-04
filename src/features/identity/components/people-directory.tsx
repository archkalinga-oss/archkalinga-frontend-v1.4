"use client";
import { decodeDisplayText } from "@/shared/lib/normalize-text";

import { isPeopleQueryValid } from "@/shared/lib/people-search";
import { userMessage } from "@/shared/lib/user-message";
import Link from "next/link";

import { PageHeading } from "@/shared/components/page-heading";
import { Button } from "@/shared/ui/button";
import { Input } from "@/shared/ui/input";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { useEffect, useState } from "react";
import { discoverPeople } from "../thunks/user-management-thunks";
export function PeopleDirectory() {
  const dispatch = useAppDispatch();
  const workspaceId = useAppSelector((s) => s.projects.workspaceId);
  const state = useAppSelector((s) => s.users);
  const [search, setSearch] = useState("");
  const [submitted, setSubmitted] = useState("");
  const [attempt, setAttempt] = useState(0);
  const validQuery = isPeopleQueryValid(search);
  const current = validQuery && submitted === search.trim();
  useEffect(() => {
    if (workspaceId && isPeopleQueryValid(submitted)) {
      const pending = dispatch(
        discoverPeople({ workspaceId, search: submitted }),
      );
      return () => pending.abort();
    }
  }, [dispatch, workspaceId, submitted, attempt, state.version]);
  return (
    <>
      <PageHeading
        title="People"
        description="Search app-wide public profiles through your participating workspace."
      />
      <form
        className="mb-5 flex gap-3"
        onSubmit={(e) => {
          e.preventDefault();
          if (validQuery) {
            setSubmitted(search.trim());
            setAttempt((n) => n + 1);
          }
        }}
      >
        <Input
          aria-label="Find people"
          type="search"
          maxLength={80}
          placeholder="Search public profiles by name…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <Button
          type="submit"
          disabled={!workspaceId || !validQuery || state.loading}
        >
          Search
        </Button>
      </form>
      {!workspaceId && (
        <p className="text-sm text-slate-500">Choose a workspace first.</p>
      )}
      {!validQuery && (
        <p role="status">
          Enter at least two characters to search public profiles.
        </p>
      )}
      {current && state.error && (
        <p role="alert" className="text-red-700">
          {userMessage(
            state.error,
            "We couldn’t complete that just now. Please try again.",
          )}{" "}
          <Link href="/settings/access">Workspace discovery settings</Link>
        </p>
      )}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {current &&
          !state.loading &&
          !state.error &&
          state.people.map((person) => (
            <article
              key={person.id}
              className="rounded-xl border border-slate-200 bg-white p-5"
            >
              <h2 className="m-0 text-sm font-semibold">
                {decodeDisplayText(person.displayName)}
              </h2>
              <p className="text-xs text-blue-600">
                {decodeDisplayText(
                  [person.profession, person.specialty]
                    .filter(Boolean)
                    .join(" · "),
                )}
              </p>
              <p className="text-xs text-slate-500">
                {decodeDisplayText(person.bio)}
              </p>
            </article>
          ))}
      </div>
      {current && state.loading && (
        <p role="status">Searching public profiles…</p>
      )}
      {current && !state.loading && !state.error && !state.people.length && (
        <p role="status">No matching public profiles.</p>
      )}
      {current &&
        !state.error &&
        state.people.length > 0 &&
        state.people.length % 50 === 0 && (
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
