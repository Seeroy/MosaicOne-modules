// bun run core           puts the packages of the hub the modules are built on into .core/
// bun run core latest    pins the newest commit of the hub first
// the hub next to this folder is used when it is there, MOSAIC_CORE names another place
import { existsSync } from "node:fs";
import { mkdir, mkdtemp, rename, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

const ROOT = join(import.meta.dir, "..");
const CORE = join(ROOT, ".core");
const PIN = join(ROOT, "core.json");
// what a module is allowed to see, and what those need themselves
const TAKEN = [
  "packages/config",
  "packages/module-pack",
  "packages/renderer",
  "packages/sdk",
  "packages/ui",
];

interface Pin {
  repo: string;
  commit: string;
}

async function run(command: string[], cwd: string = ROOT): Promise<string> {
  const child = Bun.spawn(command, { cwd, stdout: "pipe", stderr: "pipe" });
  const [out, problem, code] = await Promise.all([
    new Response(child.stdout).text(),
    new Response(child.stderr).text(),
    child.exited,
  ]);
  if (code !== 0) throw new Error(`${command.join(" ")}\n${problem.trim()}`);
  return out.trim();
}

/** the folder of the hub, a fresh clone when there is none on this machine */
async function hubFolder(pin: Pin, scratch: string): Promise<string> {
  const local = process.env["MOSAIC_CORE"] ?? join(ROOT, "..", "MosaicOne");
  if (existsSync(join(local, ".git"))) return local;
  const clone = join(scratch, "hub");
  await run(["git", "clone", "--filter=blob:none", "--no-checkout", "--quiet", pin.repo, clone]);
  return clone;
}

const pin: Pin = await Bun.file(PIN).json();
const scratch = await mkdtemp(join(tmpdir(), "mosaic-core-"));
try {
  const hub = await hubFolder(pin, scratch);
  if (process.argv[2] === "latest") {
    pin.commit = await run(["git", "rev-parse", "HEAD"], hub);
    await Bun.write(PIN, `${JSON.stringify(pin, null, 2)}\n`);
  }
  const archive = join(scratch, "core.tar");
  const fresh = join(scratch, "core");
  await mkdir(fresh);
  const templates = await run(
    ["git", "ls-tree", "--name-only", pin.commit, "templates/module", "external/_template"],
    hub,
  );
  const template = templates.split("\n").includes("templates/module")
    ? "templates/module"
    : "external/_template";
  await run(["git", "archive", "--output", archive, pin.commit, ...TAKEN, template], hub);
  await run(["tar", "-xf", archive, "-C", fresh]);
  await rm(CORE, { recursive: true, force: true });
  await rename(fresh, CORE);
  console.log(`hub ${pin.commit.slice(0, 8)} is in .core/`);
} finally {
  await rm(scratch, { recursive: true, force: true });
}
