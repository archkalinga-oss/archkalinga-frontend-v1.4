import { createRoot } from "react-dom/client";
import { Provider } from "react-redux";
import { makeStore } from "../../src/store/store";
import { RequestMessages } from "../../src/features/change-requests/components/request-messages";
import { RequestDraftSession } from "../../src/features/change-requests/hooks/use-request-draft-session";
import { TaskDiscussion } from "../../src/features/collaboration/components/task-discussion";
import { ProjectActivity } from "../../src/features/collaboration/components/project-activity";
import { ScheduleFields } from "../../src/features/scheduling/components/schedule-fields";
import { PageHeading } from "../../src/shared/components/page-heading";
import { SelectField } from "../../src/shared/ui/select-field";
import { Input } from "../../src/shared/ui/input";

createRoot(document.getElementById("root")!).render(
  <Provider store={makeStore()}>
    <PageHeading
      title="TASK_DRAFT &amp; Caf&eacute;"
      description="Review&amp;#x20;today"
    />
    <section aria-label="Conversation display">
      <RequestDraftSession>
        <RequestMessages projectId="project" requestId="request" />
      </RequestDraftSession>
    </section>
    <section aria-label="Discussion display">
      <TaskDiscussion projectId="project" taskId="task" />
    </section>
    <section aria-label="Activity display">
      <ProjectActivity projectId="project" />
    </section>
    <section aria-label="Schedule display">
      <ScheduleFields
        value={{
          nextAction: "PROPOSE_RESOLUTION: Plan&amp;#x20;changed",
          status: "OPEN",
        }}
      />
    </section>
    <SelectField
      aria-label="Workflow status"
      name="status"
      defaultValue="IN_PROGRESS"
      options={[
        { value: "IN_PROGRESS", label: "IN_PROGRESS" },
        { value: "PROPOSE_RESOLUTION", label: "PROPOSE_RESOLUTION" },
      ]}
    />
    <Input
      aria-label="Untouched draft"
      value={"PROPOSE_RESOLUTION: literal &amp; text"}
      readOnly
    />
  </Provider>,
);
