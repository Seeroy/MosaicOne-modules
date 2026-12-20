// bun run bump <slug> patch|minor|major [--ru "..."] [--en "..."]
// a new version of a module and its entry in changelog.json; --ru and --en can be given several times
import { parseArgs } from "node:util";
import { changelogPath, manifestPath, readModule, today } from "./lib.ts";

const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: { ru: { type: "string", multiple: true }, en: { type: "string", multiple: true } },
});
const [folder, step] = positionals;

function next(version: string): string | null {
  const [major = 0, minor = 0, patch = 0] = version.split("-")[0]?.split(".").map(Number) ?? [];
  if (step === "major") return `${major + 1}.0.0`;
  if (step === "minor") return `${major}.${minor + 1}.0`;
  if (step === "patch") return `${major}.${minor}.${patch + 1}`;
  return null;
}

const module = folder === undefined ? null : await readModule(folder);
const version = module && next(module.manifest.version);
if (!module || version === null) {
  console.error('usage: bun run bump <slug> patch|minor|major [--ru "..."] [--en "..."]');
  process.exit(1);
}

// the text is edited, so the file keeps the order and the look its author gave it
const path = manifestPath(module.folder);
const text = await Bun.file(path).text();
await Bun.write(path, text.replace(/("version":\s*")[^"]+"/, `$1${version}"`));
const entry = { version, date: today(), notes: { ru: values.ru ?? [], en: values.en ?? [] } };
await Bun.write(
  changelogPath(module.folder),
  `${JSON.stringify([entry, ...module.changelog], null, 2)}\n`,
);
console.log(`${module.folder} ${module.manifest.version} → ${version}`);
if (!values.ru || !values.en)
  console.log(`now say what is new in modules/${module.folder}/changelog.json`);
