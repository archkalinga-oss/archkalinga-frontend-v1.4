import fs from "node:fs/promises";
import path from "node:path";
const schema = JSON.parse(
  await fs.readFile(
    new URL(
      "../../archkalinga-backend-v1.4/docs/openapi.json",
      import.meta.url,
    ),
    "utf8",
  ),
);
const methods = ["get", "post", "put", "patch", "delete"];
const expected = new Map(
  Object.entries(schema.paths).flatMap(([route, entries]) =>
    Object.entries(entries)
      .filter(([method]) => methods.includes(method))
      .map(([method, operation]) => [
        `${method.toUpperCase()} ${route}`,
        operation.operationId,
      ]),
  ),
);
const adapter = await fs.readFile(
  new URL("../src/shared/api/operations.ts", import.meta.url),
  "utf8",
);
const covered = new Set();
for (const match of adapter.matchAll(
  /(\w+):\s*\(\s*options:[\s\S]*?client\.(GET|POST|PUT|PATCH|DELETE)\(\s*"([^"]+)"/g,
)) {
  const key = `${match[2]} ${match[3]}`;
  if (expected.get(key) !== match[1])
    throw new Error(`Invalid operation adapter: ${key}`);
  covered.add(key);
}
for (const [key] of expected)
  if (!covered.has(key)) throw new Error(`Missing adapter: ${key}`);
const applicationCalls = new Set();
async function checkDirectory(directory) {
  for (const entry of await fs.readdir(directory, { withFileTypes: true })) {
    const file = path.join(directory, entry.name);
    if (entry.isDirectory()) await checkDirectory(file);
    else if (/\.tsx?$/.test(file) && !file.endsWith("schema.ts")) {
      const source = await fs.readFile(file, "utf8");
      for (const match of source.matchAll(
        /\.(GET|POST|PUT|PATCH|DELETE)\(\s*"([^"]+)"/g,
      )) {
        if (!file.endsWith("operations.ts") && !file.includes(".test."))
          applicationCalls.add(`${match[1]} ${match[2]}`);
        if (!expected.has(`${match[1]} ${match[2]}`))
          throw new Error(
            `Obsolete API call in ${file}: ${match[1]} ${match[2]}`,
          );
      }
    }
  }
}
await checkDirectory(new URL("../src", import.meta.url).pathname);
// Canonical submission forms intentionally replace these legacy metadata entry points.
// Keep their generated adapters for contract coverage, without requiring dead UI code.
const superseded = new Set([
  "POST /projects/{projectId}/tasks/{taskId}/checklist",
  "PATCH /projects/{projectId}/checklist/{itemId}",
  "PATCH /projects/{projectId}/tasks/{taskId}",
  "POST /projects/{projectId}/tasks/{taskId}/assignees",
  "POST /projects/{projectId}/tasks/{id}/classifications",
  "POST /projects/{projectId}/checklist/{id}/branch",
]);
for (const [key] of expected)
  if (!applicationCalls.has(key) && !superseded.has(key))
    throw new Error(`Operation has no application integration: ${key}`);
console.log(
  `Verified ${covered.size} typed adapters and ${applicationCalls.size} application operation integrations against OpenAPI.`,
);
