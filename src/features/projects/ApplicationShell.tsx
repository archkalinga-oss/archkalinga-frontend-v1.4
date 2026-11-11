"use client";
import { canLeaveTaskForm } from "@/shared/lib/unsaved-navigation";
import { Button } from "@/shared/ui/button";
import { SelectField } from "@/shared/ui/select-field";
import { userMessage } from "@/shared/lib/user-message";
import { useCallback, useEffect, useRef, useState } from "react";
import { NotificationsMenu } from "@/features/collaboration/NotificationsMenu";
import { SearchLauncher } from "@/features/collaboration/SearchLauncher";
import { WorkspaceGate } from "./WorkspaceGate";
import { ProjectSidebar } from "./ProjectSidebar";
import { CreateProjectDialog } from "./CreateProjectDialog";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  FolderKanban,
  Layers,
  LogOut,
  Menu,
  ChevronRight,
  X,
  Bell,
  Settings,
} from "lucide-react";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { restoreSession, signOut } from "@/features/identity/identityThunks";
import { LoginForm } from "@/features/identity/LoginForm";
import {
  loadWorkspaces,
  loadWorkspaceProjects,
  loadProject,
} from "./projectThunks";
import { changeWorkspace, changeProject } from "@/store/events";
export function ApplicationShell({ children }: { children: React.ReactNode }) {
  const dispatch = useAppDispatch();
  const pathname = usePathname();
  const router = useRouter();
  const session = useAppSelector((s) => s.identity);
  const profileId = session.profile?.id;
  const projects = useAppSelector((s) => s.projects);
  const [creatingWorkspace, setCreatingWorkspace] = useState(false);
  const [mobile, setMobile] = useState(false);
  const closeMobile = useCallback(() => setMobile(false), []);
  const sidebar = useRef<HTMLElement>(null);
  const menuButton = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!mobile) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const trigger = menuButton.current;
    const panel = sidebar.current;
    const focusTimer = window.setTimeout(() => {
      panel?.querySelector<HTMLElement>("a[href],button")?.focus();
    }, 220);
    const keyboard = (event: KeyboardEvent) => {
      if (
        event.defaultPrevented ||
        document.querySelector('[role="listbox"], [role="menu"]')
      )
        return;
      if (event.key === "Escape") setMobile(false);
      if (event.key !== "Tab") return;
      const items = panel?.querySelectorAll<HTMLElement>(
        "a[href],button:not([disabled])",
      );
      if (!items?.length) return;
      const first = items[0],
        last = items[items.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", keyboard);
    return () => {
      window.clearTimeout(focusTimer);
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", keyboard);
      trigger?.focus();
    };
  }, [mobile]);
  const projectId = /^\/projects\/([^/]+)/.exec(pathname)?.[1];
  useEffect(() => {
    if (session.status === "idle") void dispatch(restoreSession());
  }, [dispatch, session.status]);
  useEffect(() => {
    if (profileId) {
      const request = dispatch(loadWorkspaces());
      return () => request.abort();
    }
  }, [dispatch, profileId]);
  useEffect(() => {
    if (projects.workspaceId) {
      const request = dispatch(loadWorkspaceProjects(projects.workspaceId));
      return () => request.abort();
    }
  }, [dispatch, projects.workspaceId]);
  useEffect(() => {
    if (projectId && profileId) {
      dispatch(changeProject(projectId));
      const request = dispatch(loadProject(projectId));
      return () => request.abort();
    }
  }, [dispatch, projectId, profileId]);
  const openingProject = Boolean(projectId && !projects.projectLoadFailed);
  const firstWorkspaceId = projects.workspaces[0]?.workspace.id;
  useEffect(() => {
    if (
      projects.workspaceId ||
      openingProject ||
      projects.workspaceStatus !== "ready" ||
      !firstWorkspaceId
    )
      return;
    dispatch(changeWorkspace(firstWorkspaceId));
    if (projectId) router.replace("/");
  }, [
    dispatch,
    firstWorkspaceId,
    openingProject,
    projectId,
    projects.workspaceId,
    projects.workspaceStatus,
    router,
  ]);
  useEffect(() => {
    if (
      profileId &&
      projects.workspaceId &&
      ["/login", "/workspace-select", "/auth/otp"].includes(pathname)
    )
      router.replace("/");
  }, [pathname, profileId, projects.workspaceId, router]);
  if (
    [
      "/signup",
      "/verify",
      "/forgot-password",
      "/reset-password",
      "/auth/verify-email",
      "/auth/reset-password",
    ].includes(pathname)
  )
    return <>{children}</>;
  if (
    session.status === "idle" ||
    (session.status === "loading" && !session.profile && session.restoring)
  )
    return (
      <div className="boot [height:100dvh] flex flex-col items-center justify-center [color:var(--muted)]">
        <span className="brand-mark grid [place-items:center] [width:34px] [height:34px] [flex-shrink:0] [background:var(--navy)] [color:white] [border-radius:9px] [font-size:11px] font-bold [letter-spacing:-0.3px]">
          AK
        </span>
        <p>Opening your workspace…</p>
      </div>
    );
  if (session.status === "unavailable")
    return (
      <main className="mx-auto grid min-h-dvh max-w-lg content-center gap-4 p-6">
        <h1 className="text-2xl font-semibold">
          We couldn’t reopen your session
        </h1>
        <p role="alert">
          {userMessage(
            session.error,
            "The service is temporarily unavailable. Check your connection, then retry. You do not need to sign in again unless your session has expired.",
          )}
        </p>
        <Button onClick={() => void dispatch(restoreSession())}>
          Retry connection
        </Button>
      </main>
    );
  if (!session.profile) return <LoginForm />;
  if (pathname === "/reauth") return <>{children}</>;
  const invitationPage =
    pathname === "/invitations" || pathname.startsWith("/invite/");
  if (!projects.workspaceId && !invitationPage && pathname !== "/notifications")
    return (
      <WorkspaceGate
        openingProject={openingProject}
        onCreated={() => router.replace("/")}
      />
    );
  const profile = session.profile;
  const selectedProjectId = projectId ?? projects.projectId;
  const currentProjectName =
    (projects.current?.id === selectedProjectId
      ? projects.current?.name
      : undefined) ??
    projects.projects.find((p) => p.project.id === selectedProjectId)?.project
      .name ??
    "Project";
  const pageName = invitationPage
    ? "Invitations"
    : projectId
      ? pathname.includes("/tasks/")
        ? "Task details"
        : pathname.endsWith("/tasks")
          ? "Tasks"
          : pathname.endsWith("/team")
            ? "Team"
            : pathname.endsWith("/activity")
              ? "Activity"
              : pathname.endsWith("/settings")
                ? "Settings"
                : "Overview"
      : ((
          {
            "/": "Projects",
            "/dashboard": "Projects",
            "/search": "Search",
            "/notifications": "Inbox",
            "/settings/access": "Workspace settings",
            "/account": "Account",
            "/people": "People",
            "/invitations": "Invitations",
          } as Record<string, string>
        )[pathname] ?? "Account");
  const active = (href: string) =>
    pathname === href ||
    (href.endsWith("/tasks") && pathname.startsWith(`${href}/`));
  return (
    <div className="app-shell">
      {creatingWorkspace && (
        <CreateProjectDialog
          workspaceId=""
          onClose={() => setCreatingWorkspace(false)}
          onWorkspaceCreated={() => router.push("/")}
        />
      )}
      <a className="skip-link" href="#main">
        Skip to content
      </a>
      {mobile && (
        <Button
          type="button"
          variant="unstyled"
          className="navigation-backdrop"
          aria-label="Close navigation"
          onClick={() => setMobile(false)}
        />
      )}
      <aside
        ref={sidebar}
        className={`sidebar ${mobile ? "is-open" : ""}`}
        id="navigation-sidebar"
        role={mobile ? "dialog" : undefined}
        aria-modal={mobile || undefined}
        aria-label="Main navigation"
      >
        <div className="sidebar-brand">
          <Link href="/" className="brand" onClick={() => setMobile(false)}>
            <span className="brand-mark">AK</span>
            <strong>ArchKalinga</strong>
          </Link>
          <Button
            type="button"
            variant="unstyled"
            className="icon-button mobile-close"
            aria-label="Close navigation"
            onClick={() => setMobile(false)}
          >
            <X size={18} />
          </Button>
        </div>
        <label className="workspace-select">
          <span>
            <Layers size={15} /> Workspace
          </span>
          <SelectField
            aria-label="Current workspace"
            value={projects.workspaceId}
            onValueChange={(next) => {
              if (next === "__new__") {
                setMobile(false);
                setCreatingWorkspace(true);
                return;
              }
              if (!next || next === projects.workspaceId) return;
              if (!canLeaveTaskForm()) return;
              dispatch(changeWorkspace(next));
              setMobile(false);
              router.push("/");
            }}
            options={[
              { value: "", label: "Choose a workspace" },
              ...projects.workspaces.map(({ workspace }) => ({
                value: workspace.id,
                label: workspace.name,
              })),
              { value: "__new__", label: "＋ Create workspace" },
            ]}
          />
        </label>
        <div className="sidebar-scroll">
          <nav aria-label="Workspace">
            <SearchLauncher
              key={projects.workspaceId}
              workspaceId={projects.workspaceId}
              project={
                selectedProjectId
                  ? { id: selectedProjectId, name: currentProjectName }
                  : undefined
              }
              onOpen={closeMobile}
              mobileTrigger={menuButton}
            />
            {[
              ["/", "Projects", FolderKanban],
              ["/notifications", "Inbox", Bell],
              ["/settings/access", "Workspace settings", Settings],
            ].map(([href, label, Icon]) => {
              const Component = Icon as typeof FolderKanban;
              return (
                <Link
                  key={String(href)}
                  href={String(href)}
                  className={active(String(href)) ? "active" : ""}
                  aria-current={active(String(href)) ? "page" : undefined}
                  onClick={() => setMobile(false)}
                >
                  <Component size={18} />
                  <span>{String(label)}</span>
                </Link>
              );
            })}
          </nav>
          <ProjectSidebar
            selectedId={selectedProjectId}
            selectedName={currentProjectName}
            routeProjectId={projectId}
            onNavigate={closeMobile}
          />
        </div>
        <div className="sidebar-footer">
          <Button
            type="button"
            variant="unstyled"
            className="sidebar-signout"
            onClick={() => void dispatch(signOut())}
          >
            <LogOut size={17} />
            Sign out
          </Button>
          {session.error && (
            <p role="alert">
              {userMessage(
                session.error,
                "We couldn’t sign you out. Please try again.",
              )}
            </p>
          )}
        </div>
      </aside>
      <div className="app-body" inert={mobile || undefined}>
        <header className="topbar">
          <Button
            type="button"
            variant="unstyled"
            className="icon-button mobile-toggle"
            ref={menuButton}
            aria-label="Open navigation"
            aria-expanded={mobile}
            aria-controls="navigation-sidebar"
            onClick={() => setMobile(true)}
          >
            <Menu size={20} />
          </Button>
          <nav className="breadcrumbs" aria-label="Breadcrumb">
            <Link href={projectId ? `/projects/${projectId}` : "/"}>
              {projectId
                ? currentProjectName
                : (projects.workspaces.find(
                    (w) => w.workspace.id === projects.workspaceId,
                  )?.workspace.name ?? "Workspace")}
            </Link>
            <ChevronRight size={14} />
            <span aria-current="page">{pageName}</span>
          </nav>
          <div className="topbar-actions">
            <NotificationsMenu />
            <Link
              href="/account"
              className="account-avatar"
              aria-label="Your account"
              title={profile.displayName}
            >
              {profile.displayName
                .split(" ")
                .filter(Boolean)
                .slice(0, 2)
                .map((part) => part[0])
                .join("")
                .toUpperCase()}
            </Link>
          </div>
        </header>
        <main id="main" tabIndex={-1} className="main-content">
          {projectId && projectId !== projects.projectId ? (
            <p role="status">Opening project…</p>
          ) : (
            children
          )}
        </main>
      </div>
    </div>
  );
}
