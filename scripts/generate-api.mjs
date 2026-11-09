import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
const source = new URL(
  process.argv[2] || "../../archkalinga-backend-v1.4/docs/openapi.json",
  import.meta.url,
);
const temporary = await fs.mkdtemp(
  path.join(os.tmpdir(), "archkalinga-contract-"),
);
try {
  const output = path.join(temporary, "schema.ts");
  // The pinned generator is needed only when updating the contract, not to run/build.
  execFileSync(
    "npx",
    [
      "--yes",
      "--package=openapi-typescript@7.13.0",
      "openapi-typescript",
      fileURLToPath(source),
      "-o",
      output,
    ],
    { stdio: "inherit" },
  );
  let generated = await fs.readFile(output, "utf8");
  // TypeScript rejects indexed-access self-recursion. These three schemas all
  // describe ordinary JSON; use a named recursive alias without weakening types.
  for (const key of ["__schema0", "__schema1", "JsonValue"]) {
    const pattern = new RegExp(
      "        " +
        key +
        ": [^;]+\\{\\n            \\[key: string\\]: [^;]+;\\n        \\};",
    );
    if (!pattern.test(generated))
      throw new Error(`Review generator output for ${key}`);
    generated = generated.replace(pattern, `        ${key}: JsonValue;`);
  }
  await fs.writeFile(
    new URL("../src/shared/api/schema.ts", import.meta.url),
    "export type JsonValue = string | number | boolean | null | JsonValue[] | { [key: string]: JsonValue };\n" +
      generated,
  );
} finally {
  await fs.rm(temporary, { recursive: true });
}
