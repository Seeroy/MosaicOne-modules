// bun run build                      dist/index.json and dist/packages/*.mosaicmod, the whole catalog
// bun run build <slug>...            only the packages of these modules
// --sign <key.pem>                   signs them; PACKAGE_SIGNING_KEY holds the key itself in CI
import { mkdir, rm } from "node:fs/promises";
import { join } from "node:path";
import { parseArgs } from "node:util";
import { packModule } from "@mosaic/module-pack";
import {
  type CatalogIndex,
  CatalogIndexSchema,
  CATALOG_SCHEMA_VERSION,
} from "@mosaic/module-pack/catalog";
import {
  DIST,
  type Module,
  packageName,
  readBlocklist,
  readModules,
  RELEASED,
  REPO,
} from "./lib.ts";

const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: { sign: { type: "string" } },
});

async function signingKey(): Promise<string | undefined> {
  if (values.sign !== undefined) return Bun.file(values.sign).text();
  return process.env["PACKAGE_SIGNING_KEY"] || undefined;
}

const signingKeyPem = await signingKey();

/** a version that is out already is served as it was released */
async function packageOf({ dir, manifest }: Module): Promise<Uint8Array> {
  const released = Bun.file(join(RELEASED, packageName(manifest)));
  if (await released.exists()) return released.bytes();
  const packed = await packModule(dir, signingKeyPem === undefined ? {} : { signingKeyPem });
  for (const warning of packed.warnings) console.warn(`${manifest.slug}: ${warning}`);
  return packed.archive;
}

async function build(module: Module): Promise<CatalogIndex["modules"][number]> {
  const { manifest, folder, changelog } = module;
  const file = `packages/${packageName(manifest)}`;
  const archive = await packageOf(module);
  await Bun.write(join(DIST, file), archive);
  console.log(`${file}  ${Math.ceil(archive.byteLength / 1024)} KB`);
  return {
    moduleId: manifest.id,
    slug: manifest.slug,
    name: manifest.name,
    description: manifest.description,
    version: manifest.version,
    author: manifest.author.name,
    license: manifest.license,
    tile: manifest.tile,
    engine: manifest.engines.mosaic,
    dependencies: manifest.dependencies,
    file,
    sha256: new Bun.CryptoHasher("sha256").update(archive).digest("hex"),
    size: archive.byteLength,
    source: `https://github.com/${REPO}/tree/main/modules/${folder}`,
    changelog,
  };
}

const all = await readModules();
const unknown = positionals.filter((slug) => !all.some(({ folder }) => folder === slug));
if (unknown.length > 0) {
  console.error(`no such module: ${unknown.join(", ")}`);
  process.exit(1);
}

await rm(DIST, { recursive: true, force: true });
await mkdir(join(DIST, "packages"), { recursive: true });
if (positionals.length > 0) {
  for (const module of all) if (positionals.includes(module.folder)) await build(module);
} else {
  const modules: CatalogIndex["modules"] = [];
  // one at a time: every build starts a bundler and a style compiler
  for (const module of all) modules.push(await build(module));
  const index = CatalogIndexSchema.parse({
    schemaVersion: CATALOG_SCHEMA_VERSION,
    generatedAt: new Date().toISOString(),
    modules,
    blocked: await readBlocklist(),
  });
  await Bun.write(join(DIST, "index.json"), `${JSON.stringify(index, null, 2)}\n`);
  console.log(
    `index.json  ${modules.length} modules${signingKeyPem === undefined ? ", unsigned" : ""}`,
  );
}
