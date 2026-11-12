import { apiData } from "@/shared/api/client";
import { createAppThunk } from "@/store/createAppThunk";
export const checkBackend = createAppThunk(
  "health/checkBackend",
  async (_, { extra, signal }) => {
    // Liveness checks the process; readiness checks whether it can serve requests.
    const [live, ready] = await Promise.all([
      extra.client.GET("/health/live", { signal }).then(apiData),
      extra.client.GET("/health/ready", { signal }).then(apiData),
    ]);
    return { live: live.status, ready: ready.status };
  },
);
