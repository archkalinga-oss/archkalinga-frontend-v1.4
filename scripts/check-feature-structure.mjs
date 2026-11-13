import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import ts from "typescript";

const failures = [];
let features = 0;
async function checkModules(directory) {
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const file = path.join(directory, entry.name);
    if (entry.isDirectory()) {
      await checkModules(file);
      continue;
    }
    if (!/\.tsx?$/.test(file) || file.includes("/tests/")) continue;
    const source = await readFile(file, "utf8");
    const sourceFile = ts.createSourceFile(
      file,
      source,
      ts.ScriptTarget.Latest,
      true,
    );
    function checkInterfaceNames(node) {
      if (ts.isInterfaceDeclaration(node) && !/^I[A-Z]/.test(node.name.text)) {
        failures.push(
          `${file}: interface ${node.name.text} should use an I prefix; type aliases, enums and classes retain their own naming`,
        );
      }
      ts.forEachChild(node, checkInterfaceNames);
    }
    checkInterfaceNames(sourceFile);
    const checks = [
      [/\bcreateSlice\s*\(/, "slices"],
      [/\bcreateAppThunk\s*\(/, "thunks"],
      [/from\s+["']zod["']/, "schemas"],
      [/export\s+function\s+use[A-Z]/, "hooks"],
    ];
    for (const [pattern, folder] of checks) {
      if (pattern.test(source) && !file.split(path.sep).includes(folder)) {
        failures.push(`${file}: move this responsibility into ${folder}/`);
      }
    }
  }
}
for (const entry of await readdir("src/features", { withFileTypes: true })) {
  if (!entry.isDirectory()) continue;
  features++;
  const directory = path.join("src/features", entry.name);
  const children = await readdir(directory, { withFileTypes: true });
  for (const child of children) {
    if (child.isFile() && /\.tsx?$/.test(child.name)) {
      failures.push(
        `${directory}/${child.name}: place source files in a responsibility folder`,
      );
    }
  }
  await checkModules(directory);
}
if (failures.length) {
  console.error(failures.join("\n"));
  process.exitCode = 1;
} else {
  console.log(
    `Feature responsibilities verified across ${features} features; folders are created only when needed.`,
  );
}
