# AGENTS.md

[English](AGENTS.md) · [Русский](AGENTS.ru.md) · [中文](AGENTS.zh.md)

If your task is to install or configure Canvas for the user, follow the “Quick Start” section of [README.md](README.md); the rules below don't apply. Hand off steps that require administrator rights, sudo or quitting ZCode to the user; do not terminate the ZCode process yourself, since you are very likely running inside it.

The rules below apply only to modifying code in this repository.

Read [docs/design.md](docs/design.md) before making changes. It defines the safety baseline, the stability level of each part, the list of dependencies on ZCode internals, and which issues to fix and which not to. Review comments and changes are all judged against it.

- When adding a new dependency on ZCode internals, update the table in section 3 of `docs/design.md` at the same time.
- Do not test on the ZCode instance the developer is using. Use `scripts/sandbox.mjs` (Windows) or `scripts/sandbox-mac.mjs` (macOS) to launch an isolated copy.
- Run `npm run typecheck`, `npm test` and `npm run build` before committing.
- Publish with `npm publish --ignore-scripts=false`: the repository's `.npmrc` sets `ignore-scripts=true`, which skips `prepack` too, so without this flag you would publish a broken package without `dist`.
