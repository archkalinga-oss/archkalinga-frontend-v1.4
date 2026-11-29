import { DocumentUploadSession } from "@/features/documents/utils/document-upload-session";
import access from "@/features/access/slices/access-slice";
import requests from "@/features/change-requests/slices/request-slice";
import collaboration from "@/features/collaboration/slices/collaboration-slice";
import documents from "@/features/documents/slices/document-slice";
import health from "@/features/health/slices/health-slice";
import account from "@/features/identity/slices/account-slice";
import identity from "@/features/identity/slices/identity-slice";
import users from "@/features/identity/slices/user-management-slice";
import projects from "@/features/projects/slices/project-slice";
import scheduling from "@/features/scheduling/slices/schedule-slice";
import assignments from "@/features/tasks/slices/assignment-slice";
import detailFacts from "@/features/tasks/slices/task-detail-summary-slice";
import tasks from "@/features/tasks/slices/task-slice";
import { createTransport } from "@/shared/api/client";
import { configureStore, type Middleware } from "@reduxjs/toolkit";
import { clearUserData, sessionExpired } from "./events";
import { createProjectionRefresh } from "./projection-refresh";
import { scopeGuard } from "./scopeGuard";
export function makeStore() {
  const transport = createTransport(
    process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:7014",
  );
  const documentUploads = new DocumentUploadSession();
  const clearUploadFiles: Middleware = () => (next) => (action) => {
    if (clearUserData.match(action) || sessionExpired.match(action))
      documentUploads.clear();
    return next(action);
  };
  const projectionRefresh = createProjectionRefresh();
  const store = configureStore({
    reducer: {
      assignments,
      detailFacts,
      health,
      identity,
      account,
      projects,
      tasks,
      scheduling,
      documents,
      users,
      access,
      collaboration,
      requests,
    },
    middleware: (getDefault) =>
      getDefault({ thunk: { extraArgument: transport } })
        .prepend(scopeGuard)
        .concat(clearUploadFiles, projectionRefresh.middleware),
  });
  transport.setUnauthorizedHandler(() => {
    store.dispatch(clearUserData());
    store.dispatch(sessionExpired());
  });
  let actor = store.getState().identity.profile?.id;
  store.subscribe(() => {
    const current = store.getState().identity.profile?.id;
    if (!current || actor !== current) {
      actor = current;
      documentUploads.clear();
    }
  });
  return Object.assign(store, { documentUploads });
}
export type AppStore = ReturnType<typeof makeStore>;
export type RootState = ReturnType<AppStore["getState"]>;
export type AppDispatch = AppStore["dispatch"];
