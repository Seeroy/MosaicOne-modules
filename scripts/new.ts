// bun run new <slug>    a module from the template of the hub
import { existsSync } from "node:fs";
import { cp, readdir, rename } from "node:fs/promises";
import { basename, dirname, join } from "node:path";
import { changelogPath, MODULES, ROOT, today } from "./lib.ts";

const [, , slug] = process.argv;
if (slug === undefined || !/^[a-z][a-z0-9-]{1,30}$/.test(slug)) {
  console.error("usage: bun run new <slug>, small latin letters, digits and dashes");
  process.exit(1);
}
const dir = join(MODULES, slug);
if (existsSync(dir)) {
  console.error(`modules/${slug} is there already`);
  process.exit(1);
}

const pascal = slug
  .split("-")
  .map((word) => `${word.charAt(0).toUpperCase()}${word.slice(1)}`)
  .join("");
const renamed = (text: string): string =>
  text.replaceAll("template", slug).replaceAll("Template", pascal);

const currentTemplate = join(ROOT, ".core/templates/module");
const template = existsSync(currentTemplate)
  ? currentTemplate
  : join(ROOT, ".core/external/_template");
await cp(template, dir, {
  recursive: true,
  filter: (path) => !["node_modules", ".turbo", "dist"].includes(basename(path)),
});
for (const entry of await readdir(dir, { recursive: true, withFileTypes: true })) {
  if (!entry.isFile()) continue;
  const path = join(entry.parentPath, entry.name);
  const text = await Bun.file(path).text();
  await Bun.write(
    path,
    renamed(text)
      .replaceAll("../../packages/", "../../.core/packages/")
      .replace(/("version":\s*")[^"]+"/, '$11.0.0"'),
  );
  const name = renamed(entry.name);
  if (name !== entry.name) await rename(path, join(dirname(path), name));
}
const first = {
  version: "1.0.0",
  date: today(),
  notes: { ru: ["Первая версия"], en: ["The first version"] },
};
await Bun.write(changelogPath(slug), `${JSON.stringify([first], null, 2)}\n`);
console.log(
  `modules/${slug} is ready: set its id, name and author in mosaic-module.json, then bun install`,
);
