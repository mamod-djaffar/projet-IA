import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { runInNewContext } from "node:vm";
import ts from "typescript";

const require = createRequire(import.meta.url);

export function loadModule(filename, env, dependencies = {}) {
  const source = readFileSync(new URL(`../../src/${filename}.ts`, import.meta.url), "utf8");
  const { outputText } = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  });
  const exports = {};
  runInNewContext(outputText, {
    exports,
    AbortSignal,
    Buffer,
    Response,
    URL,
    URLSearchParams,
    console: dependencies.console ?? console,
    process: { env },
    require: (id) => {
      if (Object.hasOwn(dependencies, id)) return dependencies[id];
      if (id === "@/lib/diagnostics") return { diagnostic() {} };
      return require(id);
    },
  });
  return exports;
}
