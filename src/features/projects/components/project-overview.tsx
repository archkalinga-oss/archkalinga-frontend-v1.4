"use client";
import { userMessage } from "@/shared/lib/user-message";

import { useAppSelector } from "@/store/hooks";
import Link from "next/link";
import { ProjectSummary } from "./project-summary";
export function ProjectOverview({ projectId }: { projectId: string }) {
  const { current, error } = useAppSelector((s) => s.projects);
  return (
    <>
      <div className="eyebrow [font-size:10px] [letter-spacing:1.4px] font-semibold [color:#8b93a1] [text-transform:uppercase]">
        PROJECT OVERVIEW
      </div>
      {error && (
        <p
          role="alert"
          className="error [padding:12px_15px] [background:#fff0ef] [color:#a33e3b] [border:1px_solid_#f5d8d5] [border-radius:7px] [overflow-wrap:anywhere]"
        >
          {userMessage(
            error,
            "We couldn’t load the latest project information. Please try again.",
          )}
        </p>
      )}
      <h1>{current?.name ?? "Project workspace"}</h1>
      <p className="muted [color:var(--muted)]">
        {current?.description ||
          "Keep your team aligned, from the first plan to final review."}
      </p>
      <ProjectSummary projectId={projectId} />
      <div className="overview-grid grid [grid-template-columns:1fr_1fr] [gap:20px] [margin-top:32px] [@media(max-width:760px)]:[grid-template-columns:1fr]">
        <Link
          href={`/projects/${projectId}/tasks`}
          className="project-card [border:1px_solid_var(--border)] bg-white [border-radius:var(--radius)] [padding:24px] [transition:box-shadow_0.2s] [&:hover]:[box-shadow:0_8px_25px_#2632470a] [&:hover]:[border-color:#ced8e6] [&_h2]:[font-size:15px] [&_h2]:[margin:20px_0_7px] [&_p]:[color:var(--muted)] [&_p]:[font-size:12px] [&_p]:[min-height:38px] [&_footer]:[border-top:1px_solid_#f0f1f4] [&_footer]:[margin-top:25px] [&_footer]:[padding-top:16px] [&_footer]:flex [&_footer]:justify-between [&_footer]:[gap:15px] [&_footer]:[color:#858f9f] [&_footer]:[font-size:10px]"
        >
          <h2>Tasks & checklists</h2>
          <p>Plan the work, see the details and move through review.</p>
          <footer>Open task workspace →</footer>
        </Link>
        <Link
          href={`/projects/${projectId}/team`}
          className="project-card [border:1px_solid_var(--border)] bg-white [border-radius:var(--radius)] [padding:24px] [transition:box-shadow_0.2s] [&:hover]:[box-shadow:0_8px_25px_#2632470a] [&:hover]:[border-color:#ced8e6] [&_h2]:[font-size:15px] [&_h2]:[margin:20px_0_7px] [&_p]:[color:var(--muted)] [&_p]:[font-size:12px] [&_p]:[min-height:38px] [&_footer]:[border-top:1px_solid_#f0f1f4] [&_footer]:[margin-top:25px] [&_footer]:[padding-top:16px] [&_footer]:flex [&_footer]:justify-between [&_footer]:[gap:15px] [&_footer]:[color:#858f9f] [&_footer]:[font-size:10px]"
        >
          <h2>Project team</h2>
          <p>Find the people and responsibilities behind your project.</p>
          <footer>View team →</footer>
        </Link>
      </div>
    </>
  );
}
