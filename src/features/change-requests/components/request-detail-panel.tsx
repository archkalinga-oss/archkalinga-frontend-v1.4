"use client";
import { RichContent } from "@/shared/components/rich-content";
import { Button } from "@/shared/ui/button";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { loadRequestImpactMap } from "../thunks/request-thunks";
import { RequestActions } from "./request-actions";
import { RequestMessages } from "./request-messages";
const Graph = dynamic(
  () =>
    import("@/features/tasks/components/dependency-graph-canvas").then(
      (m) => m.DependencyGraphCanvas,
    ),
  { ssr: false, loading: () => <p>Loading impact graph…</p> },
);
export function RequestDetailPanel({ projectId }: { projectId: string }) {
  const dispatch = useAppDispatch();
  const router = useRouter();
  const state = useAppSelector((s) => s.requests);
  const detail = state.detail;
  const [tab, setTab] = useState("Overview");
  const requestId = detail?.id;
  useEffect(() => {
    if (tab === "Impact map" && requestId) {
      const pending = dispatch(loadRequestImpactMap({ projectId, requestId }));
      return () => pending.abort();
    }
  }, [dispatch, projectId, requestId, tab, state.version]);
  if (!detail) return <p role="status">Loading change request…</p>;
  return (
    <section className="mt-6 grid gap-5 rounded-xl border border-slate-200 bg-white p-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2 className="m-0 text-xl font-semibold">{detail.title}</h2>
          <p className="mt-2 text-xs text-slate-500">
            {detail.status.replaceAll("_", " ")} · Review round{" "}
            {detail.reviewRound}
          </p>
        </div>
        <Button
          variant="secondary"
          onClick={() =>
            router.push(`/projects/${projectId}/change-requests/${detail.id}`)
          }
        >
          Open full page
        </Button>
      </div>
      <div className="flex flex-wrap gap-2">
        {["Overview", "Conversation", "Impact map"].map((label) => (
          <Button
            key={label}
            variant={label === tab ? "primary" : "ghost"}
            onClick={() => setTab(label)}
          >
            {label}
          </Button>
        ))}
      </div>
      {tab === "Conversation" ? (
        <RequestMessages projectId={projectId} requestId={detail.id} />
      ) : tab === "Impact map" ? (
        state.impactMap ? (
          <Graph
            nodes={state.impactMap.nodes.map((node) => ({
              id: node.id,
              title: node.title ?? "Unavailable item",
              ...(node.kind === "TASK" ? { taskId: node.id } : {}),
            }))}
            edges={state.impactMap.edges.map((edge, index) => ({
              id: String(index),
              source: edge.from,
              target: edge.to,
              label: edge.relationship,
            }))}
            onOpenTask={(id) =>
              router.push(`/projects/${projectId}/tasks/${id}`)
            }
          />
        ) : (
          <p role="status">Loading impact relationships…</p>
        )
      ) : (
        <>
          <p className="text-sm text-slate-500">{detail.reason}</p>
          <RichContent value={detail.proposedChanges} />
          <div className="grid gap-3 rounded-lg bg-slate-50 p-4 text-xs sm:grid-cols-2">
            <p>Cost impact: {detail.costImpact ?? "Not specified"}</p>
            <p>Time impact: {detail.timeImpactDays ?? "Not specified"} days</p>
            <p>Impact type: {detail.impactType}</p>
            <p>Priority: {detail.priority}</p>
          </div>
          <RequestActions
            key={`${projectId}:${detail.id}`}
            projectId={projectId}
            request={detail}
          />
          <h3 className="text-sm">Review decisions</h3>
          {detail.reviews.map((review) => (
            <article
              key={review.id}
              className="rounded-lg border border-slate-100 p-3"
            >
              <strong className="text-xs">
                {review.decision ?? "Awaiting decision"}
              </strong>
              <p className="text-xs text-slate-500">
                {review.reason ?? "No decision yet."}
              </p>
            </article>
          ))}
        </>
      )}
    </section>
  );
}
