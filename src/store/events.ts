import { createAction } from "@reduxjs/toolkit";
export const clearUserData = createAction("session/clearUserData");
export const changeWorkspace = createAction<string>("projects/changeWorkspace");
export const changeProject = createAction<string>("projects/changeProject");

export const sessionExpired = createAction("session/expired");
export const clearAuthorizedViews = createAction(
  "session/clearAuthorizedViews",
);
export const liveStatusChanged = createAction<
  "connecting" | "live" | "reconnecting"
>("collaboration/liveStatusChanged");
