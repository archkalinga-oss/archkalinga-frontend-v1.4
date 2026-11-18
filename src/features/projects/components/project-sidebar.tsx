"use client";
import { canLeaveTaskForm } from "@/shared/lib/unsaved-navigation";

import { Button } from "@/shared/ui/button";
import { SelectField } from "@/shared/ui/select-field";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import {
  Activity,
  FileText,
  GitPullRequest,
  Info,
  ListTodo,
  Settings,
  Users,
} from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { loadWorkspaceProjects } from "../thunks/project-thunks";

const sections = [
  { suffix: "", label: "Dashboard", Icon: Info },
  { suffix: "/tasks", label: "Information", Icon: ListTodo },
  { suffix: "/documents", label: "Documents", Icon: FileText },
  {
    suffix: "/change-requests",
    label: "Change requests",
    Icon: GitPullRequest,
  },
  { suffix: "/team", label: "Team", Icon: Users, hidden: true },
  { suffix: "/activity", label: "Activity", Icon: Activity, hidden: true },
  { suffix: "/settings", label: "Settings", Icon: Settings, hidden: true },
];

export function ProjectSidebar({
  selectedId,
  selectedName,
  routeProjectId,
  onNavigate,
}: {
  selectedId: string;
  selectedName: string;
  routeProjectId?: string;
  onNavigate: () => void;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const dispatch = useAppDispatch();
  const { workspaceId, projects, projectListStatus } = useAppSelector(
    (state) => state.projects,
  );
  const options = projects.map(({ project }) => ({
    value: project.id,
    label: project.name,
  }));
  if (selectedId && !options.some((option) => option.value === selectedId))
    options.unshift({ value: selectedId, label: selectedName });

  function switchProject(id: string) {
    if (!id || !canLeaveTaskForm()) return;
    const section =
      sections.find(
        ({ suffix }) => pathname === `/projects/${routeProjectId}${suffix}`,
      )?.suffix ?? "";
    const view =
      section === "/tasks"
        ? new URLSearchParams(window.location.search).get("view")
        : null;
    const query = view ? `?${new URLSearchParams({ view })}` : "";
    onNavigate();
    router.push(`/projects/${id}${section}${query}`);
  }

  return (
    <section className="sidebar-project" aria-label="Project navigation">
      <label className="project-select">
        <span className="nav-caption">Project</span>
        <SelectField
          aria-label="Current project"
          value={selectedId}
          disabled={!workspaceId}
          onValueChange={switchProject}
          options={[
            {
              value: "",
              label:
                projectListStatus === "loading"
                  ? "Loading projects…"
                  : "Choose a project",
              disabled: true,
            },
            ...options,
          ]}
        />
      </label>
      {projectListStatus === "failed" && (
        <Button
          variant="ghost"
          className="mx-2"
          onClick={() => void dispatch(loadWorkspaceProjects(workspaceId))}
        >
          Retry loading projects
        </Button>
      )}
      {projectListStatus === "ready" && !options.length && (
        <p className="mx-2 text-xs text-muted-foreground">
          No projects in this workspace yet.
        </p>
      )}
      {selectedId && (
        <nav aria-label="Current project views">
          {sections
            .filter(({ hidden }) => !hidden)
            .map(({ suffix, label, Icon }) => {
              const href = `/projects/${selectedId}${suffix}`;
              const active =
                pathname === href ||
                (suffix !== "" && pathname.startsWith(`${href}/`));
              return (
                <Link
                  key={suffix}
                  href={href}
                  onClick={onNavigate}
                  className={active ? "active" : ""}
                  aria-current={active ? "page" : undefined}
                >
                  <Icon size={18} aria-hidden="true" />
                  <span>{label}</span>
                </Link>
              );
            })}
        </nav>
      )}
    </section>
  );
}
