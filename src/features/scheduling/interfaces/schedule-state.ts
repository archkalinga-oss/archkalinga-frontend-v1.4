import type { components } from "@/shared/api/schema";
export type ScheduleState = {
  projectId?: string;
  loaded: boolean;
  selectedRun?: components["schemas"]["SchedulingController_run"];
  selectedRunRequest?: string;
  inspected?: components["schemas"]["SchedulingController_item"];
  inspectorRequest?: string;
  runRequest?: string;
  overrideRequest?: string;
  settings?: {
    calendar: components["schemas"]["SchedulePlanningController_currentCalendar"];
    runs: components["schemas"]["SchedulingController_runs"];
    overrides: components["schemas"]["SchedulingController_overrides"];
    dependencies: components["schemas"]["CollaborationController_dependencies"];
  };
  settingsRequest?: string;
  mutationRequest?: string;
  saving: boolean;
  version: number;
  projection?: Extract<
    components["schemas"]["SchedulingController_gantt"],
    { runId: string }
  >;
  requestId?: string;
  loading: boolean;
  error?: string;
};
