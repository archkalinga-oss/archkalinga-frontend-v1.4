import { defineConfig, globalIgnores } from "eslint/config";
import next from "eslint-config-next/core-web-vitals";
import typescript from "eslint-config-next/typescript";
export default defineConfig([
  ...next,
  ...typescript,
  globalIgnores([
    ".next/**",
    ".next-dev/**",
    ".next-e2e/**",
    "src/shared/api/schema.ts",
    "next-env.d.ts",
  ]),
]);
