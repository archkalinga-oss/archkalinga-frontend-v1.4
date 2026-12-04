// Audit display boundaries across every page and imported component. Inputs,
// protocol values, code samples and file-content previews remain verbatim.
import ts from "typescript";
const config = ts.readConfigFile("tsconfig.json", ts.sys.readFile);
const parsed = ts.parseJsonConfigFileContent(
  config.config,
  ts.sys,
  process.cwd(),
);
const program = ts.createProgram(parsed.fileNames, parsed.options);
const checker = program.getTypeChecker();
const safe =
  /\b(normalizeText|decodeDisplayText|formatLabel|userMessage|successMessage|\w*(?:Label|Date|DateTime|Outcome|Initials|initials)|notificationTitle|notificationCategory)\s*\(|toLocaleString\(|toLocaleDateString\(/;
const displayAttributes = new Set([
  "title",
  "alt",
  "placeholder",
  "aria-label",
  "ariaLabel",
  "description",
]);
const failures = [];
let files = 0,
  displays = 0,
  pages = 0;
function staticText(node) {
  if (ts.isParenthesizedExpression(node) || ts.isAsExpression(node))
    return staticText(node.expression);
  if (ts.isNumericLiteral(node)) return true;
  if (ts.isStringLiteralLike(node))
    return !/&(?:#x?[0-9a-f]+|[a-z][a-z0-9]*);|\b[A-Z]+(?:_[A-Z]+)+\b/i.test(
      node.text,
    );
  if (ts.isConditionalExpression(node))
    return staticText(node.whenTrue) && staticText(node.whenFalse);
  return false;
}
for (const source of program.getSourceFiles()) {
  if (
    !source.fileName.includes("/src/") ||
    !source.fileName.endsWith(".tsx") ||
    source.fileName.includes("/tests/")
  )
    continue;
  files++;
  if (source.fileName.endsWith("/page.tsx")) pages++;
  function visit(node) {
    if (
      ts.isJsxExpression(node) &&
      (!ts.isJsxAttribute(node.parent) ||
        displayAttributes.has(node.parent.name.text)) &&
      node.expression
    ) {
      const expression = node.expression;
      const type = checker.getTypeAtLocation(expression);
      const types = type.isUnion() ? type.types : [type];
      if (
        types.some((value) => value.flags & ts.TypeFlags.StringLike) &&
        types.every(
          (value) =>
            value.flags &
            (ts.TypeFlags.StringLike |
              ts.TypeFlags.Null |
              ts.TypeFlags.Undefined),
        )
      ) {
        displays++;
        let parent = node.parent,
          verbatim = false;
        while (parent) {
          if (
            ts.isJsxElement(parent) &&
            /^(pre|code|textarea|script|style)$/.test(
              parent.openingElement.tagName.getText(source),
            )
          ) {
            verbatim = true;
            break;
          }
          parent = parent.parent;
        }
        if (
          !verbatim &&
          !staticText(expression) &&
          !safe.test(expression.getText(source))
        ) {
          failures.push(
            `${source.fileName}:${source.getLineAndCharacterOfPosition(expression.getStart()).line + 1}: unformatted display text: ${expression.getText(source).replace(/\s+/g, " ")}`,
          );
        }
      }
    }
    ts.forEachChild(node, visit);
  }
  visit(source);
}
if (failures.length) {
  console.error(failures.join("\n"));
  process.exitCode = 1;
} else
  console.log(
    `UI text audit passed: ${pages} pages, ${files} TSX modules, ${displays} string display expressions.`,
  );
