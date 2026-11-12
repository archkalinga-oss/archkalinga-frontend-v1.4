import { apiData } from "@/shared/api/client";
import { peopleSearchQuery } from "@/shared/lib/people-search";
import { createAppThunk } from "@/store/createAppThunk";

export type SearchMode = "Projects" | "Tasks" | "People";
export type SearchResult = {
  id: string;
  title: string;
  description?: string;
  bio?: string | null;
};
export const searchPageSize = 30;

export const searchWorkspace = createAppThunk(
  "collaboration/searchWorkspace",
  async (
    {
      mode,
      workspaceId,
      projectId,
      query,
      offset,
    }: {
      mode: SearchMode;
      workspaceId: string;
      projectId: string;
      query: string;
      offset: number;
    },
    { extra, signal },
  ): Promise<SearchResult[]> => {
    switch (mode) {
      case "Projects": {
        const projects = apiData(
          await extra.client.GET("/workspaces/{workspaceId}/projects", {
            params: {
              path: { workspaceId },
              query: { search: query, offset, limit: searchPageSize },
            },
            signal,
          }),
        );
        return projects.map(({ project }) => ({
          id: project.id,
          title: project.name,
        }));
      }
      case "Tasks": {
        const tasks = apiData(
          await extra.client.GET("/projects/{projectId}/search", {
            params: {
              path: { projectId },
              query: { q: query, offset, limit: searchPageSize },
            },
            signal,
          }),
        );
        return tasks.items;
      }
      case "People": {
        const people = apiData(
          await extra.client.GET("/identity/discovery/{workspaceId}", {
            params: {
              path: { workspaceId },
              query: {
                q: peopleSearchQuery(query),
                offset,
                limit: searchPageSize,
              },
            },
            signal,
          }),
        );
        return people.map((person) => ({
          id: person.id,
          title: person.displayName,
          description: [person.profession, person.specialty]
            .filter(Boolean)
            .join(" · "),
          bio: person.bio,
        }));
      }
    }
  },
);
