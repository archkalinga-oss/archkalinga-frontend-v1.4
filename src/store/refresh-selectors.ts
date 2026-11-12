import type { RootState } from "./store";

/** Local refresh signals, not server revisions. Keep projection dependencies in one place. */
export function selectTaskDetailRefreshKey(state: RootState) {
  return JSON.stringify([
    state.detailFacts.version,
    state.tasks.version,
    state.documents.version,
    state.requests.version,
    state.collaboration.version,
    state.projects.current?.currentScheduleRunId,
  ]);
}
export function selectTaskDocumentsRefreshKey(state: RootState) {
  return JSON.stringify([state.documents.version, state.tasks.version]);
}
export function selectAccessRefreshKey(state: RootState) {
  return JSON.stringify([state.access.version, state.projects.settingsVersion]);
}
