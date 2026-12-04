"use client";
import { decodeDisplayText, normalizeText } from "@/shared/lib/normalize-text";

import { successMessage, userMessage } from "@/shared/lib/user-message";
import { ActionMenu, ActionMenuItem } from "@/shared/ui/action-menu";
import { Avatar, AvatarFallback } from "@/shared/ui/avatar";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/shared/ui/tabs";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import {
  Check,
  Mail,
  Monitor,
  ShieldCheck,
  UserRound,
  Users,
} from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { clearIdentityFeedback } from "../slices/identity-slice";
import { AccountDevices } from "./account-devices";
import { AccountProfile, accountInitials } from "./account-profile";
import { SecuritySettings } from "./security-settings";
const sections = [
  { id: "profile", label: "Profile", icon: UserRound },
  { id: "security", label: "Security", icon: ShieldCheck },
  { id: "devices", label: "Devices", icon: Monitor },
];
export function AccountPage() {
  const dispatch = useAppDispatch();
  const router = useRouter();
  const search = useSearchParams();
  const state = useAppSelector((s) => s.identity);
  const section = sections.some((item) => item.id === search.get("section"))
    ? search.get("section")!
    : "profile";
  const profile = state.profile;
  if (!profile) return <p role="status">Loading your account…</p>;
  return (
    <div className="account-page">
      <header className="account-page-heading">
        <div>
          <p className="account-eyebrow">Personal settings</p>
          <h1>My account</h1>
          <p>Your profile, sign-in preferences and connected devices.</p>
        </div>
        <ActionMenu label="More account links" compact>
          <ActionMenuItem onClick={() => router.push("/people")}>
            People directory
          </ActionMenuItem>
          <ActionMenuItem onClick={() => router.push("/invitations")}>
            Invitations
          </ActionMenuItem>
          <ActionMenuItem onClick={() => router.push("/admin/users")}>
            User administration
          </ActionMenuItem>
        </ActionMenu>
      </header>
      <section className="account-identity" aria-label="Your account">
        <Avatar className="size-16 sm:size-18">
          <AvatarFallback className="text-xl">
            {accountInitials(profile.displayName)}
          </AvatarFallback>
        </Avatar>
        <div className="min-w-0 flex-1">
          <h2>{decodeDisplayText(profile.displayName)}</h2>
          <p>
            <Mail size={13} aria-hidden="true" />
            <span>{decodeDisplayText(profile.email)}</span>
            {profile.emailVerifiedAt && (
              <span className="account-badge is-verified">
                <Check size={11} /> Verified
              </span>
            )}
          </p>
        </div>
        <span className="account-identity-note">
          <Users size={15} /> Personal profile
        </span>
      </section>
      <Tabs
        value={section}
        onValueChange={(value) => {
          dispatch(clearIdentityFeedback());
          router.replace(`/account?section=${value}`, { scroll: false });
        }}
      >
        <TabsList className="account-tabs" aria-label="Account sections">
          {sections.map(({ id, label, icon: Icon }) => (
            <TabsTrigger key={id} value={id} disabled={state.saving}>
              <Icon size={16} />
              {normalizeText(label)}
            </TabsTrigger>
          ))}
        </TabsList>
        {state.error && (
          <p role="alert" className="auth-error mb-5">
            {userMessage(
              state.error,
              "We couldn’t save this change. Please try again.",
            )}
          </p>
        )}
        {state.notice && (
          <p role="status" className="auth-notice mb-5">
            {successMessage(state.notice)}
          </p>
        )}
        <TabsContent value="profile" keepMounted>
          <AccountProfile key={profile.id} profile={profile} />
        </TabsContent>
        <TabsContent value="security">
          <SecuritySettings />
        </TabsContent>
        <TabsContent value="devices" keepMounted>
          <AccountDevices active={section === "devices"} />
        </TabsContent>
      </Tabs>
      <p className="account-page-footer">
        <ShieldCheck size={13} /> Your personal settings apply across your
        workspaces.
      </p>
    </div>
  );
}
