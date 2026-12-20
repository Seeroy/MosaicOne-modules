// CI only, around `bun run build`:
// bun scripts/release.ts fetch      takes the packages of versions that are out already into .released/
// bun scripts/release.ts publish    makes a GitHub release for every version that is not out yet
import { mkdir, rm } from "node:fs/promises";
import { join } from "node:path";
import { DIST, packageName, readModules, RELEASED, releaseTag, run, tryRun } from "./lib.ts";

async function isOut(tag: string): Promise<boolean> {
  return (await tryRun(["gh", "release", "view", tag, "--json", "tagName"])) !== null;
}

async function fetchReleased(): Promise<void> {
  await rm(RELEASED, { recursive: true, force: true });
  await mkdir(RELEASED, { recursive: true });
  for (const { manifest } of await readModules()) {
    const tag = releaseTag(manifest);
    if (!(await isOut(tag))) continue;
    await run(["gh", "release", "download", tag, "--pattern", "*.mosaicmod", "--dir", RELEASED]);
    console.log(`${tag} is out already`);
  }
}

async function publish(): Promise<void> {
  for (const { manifest, changelog } of await readModules()) {
    const tag = releaseTag(manifest);
    if (await isOut(tag)) continue;
    const notes = changelog[0]?.notes.en.map((line) => `- ${line}`).join("\n") ?? "";
    await run([
      "gh",
      "release",
      "create",
      tag,
      join(DIST, "packages", packageName(manifest)),
      "--title",
      `${manifest.name.en} ${manifest.version}`,
      "--notes",
      notes,
      "--latest=false",
    ]);
    console.log(`${tag} is released`);
  }
}

const [, , step] = process.argv;
if (step === "fetch") await fetchReleased();
else if (step === "publish") await publish();
else {
  console.error("usage: bun scripts/release.ts fetch | publish");
  process.exit(1);
}
