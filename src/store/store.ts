import assignments from "@/features/tasks/assignments/assignmentSlice";
import detailFacts from "@/features/tasks/task-detail/detailFacts";
import health from "@/features/health/healthSlice";
import { scopeGuard } from "./scopeGuard";
import { configureStore } from "@reduxjs/toolkit";
import collaboration from "@/features/collaboration/collaborationSlice";
import access from "@/features/access/accessSlice";
import users from "@/features/identity/userManagementSlice";
import documents from "@/features/documents/documentSlice";
import requests from "@/features/change-requests/requestSlice";
import account from "@/features/identity/accountSlice";
import identity from "@/features/identity/identitySlice";
import projects from "@/features/projects/projectSlice";
import scheduling from "@/features/scheduling/scheduleSlice";
import tasks from "@/features/tasks/taskSlice";
import { createTransport } from "@/shared/api/client";
import { clearUserData, sessionExpired } from "./events";
export function makeStore() {
  const transport = createTransport(
    process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:7014",
  );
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
      getDefault({ thunk: { extraArgument: transport } }).prepend(scopeGuard),
  });
  transport.setUnauthorizedHandler(() => {
    store.dispatch(clearUserData());
    store.dispatch(sessionExpired());
  });
  return store;
}
export type AppStore = ReturnType<typeof makeStore>;
export type RootState = ReturnType<AppStore["getState"]>;
export type AppDispatch = AppStore["dispatch"];
