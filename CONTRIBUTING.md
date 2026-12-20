# Contributing

Fixes and improvements of the modules here are welcome. Modules of other authors are not taken yet: an isolated module
still has no real sandbox. A package of your own can be installed from a file.

## A change in a module

1. Change it, run `bun run --cwd modules/<slug> test`, `bun run lint` and `bun run typecheck`.
2. `bun run bump <slug> patch|minor|major --ru "..." --en "..."`: the version in the manifest and the notes people read
   before they update. Without a new version a change reaches nobody.
3. A new ability is also a line in `SKILL.md`, a question in `faq.json` and a case in `evals/`.

Applied migrations are never edited, a change of the tables is a new file. Commits follow Conventional Commits.

## A new module

`bun run new <slug>` copies the template of the hub. The contract is the
[module SDK](https://github.com/Seeroy/MosaicOne/blob/main/docs/module-sdk.md).

## A newer hub

`bun run core latest && bun install` pins the newest commit of the hub. When a module needs what that hub brought, raise
`engines.mosaic` in its manifest.

## Trying it

```sh
bun run build --sign <key.pem>   # or unsigned
bun run serve
```

and start a hub with the printed `MODULE_CATALOG_URL`.

## For the maintainer

- The secret `PACKAGE_SIGNING_KEY` is the private key in PEM; its fingerprint is in `OFFICIAL_PUBLISHER_KEYS` of the hub.
- Settings → Pages → Source: GitHub Actions.
- To pull a module: remove its folder and add `{ "moduleId", "reason": { "ru", "en" } }` to `blocklist.json`.
