---
title: Contributing
description: Install the project toolchain, run checks, build the VitePress site and learn how relwolf handles dependency updates.
---

# Contributing

Use the Node.js version in [`.node-version`](https://github.com/lupiq/relwolf/blob/main/.node-version)
and the pnpm version in `package.json`. Run these commands from the repository root.

```sh
pnpm install
pnpm typecheck
pnpm lint           # ESLint + typescript-eslint (strict, type-checked)
pnpm format:check   # Prettier (use `pnpm format` to fix)
pnpm test           # unit + integration tests (real git repositories and git-cliff)
pnpm build
pnpm docs:dev       # this documentation, with live reload
pnpm docs:build
```

Run `pnpm schema` after changing the configuration schema in `src/config.ts`. It rewrites `docs/public/schema.json`.
The optional [end-to-end tests](https://github.com/lupiq/relwolf/tree/main/e2e) use dedicated sandbox repositories.

Husky runs lint-staged before a commit and checks the message with commitlint. Start the subject with a capital letter.

See also [CONTRIBUTING.md](https://github.com/lupiq/relwolf/blob/main/CONTRIBUTING.md) and the
[security policy](https://github.com/lupiq/relwolf/blob/main/SECURITY.md).

Design decisions, architecture and extension notes are documented in
[AGENTS.md](https://github.com/lupiq/relwolf/blob/main/AGENTS.md).

## Dependency updates

[Renovate](https://docs.renovatebot.com/) (`renovate.json`) keeps dependencies, GitHub Actions and the Docker base image
up to date. Install the [Renovate GitHub App](https://github.com/apps/renovate) for the repository and allow squash
merging. Updates use the commit type `build`, which relwolf is configured to release as a patch
(`patch-types: [fix, build, docs]`). Minor and patch updates are merged automatically once CI is green; major updates need a manual merge. Related
packages (TypeScript, ESLint, Vitest, commitlint, Prettier, pnpm) are updated together.
