import createClient from "openapi-fetch";
import type { paths } from "./schema";

export class ApiError extends Error {
  constructor(
    public status: number,
    public code: string,
    public details?: unknown,
    public requestId?: string,
  ) {
    const issues =
      typeof details === "object" &&
      details !== null &&
      "details" in details &&
      typeof details.details === "object" &&
      details.details !== null &&
      "issues" in details.details &&
      Array.isArray(details.details.issues)
        ? details.details.issues
        : [];
    const messages = issues.flatMap((issue) =>
      typeof issue === "object" &&
      issue !== null &&
      "path" in issue &&
      "message" in issue &&
      typeof issue.path === "string" &&
      typeof issue.message === "string"
        ? [`${issue.path}: ${issue.message}`]
        : [],
    );
    const backendMessage =
      typeof details === "object" &&
      details !== null &&
      "message" in details &&
      typeof details.message === "string" &&
      details.message.trim()
        ? details.message
        : undefined;
    super(
      backendMessage ?? [code.replaceAll("_", " "), ...messages].join(" · "),
    );
  }
}
export function apiData<T>(result: {
  data?: T;
  error?: unknown;
  response: Response;
}): T {
  if (result.response.ok && result.data !== undefined) return result.data;
  const payload = result.error;
  const error =
    typeof payload === "object" && payload !== null && "error" in payload
      ? payload.error
      : payload;
  const code =
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    typeof error.code === "string"
      ? error.code
      : `HTTP_${result.response.status}`;
  if (process.env.NODE_ENV === "development")
    console.warn(
      "API request failed",
      result.response.url ? new URL(result.response.url).pathname : "",
      result.response.status,
      code,
    );
  throw new ApiError(
    result.response.status,
    code,
    error,
    typeof error === "object" &&
      error !== null &&
      "requestId" in error &&
      typeof error.requestId === "string"
      ? error.requestId
      : undefined,
  );
}
const sessionExchangePaths = new Set([
  "/identity/sessions/login",
  "/identity/sessions/validate-otp",
  "/identity/sessions/bootstrap",
  "/identity/sessions/refresh",
]);
function isSessionExchange(request: Request) {
  return sessionExchangePaths.has(new URL(request.url).pathname);
}
async function isPasswordRejection(request: Request, response: Response) {
  if (
    ![
      "/identity/accounts/change-password",
      "/identity/sessions/reauthenticate",
    ].includes(new URL(request.url).pathname)
  )
    return false;
  try {
    const payload = await response.clone().json();
    return payload?.error?.code === "INVALID_CREDENTIALS";
  } catch {
    return false;
  }
}
export function createTransport(baseUrl: string) {
  let onUnauthorized: () => void = () => {};
  const url = new URL(baseUrl);
  if (
    !["http:", "https:"].includes(url.protocol) ||
    url.username ||
    url.password ||
    url.search ||
    url.hash
  )
    throw new Error("Invalid API base URL");
  let accessToken: string | undefined;
  let csrfToken = "";
  let expiresAt = 0;
  let generation = 0;
  let refreshPromise: Promise<void> | undefined;
  const client = createClient<paths>({
    baseUrl: url.href.replace(/\/$/, ""),
    credentials: "include",
    fetch: async (request: Request) => {
      const retry = request.clone();
      const started = generation;
      const response = await fetch(request);
      if (
        response.status !== 401 ||
        !retry.headers.has("Authorization") ||
        isSessionExchange(retry) ||
        (await isPasswordRejection(retry, response))
      )
        return response;
      try {
        if (retry.headers.get("Authorization") === `Bearer ${accessToken}`)
          await refresh();
        if (started !== generation || !accessToken) return response;
        retry.headers.set("Authorization", `Bearer ${accessToken}`);
        const retried = await fetch(retry);
        if (retried.status === 401) {
          clear();
          onUnauthorized();
        }
        return retried;
      } catch (error) {
        if (error instanceof ApiError && [401, 403].includes(error.status)) {
          if (started === generation) {
            clear();
            onUnauthorized();
          }
          return response;
        }
        throw error;
      }
    },
  });
  const setTokens = (tokens: {
    accessToken: string;
    csrfToken: string;
    expiresIn: number;
  }) => {
    accessToken = tokens.accessToken;
    csrfToken = tokens.csrfToken;
    expiresAt = Date.now() + tokens.expiresIn * 1000;
  };
  const accept = (tokens: Parameters<typeof setTokens>[0]) => {
    generation++;
    setTokens(tokens);
  };
  const clear = () => {
    generation++;
    accessToken = undefined;
    csrfToken = "";
    expiresAt = 0;
  };
  async function refresh() {
    if (refreshPromise) return refreshPromise;
    const started = generation;
    const rotate = async () => {
      const bootstrap = apiData(
        await client.POST("/identity/sessions/bootstrap", {
          params: { header: { Origin: location.origin } },
        }),
      );
      const tokens = apiData(
        await client.POST("/identity/sessions/refresh", {
          params: {
            header: {
              Origin: location.origin,
              "x-csrf-token": bootstrap.csrfToken,
            },
          },
        }),
      );
      if (started === generation) setTokens(tokens);
    };
    refreshPromise = (
      typeof navigator !== "undefined" && navigator.locks
        ? new Promise<void>((resolve, reject) => {
            void navigator.locks
              .request(`archkalinga-session:${url.origin}`, rotate)
              .then(() => resolve(), reject);
          })
        : rotate()
    )
      .catch((error: unknown) => {
        if (
          error instanceof ApiError &&
          [401, 403].includes(error.status) &&
          started === generation
        ) {
          clear();
          onUnauthorized();
        }
        throw error;
      })
      .finally(() => {
        refreshPromise = undefined;
      });
    return refreshPromise;
  }
  client.use({
    onRequest: async ({ request }) => {
      if (
        accessToken &&
        !isSessionExchange(request) &&
        Date.now() >= expiresAt - 10000
      )
        await refresh();
      if (accessToken)
        request.headers.set("Authorization", `Bearer ${accessToken}`);
      return request;
    },
  });
  return {
    client,
    accept,
    clear,
    refresh,
    getCsrf: () => csrfToken,
    setUnauthorizedHandler: (handler: () => void) => {
      onUnauthorized = handler;
    },
  };
}
export type Transport = ReturnType<typeof createTransport>;
