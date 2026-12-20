import { readdir } from "node:fs/promises";
import { join } from "node:path";
import { CatalogReleaseSchema } from "@mosaic/module-pack/catalog";
import { type Manifest, ManifestSchema } from "@mosaic/sdk";
import { z } from "zod";

export const ROOT = join(import.meta.dir, "..");
export const MODULES = join(ROOT, "modules");
export const DIST = join(ROOT, "dist");
/** packages of versions that are already published, see release.ts */
export const RELEASED = join(ROOT, ".released");
export const REPO = "Seeroy/mosaicone-modules";

const ChangelogSchema = z.array(CatalogReleaseSchema).min(1);

const BlocklistSchema = z.array(
  z.object({
    moduleId: z.string().min(1),
    reason: z.object({ ru: z.string().min(1), en: z.string().min(1) }),
  }),
);

export interface Module {
  /** the name of the folder */
  folder: string;
  dir: string;
  manifest: Manifest;
  changelog: z.output<typeof ChangelogSchema>;
}

export const manifestPath = (folder: string): string => join(MODULES, folder, "mosaic-module.json");
export const changelogPath = (folder: string): string => join(MODULES, folder, "changelog.json");

export const packageName = ({ slug, version }: Manifest): string => `${slug}-${version}.mosaicmod`;
export const releaseTag = ({ slug, version }: Manifest): string => `${slug}-v${version}`;

export async function moduleFolders(): Promise<string[]> {
  const entries = await readdir(MODULES, { withFileTypes: true });
  return entries
    .filter((entry) => entry.isDirectory())
    .map(({ name }) => name)
    .toSorted();
}

async function read<T>(path: string, schema: z.ZodType<T>): Promise<T> {
  const parsed = schema.safeParse(await Bun.file(path).json());
  if (parsed.success) return parsed.data;
  throw new Error(`${path.slice(ROOT.length + 1)}\n${z.prettifyError(parsed.error)}`);
}

export async function readModule(folder: string): Promise<Module> {
  return {
    folder,
    dir: join(MODULES, folder),
    manifest: await read(manifestPath(folder), ManifestSchema),
    changelog: await read(changelogPath(folder), ChangelogSchema),
  };
}

export const readModules = async (): Promise<Module[]> =>
  Promise.all((await moduleFolders()).map(readModule));

export const readBlocklist = (): Promise<z.output<typeof BlocklistSchema>> =>
  read(join(ROOT, "blocklist.json"), BlocklistSchema);

/** the output of a command, or null when it failed */
export async function tryRun(command: string[]): Promise<string | null> {
  const child = Bun.spawn(command, { cwd: ROOT, stdout: "pipe", stderr: "ignore" });
  const [out, code] = await Promise.all([new Response(child.stdout).text(), child.exited]);
  return code === 0 ? out.trim() : null;
}

export async function run(command: string[]): Promise<string> {
  const out = await tryRun(command);
  if (out === null) throw new Error(`failed: ${command.join(" ")}`);
  return out;
}

export const today = (): string => new Date().toISOString().slice(0, 10);
