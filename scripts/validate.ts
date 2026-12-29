// bun run validate                  checks every module
// bun run validate --since <ref>    also that a module changed since a commit has a new version
import { join } from "node:path";
import { parseArgs } from "node:util";
import { z } from "zod";
import { type Module, moduleFolders, readBlocklist, readModule, run, tryRun } from "./lib.ts";

const { values } = parseArgs({ options: { since: { type: "string" } } });
const problems: string[] = [];
const PackageSchema = z.object({ name: z.string() });
// an older manifest is read for its version alone, today's schema may not accept the rest of it
const VersionSchema = z.object({ version: z.string() });

// they ship with the hub, so their versions are its business
const BUILT_IN = ["mosaic.notes", "mosaic.tasks", "mosaic.reminders"];

async function checkFiles({ folder, dir, manifest }: Module): Promise<void> {
  if (folder !== manifest.slug) problems.push(`${folder}: the folder is not the slug`);
  for (const file of ["package.json", "tsconfig.json", "faq.json"]) {
    if (!(await Bun.file(join(dir, file)).exists())) problems.push(`${folder}: no ${file}`);
  }
  const { name } = PackageSchema.parse(await Bun.file(join(dir, "package.json")).json());
  if (name !== `@mosaic/mod-${folder}`) problems.push(`${folder}: package.json is named ${name}`);
}

function checkChangelog({ folder, manifest, changelog }: Module): void {
  const [newest] = changelog;
  if (newest?.version !== manifest.version) {
    problems.push(
      `${folder}: changelog.json starts with ${newest?.version}, not ${manifest.version}`,
    );
  }
  for (const [at, { version, notes }] of changelog.entries()) {
    const older = changelog[at + 1];
    if (older && Bun.semver.order(version, older.version) <= 0) {
      problems.push(`${folder}: ${version} stands above ${older.version} in changelog.json`);
    }
    if (notes.ru.length === 0 || notes.ru.length !== notes.en.length) {
      problems.push(`${folder}: ${version} needs the same notes in ru and en`);
    }
  }
}

function checkDependencies({ folder, manifest }: Module, all: readonly Module[]): void {
  for (const [id, range] of Object.entries({
    ...manifest.dependencies,
    ...manifest.optionalDependencies,
  })) {
    if (BUILT_IN.includes(id)) continue;
    const needed = all.find((other) => other.manifest.id === id);
    if (!needed) problems.push(`${folder}: depends on ${id}, which is not here`);
    else if (!Bun.semver.satisfies(needed.manifest.version, range)) {
      problems.push(`${folder}: wants ${id} ${range}, here it is ${needed.manifest.version}`);
    }
  }
}

function checkUnique(all: readonly Module[]): void {
  const seen = new Map<string, string>();
  for (const { folder, manifest } of all) {
    for (const key of [`id ${manifest.id}`, `slug ${manifest.slug}`]) {
      const other = seen.get(key);
      if (other !== undefined) problems.push(`${folder}: ${key} is taken by ${other}`);
      seen.set(key, folder);
    }
  }
}

/** a published version never changes, so a change without a new one would reach nobody */
async function checkVersions(all: readonly Module[], since: string): Promise<void> {
  const changed = await run(["git", "diff", "--name-only", since, "--", "modules"]);
  for (const { folder, manifest } of all) {
    const own = changed
      .split("\n")
      .filter((file) => file.startsWith(`modules/${folder}/`))
      .filter((file) => !/\/(test|evals)\/|\.test\.tsx?$|\/tsconfig\.json$/.test(file));
    if (own.length === 0) continue;
    const before = await tryRun(["git", "show", `${since}:modules/${folder}/mosaic-module.json`]);
    if (before === null) continue;
    const { version } = VersionSchema.parse(JSON.parse(before));
    if (Bun.semver.order(manifest.version, version) <= 0) {
      problems.push(
        `${folder}: changed, but is still ${version}, run bun run bump ${folder} patch`,
      );
    }
  }
}

const modules: Module[] = [];
for (const folder of await moduleFolders()) {
  try {
    modules.push(await readModule(folder));
  } catch (error: unknown) {
    problems.push(`${folder}: ${error instanceof Error ? error.message : String(error)}`);
  }
}
for (const module of modules) {
  await checkFiles(module);
  checkChangelog(module);
  checkDependencies(module, modules);
}
checkUnique(modules);
for (const { moduleId } of await readBlocklist()) {
  if (modules.some(({ manifest }) => manifest.id === moduleId)) {
    problems.push(`${moduleId} is both here and in blocklist.json`);
  }
}
if (values.since !== undefined) await checkVersions(modules, values.since);

if (problems.length > 0) {
  console.error(problems.map((problem) => `✗ ${problem}`).join("\n"));
  process.exit(1);
}
console.log(`${modules.length} modules are fine`);
