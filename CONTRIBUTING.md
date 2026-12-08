# Contributing

Thanks for your interest in relwolf! Bug reports, ideas and pull requests are welcome.

## Setup

Requirements: Node.js 26 (see `.node-version`) and [pnpm](https://pnpm.io).

```sh
pnpm install
pnpm test
```

## Checks

These must pass before a pull request is merged (CI runs them as well):

| Command             | Purpose                        |
| ------------------- | ------------------------------ |
| `pnpm lint`         | ESLint                         |
| `pnpm format:check` | Prettier (`pnpm format` fixes) |
| `pnpm typecheck`    | TypeScript                     |
| `pnpm test`         | Unit and integration tests     |
| `pnpm build`        | Compile to `dist/`             |
| `pnpm docs:build`   | Build the documentation site   |

`pnpm test:coverage` creates a coverage report. `pnpm test:e2e` runs the GitLab, GitHub and Gitea/Forgejo end-to-end tests and
needs `GITLAB_E2E_TOKEN`, `GH_E2E_TOKEN` and `GITEA_E2E_*`; it is optional for contributors. Pass a file to run only one
provider, e.g. `pnpm test:e2e e2e/github.e2e.test.ts`. You do not need an account for Gitea and Forgejo:
`export $(e2e/gitea-local.sh forgejo 17) && pnpm test:e2e e2e/gitea.e2e.test.ts` starts a throwaway instance in Docker
(remove it with `docker rm -f relwolf-forgejo`). The AI release notes scenarios additionally need the Copilot CLI and
`COPILOT_GITHUB_TOKEN` and are skipped without it.

When you change behaviour, add or adjust a test in the matching file under `test/`. When you add or change a
configuration option, update `docs/` and `AGENTS.md` as well.

## Commits

Commit messages follow [Conventional Commits](https://www.conventionalcommits.org) (checked by commitlint). The
subject starts with a capital letter, e.g. `feat: Add dry-run mode`. relwolf releases itself from these messages:

| Type                    | Release |
| ----------------------- | ------- |
| `feat`                  | minor   |
| `fix`, `build`, `docs`  | patch   |
| `!` / `BREAKING CHANGE` | major   |

Other types (`test`, `chore`, `ci`, `refactor`, …) do not trigger a release.

The `commit-msg` hook also spell-checks the message with [cspell](https://cspell.org) and rejects the commit on
unknown words. Add legitimate project terms to `words` in `cspell.json`.

Pull requests are squash-merged, so the pull request title must be a valid Conventional Commit as well.

## Code style

- TypeScript, everything (code, docs, commits) in English.
- Curly braces on every `if`, a blank line before `return` and between statements. ESLint and Prettier enforce this.
- Only comment code that needs clarification.

See [AGENTS.md](AGENTS.md) for the architecture and the design decisions.

## Security

Please report vulnerabilities privately, see [SECURITY.md](SECURITY.md).
