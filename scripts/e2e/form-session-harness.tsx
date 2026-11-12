import { useEffect } from "react";
import { createRoot } from "react-dom/client";
import { Provider } from "react-redux";
import { makeStore } from "../../src/store/store";
import { clearAuthorizedViews } from "../../src/store/events";
import { useTaskFormSnapshot } from "../../src/features/tasks/hooks/task-form/use-task-form-snapshot";
import { useTaskForm } from "../../src/features/tasks/hooks/task-form/use-task-form";
import { taskFormSessionKey } from "../../src/features/tasks/utils/task-form-session";
import { defaultTaskBundleLimits } from "../../src/features/tasks/api/task-bundle-api";
import type { TaskFormSnapshot } from "../../src/features/tasks/api/task-form-adapter";
import { TaskFormStep } from "../../src/features/tasks/enums/task-form-step";
import { useChangeRequestForm } from "../../src/features/change-requests/hooks/use-change-request-form";
import { useFilePreview } from "../../src/features/documents/hooks/use-file-preview";
import { useWorkspaceSearchResults } from "../../src/features/collaboration/hooks/use-workspace-search-results";

type View =
  | { kind: "task" | "request"; id: string }
  | { kind: "preview"; id: string; version: number }
  | { kind: "search"; query: string };
declare global {
  interface Window {
    formSessions: {
      mount: (view: View) => void;
      refresh: () => void;
      completions: string[];
      revokedUrls: string[];
    };
  }
}
const store = makeStore();
const root = createRoot(document.getElementById("root")!);
const completions: string[] = [];
const revokedUrls: string[] = [];
const revokeObjectURL = URL.revokeObjectURL.bind(URL);
URL.revokeObjectURL = (url) => {
  revokedUrls.push(url);
  revokeObjectURL(url);
};
function TaskLoader({ id }: { id: string }) {
  const loaded = useTaskFormSnapshot("project", id);
  if (loaded.status !== "ready") return <p>{loaded.status}</p>;
  return <TaskEditor id={id} snapshot={loaded.snapshot} />;
}
function TaskEditor({
  id,
  snapshot,
}: {
  id: string;
  snapshot?: TaskFormSnapshot;
}) {
  const editor = useTaskForm({
    projectId: "project",
    taskId: id,
    initialSnapshot: snapshot,
    limits: defaultTaskBundleLimits,
    onClose: () => completions.push(id),
  });
  // Mirror the production dialog: all hidden steps stay mounted; a session owns its fields.
  const { setStep } = editor;
  useEffect(() => {
    setStep(TaskFormStep.Review);
  }, [setStep]);
  return (
    <form onSubmit={editor.submit}>
      <input aria-label="Task title" {...editor.form.register("title")} />
      <output data-testid="debug">
        {JSON.stringify({
          step: editor.step,
          error: editor.error,
          formErrors: Object.keys(editor.form.formState.errors),
        })}
      </output>
      <output data-testid="status">{editor.command.state}</output>
      <output data-testid="conflict">{String(editor.conflicted)}</output>
      <button type="submit" disabled={editor.command.isSubmissionBlocked}>
        Save
      </button>
      <button type="button" onClick={editor.command.retryOriginal}>
        Retry
      </button>
      <button type="button" onClick={editor.reloadLatest}>
        Load latest
      </button>
    </form>
  );
}
function RequestEditor({ id }: { id: string }) {
  const form = useChangeRequestForm("project", id);
  return (
    <>
      <button onClick={form.toggleForm}>Toggle form</button>
      {form.isFormOpen && (
        <input
          aria-label="Request title"
          value={form.values.title}
          onChange={(event) => form.updateFields({ title: event.target.value })}
        />
      )}
    </>
  );
}
function Preview({ id, version }: { id: string; version: number }) {
  const preview = useFilePreview({
    projectId: "project",
    attachmentId: id,
    refreshKey: version,
  });
  return (
    <>
      <button onClick={preview.openPreview}>Open preview</button>
      <button onClick={() => preview.onOpenChange(false)}>Close preview</button>
      <output data-testid="preview">
        {preview.hasFailed
          ? "error"
          : (preview.preview?.text ?? preview.preview?.url ?? "loading")}
      </output>
    </>
  );
}
function Search({ query }: { query: string }) {
  const { result, retrySearch } = useWorkspaceSearchResults({
    workspaceId: "workspace",
    projectId: "",
    mode: "Projects",
    query,
    offset: 0,
    canSearch: !!query,
  });
  return (
    <>
      <output data-testid="search">
        {result.status === "success"
          ? result.rows.map((row) => row.title).join(",")
          : result.status}
      </output>
      <button onClick={retrySearch}>Retry search</button>
    </>
  );
}
function mount(view: View) {
  let content;
  switch (view.kind) {
    case "task":
      content = (
        <TaskLoader
          key={taskFormSessionKey({ projectId: "project", taskId: view.id })}
          id={view.id}
        />
      );
      break;
    case "request":
      content = <RequestEditor key={`project:${view.id}`} id={view.id} />;
      break;
    case "preview":
      content = <Preview id={view.id} version={view.version} />;
      break;
    case "search":
      content = <Search query={view.query} />;
      break;
  }
  root.render(<Provider store={store}>{content}</Provider>);
}
window.formSessions = {
  mount,
  refresh: () => store.dispatch(clearAuthorizedViews()),
  completions,
  revokedUrls,
};
