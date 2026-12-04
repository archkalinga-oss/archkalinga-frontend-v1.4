"use client";
import { decodeDisplayText } from "@/shared/lib/normalize-text";

import type { components } from "@/shared/api/schema";
import { Avatar, AvatarFallback } from "@/shared/ui/avatar";
import { Button } from "@/shared/ui/button";
import { Checkbox } from "@/shared/ui/checkbox";
import { Input } from "@/shared/ui/input";
import { Textarea } from "@/shared/ui/textarea";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { Check, Eye, UserRound } from "lucide-react";
import { useState } from "react";
import { updateProfile } from "../thunks/identity-thunks";

type Profile = components["schemas"]["ProfileController_me"];
export const accountInitials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase() || "AK";
export function AccountProfile({ profile }: { profile: Profile }) {
  const dispatch = useAppDispatch();
  const saving = useAppSelector((s) => s.identity.saving);
  const [name, setName] = useState(profile.displayName);
  const [profession, setProfession] = useState(profile.profession ?? "");
  const [bio, setBio] = useState(profile.bio ?? "");
  const [discovery, setDiscovery] = useState(profile.discoveryEnabled);
  const dirty =
    name !== profile.displayName ||
    profession !== (profile.profession ?? "") ||
    bio !== (profile.bio ?? "") ||
    discovery !== profile.discoveryEnabled;
  function reset(value = profile) {
    setName(value.displayName);
    setProfession(value.profession ?? "");
    setBio(value.bio ?? "");
    setDiscovery(value.discoveryEnabled);
  }
  return (
    <div className="account-profile-grid">
      <form
        className="account-card"
        onSubmit={async (event) => {
          event.preventDefault();
          if (!dirty || saving) return;
          try {
            const saved = await dispatch(
              updateProfile({
                displayName: name,
                profession,
                bio,
                discoveryEnabled: discovery,
              }),
            ).unwrap();
            reset(saved);
          } catch {
            /* Preserve the draft and page feedback. */
          }
        }}
      >
        <header className="account-card-heading">
          <span className="account-icon">
            <UserRound size={19} />
          </span>
          <div>
            <h2>Personal details</h2>
            <p>How you appear to the people you work with.</p>
          </div>
        </header>
        <fieldset className="account-fields" disabled={saving}>
          <div className="account-field-pair">
            <label>
              Display name
              <Input
                required
                maxLength={120}
                autoComplete="name"
                value={name}
                onChange={(event) => setName(event.target.value)}
              />
            </label>
            <label>
              Profession <span className="account-optional">Optional</span>
              <Input
                maxLength={120}
                autoComplete="organization-title"
                placeholder="e.g. Architect"
                value={profession}
                onChange={(event) => setProfession(event.target.value)}
              />
            </label>
          </div>
          <label>
            About you <span className="account-optional">Optional</span>
            <Textarea
              aria-label="About you"
              maxLength={2000}
              rows={5}
              placeholder="Tell your team a little about your work."
              value={bio}
              onChange={(event) => setBio(event.target.value)}
            />
          </label>
          <p className="account-field-hint">
            A short introduction for your profile.{" "}
            <span>{bio.length} / 2,000</span>
          </p>
          <div className="account-visibility">
            <Eye size={18} aria-hidden="true" />
            <div>
              <label className="account-checkbox-label">
                <Checkbox checked={discovery} onCheckedChange={setDiscovery} />
                Make my profile discoverable
              </label>
              <p>
                Allow participating workspaces to find your profile in people
                search.
              </p>
            </div>
          </div>
        </fieldset>
        <footer className="account-card-footer">
          <span className="account-save-status">
            {dirty ? (
              "You have unsaved changes"
            ) : (
              <>
                <Check size={14} /> All changes saved
              </>
            )}
          </span>
          <div className="flex flex-wrap gap-2">
            {dirty && (
              <Button
                type="button"
                variant="ghost"
                disabled={saving}
                onClick={() => reset()}
              >
                Discard changes
              </Button>
            )}
            <Button type="submit" disabled={saving || !dirty || !name.trim()}>
              {saving ? "Saving…" : "Save changes"}
            </Button>
          </div>
        </footer>
      </form>
      <aside
        className="account-card account-preview"
        aria-label="Profile preview"
      >
        <p className="account-eyebrow">Profile preview</p>
        <Avatar className="size-16">
          <AvatarFallback className="text-lg">
            {accountInitials(name)}
          </AvatarFallback>
        </Avatar>
        <h2>{decodeDisplayText(name.trim() || "Your name")}</h2>
        <p className="account-preview-profession">
          {decodeDisplayText(profession.trim() || "Your profession")}
        </p>
        {bio.trim() && (
          <p className="account-preview-bio">{decodeDisplayText(bio)}</p>
        )}
        <div className="account-preview-status">
          <span
            className={`account-status-dot ${discovery ? "is-enabled" : ""}`}
          />
          {discovery ? "Discoverable profile" : "Discovery is off"}
        </div>
      </aside>
    </div>
  );
}
