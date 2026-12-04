"use client";
import { decodeDisplayText } from "@/shared/lib/normalize-text";

import { userMessage } from "@/shared/lib/user-message";
import { Button } from "@/shared/ui/button";

import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { ArrowUpRight, FolderOpen, Plus } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import {
  loadWorkspaceProjects,
  loadWorkspaces,
} from "../thunks/project-thunks";
import { WorkspaceOrProjectCreationDialog } from "./workspace-or-project-creation-dialog";
export function ProjectList() {
  const [creating, setCreating] = useState(false);
  const state = useAppSelector((s) => s.projects);
  const dispatch = useAppDispatch();
  return (
    <>
      <div className="eyebrow [font-size:10px] [letter-spacing:1.4px] font-semibold [color:#8b93a1] [text-transform:uppercase]">
        YOUR WORKSPACE
      </div>
      <div className="page-heading flex justify-between items-center [gap:18px] [margin-bottom:26px] [&_p]:[margin-bottom:0] [@media(max-width:760px)]:[align-items:flex-start]">
        <div>
          <h1>Projects</h1>
          <p className="muted [color:var(--muted)]">
            A clear view of your projects. A shared place to move work forward.
          </p>
        </div>
        <div className="actions flex [gap:8px] flex-wrap [margin-top:15px]">
          <Button
            type="button"
            className="primary [background:var(--navy)] [color:white] [border-color:var(--navy)]"
            onClick={() => setCreating(true)}
          >
            {state.workspaceId ? "New project" : "New workspace"}
          </Button>
          <Button
            type="button"
            variant="secondary"
            onClick={() => {
              if (state.workspaceId)
                void dispatch(loadWorkspaceProjects(state.workspaceId));
              else void dispatch(loadWorkspaces());
            }}
          >
            Refresh
          </Button>
        </div>
      </div>
      <div className="section-tabs flex [gap:25px] [border-bottom:1px_solid_var(--border)] [margin-bottom:24px] [color:#7b8494] [&_>_*]:[padding:12px_0] [&_.selected]:[border-bottom:2px_solid_var(--blue)] [&_.selected]:[color:var(--blue)] [&_b]:[background:#eef1f6] [&_b]:[border-radius:4px] [&_b]:[padding:2px_5px] [&_b]:[font-size:10px]">
        <span className="selected">
          All projects <b>{state.projects.length}</b>
        </span>
      </div>
      {state.error && (
        <p
          className="error [padding:12px_15px] [background:#fff0ef] [color:#a33e3b] [border:1px_solid_#f5d8d5] [border-radius:7px] [overflow-wrap:anywhere]"
          role="alert"
        >
          {userMessage(
            state.error,
            "We couldn’t load the latest project information. Please try again.",
          )}
        </p>
      )}
      {state.loading ? (
        <div className="empty-state [border:1px_dashed_#dce2eb] [border-radius:10px] [background:#ffffff80] text-center [padding:65px_24px] [color:var(--muted)] [grid-column:1/-1] [&_svg]:[margin:auto] [&_svg]:[color:#8fa2bd] [&_h2]:[color:var(--ink)]">
          Loading your projects…
        </div>
      ) : !state.workspaceId ? (
        <div className="empty-state [border:1px_dashed_#dce2eb] [border-radius:10px] [background:#ffffff80] text-center [padding:65px_24px] [color:var(--muted)] [grid-column:1/-1] [&_svg]:[margin:auto] [&_svg]:[color:#8fa2bd] [&_h2]:[color:var(--ink)]">
          <FolderOpen />
          <h2>Choose your workspace</h2>
          <p>Select a workspace in the sidebar to find your projects.</p>
          {!state.workspaces.length && (
            <p>Create a workspace to bring your projects and team together.</p>
          )}
        </div>
      ) : (
        <div className="project-grid grid [grid-template-columns:repeat(3,_minmax(0,_1fr))] [gap:20px] [@media(min-width:1500px)]:[grid-template-columns:repeat(4,_minmax(0,_1fr))] [@media(max-width:1100px)]:[grid-template-columns:repeat(2,_minmax(0,_1fr))] [@media(max-width:760px)]:[grid-template-columns:1fr]">
          {state.projects.map(({ project: p }) => (
            <Link
              className="project-card [border:1px_solid_var(--border)] bg-white [border-radius:var(--radius)] [padding:24px] [transition:box-shadow_0.2s] [&:hover]:[box-shadow:0_8px_25px_#2632470a] [&:hover]:[border-color:#ced8e6] [&_h2]:[font-size:15px] [&_h2]:[margin:20px_0_7px] [&_p]:[color:var(--muted)] [&_p]:[font-size:12px] [&_p]:[min-height:38px] [&_footer]:[border-top:1px_solid_#f0f1f4] [&_footer]:[margin-top:25px] [&_footer]:[padding-top:16px] [&_footer]:flex [&_footer]:justify-between [&_footer]:[gap:15px] [&_footer]:[color:#858f9f] [&_footer]:[font-size:10px]"
              key={p.id}
              href={`/projects/${p.id}`}
            >
              <div className="card-top flex justify-between items-center [color:#8d97a7]">
                <span className="project-symbol [background:#edf3fc] [color:#557aaf] [border-radius:9px] [width:42px] [height:42px] grid [place-items:center]">
                  <FolderOpen size={21} />
                </span>
                <ArrowUpRight size={17} />
              </div>
              <h2>{decodeDisplayText(p.name)}</h2>
              <p>
                {decodeDisplayText(p.description || "No description added.")}
              </p>
              <footer>
                <span className="badge [font-size:10px] inline-flex items-center [padding:4px_8px] [border-radius:5px] [background:#edf2f8] [color:#52637e] [white-space:nowrap] [&.DONE]:[background:#edf6ef] [&.DONE]:[color:#3d8d58] [&.IN_REVIEW]:[background:#fff5e1] [&.IN_REVIEW]:[color:#9b762d] [&.IN_PROGRESS]:[background:#edf2fe] [&.IN_PROGRESS]:[color:#466eaf]">
                  {p.archivedAt ? "Archived" : "Active project"}
                </span>
                <span>
                  {decodeDisplayText(
                    p.requiredFinishDate
                      ? `Due ${p.requiredFinishDate}`
                      : "Open project",
                  )}{" "}
                  →
                </span>
              </footer>
            </Link>
          ))}
          {!state.projects.length && !state.error && (
            <div className="empty-state [border:1px_dashed_#dce2eb] [border-radius:10px] [background:#ffffff80] text-center [padding:65px_24px] [color:var(--muted)] [grid-column:1/-1] [&_svg]:[margin:auto] [&_svg]:[color:#8fa2bd] [&_h2]:[color:var(--ink)]">
              <Plus />
              <h2>No projects yet</h2>
              <p>No accessible projects were returned for this workspace.</p>
            </div>
          )}
        </div>
      )}
      {creating && (
        <WorkspaceOrProjectCreationDialog
          target={{ kind: "project", workspaceId: state.workspaceId }}
          onClose={() => setCreating(false)}
        />
      )}
    </>
  );
}
