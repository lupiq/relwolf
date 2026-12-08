# relwolf – notes for contributors and AI agents

Only things that are not enforced by ESLint, Prettier, commitlint or the type checker. User documentation lives in
`docs/` (VitePress) and `README.md`; keep them in sync with behaviour changes.

## Rules

- **Do not make assumptions on open design questions – ask.**
- Do not commit; the maintainer commits himself. After every implemented change, suggest a commit message that
  follows the commitlint rules (header at most 100 characters, subject starts with a capital letter, add a scope such
  as `ai-release-notes` where it makes sense). Check the suggestion with `echo "<message>" | npx commitlint` first.
- Everything (code, docs, commits, changelog) is in English.
- Pin dependency versions in `package.json` manually (no `^`/`~`; `pnpm add` ignores `save-exact`).
- Never bump the version in `package.json` or `src/app-version.ts` manually; relwolf's own release does it
  (`relwolf.yaml`). Every file containing an `x-relwolf-*` marker must be listed there as a `generic` updater.
- Behaviour changes need a test in the matching file under `test/`; `pnpm typecheck`, `pnpm lint`,
  `pnpm format:check`, `pnpm test` and `pnpm build` must stay clean (`pnpm docs:build` for docs changes).
- Every new feature (new platform, option, strategy, ...) must also update the `relwolf-setup` agent skill
  (`skills/relwolf-setup/`) and the corresponding docs (`docs/`, `README.md`), including `docs/guide/ai-setup.md` where
  the skill's scope changes.
- The Dockerfile cannot be verified by the test suite; check `docker build .` after changes.

## Design decisions

- Single command, no subcommands or CLI flags; configuration only via `relwolf.yaml` (strict schema), secrets and CI
  context via env vars.
- Git is used read-only; all writes (release commit, MR, labels, tags, releases) go through the `Provider` interface
  (`src/providers/types.ts`). Files are computed in memory; only the `pre-commit-script` and the changesets strategy
  write to the working tree (`withWorkingTree` in `src/release.ts`), which is reset afterwards.
- `strategy: changesets` (default `conventional-commits`) only branches at three seams: config validation
  (`checkStrategy`), package discovery at the start of `run()`, and `prepareChangesets` vs. `prepareConventional` in
  `src/release.ts`. All changesets code lives in `src/changesets.ts`, all changesets docs in
  `docs/configuration/changesets.md`. Changesets reads versions from `package.json`; tags are only an output.
- Gitea and Forgejo share one provider (`src/providers/gitea.ts`); their Actions also set the `GITHUB_*` variables, so
  `detectProvider` checks `FORGEJO_ACTIONS`/`GITEA_ACTIONS` before `GITHUB_ACTIONS`. The API has no git-data endpoints,
  so `commitFiles` uses the "change files" endpoint with a throwaway base branch and `force_push` (Gitea) /
  `force_overwrite_new_branch` (Forgejo). Never delete a release branch with an open pull request: it closes it. Older
  versions without that option fall back to delete, recreate and reopen. Labels are addressed by id.
- Requires a full clone; shallow clones abort with an error.
- The release MR body is the state store (notes, base sha, release-as, editable title/text between hidden
  `relwolf:*` markers). Identical title and body means "up to date".
- Merged MRs are found via the `relwolf: pending` label; the tag goes on the merge sha if it is an ancestor of HEAD,
  otherwise the MR is skipped until a later run. Labels are untrusted: MRs from forks or from source branches other
  than `<branch-prefix><branch>[/<unit>]` are skipped with a log message.
- The bump level comes from commits since the last **stable** tag; the changelog range starts at the last tag in
  pre-release mode, otherwise at the last stable tag.
- Tag and commit text from MR bodies is untrusted: tags go through `isValidReleaseTag`, `<!--` is escaped in notes.
- Changelog format is purely git-cliff configuration (`cliff.toml`).
- Updaters are pure `(content, version, file, key) => content` functions that keep formatting; lockfiles come via
  `companions()` in `src/updaters/index.ts`. The `query` option (JSONPath, `multi-match`) of json/yaml/toml goes through
  `src/updaters/query.ts` (`json-p3`); YAML is edited with `yaml`, TOML with `@decimalturn/toml-patch`.
- The job log should explain decisions (`plan.ts`), and HTTP errors carry provider-specific hints.
- Docker image: no `ENTRYPOINT` (GitLab overrides it), `relwolf` on the `PATH`, amd64 + arm64, pinned Copilot CLI
  (`@github/copilot`, same version as in the workflows) for the default AI release notes provider.

## Tooling quirks

- typescript-eslint does not support TS 7 yet: `typescript` is aliased to `@typescript/typescript6` and TS 7 is
  installed as `@typescript/native`. Drop the alias once typescript-eslint supports TS ≥ 7.1.
- `pnpm test:e2e` runs the same scenarios (`e2e/scenarios.ts`) against a sandbox project on gitlab.com
  (`GITLAB_E2E_TOKEN`, `GITLAB_E2E_PROJECT_ID`) and a sandbox repository on github.com (`GH_E2E_TOKEN`,
  `GH_E2E_REPOSITORY` as `owner/name`; Actions secrets cannot start with `GITHUB_`); see `e2e/`. Pass a test file to
  run one provider only. `e2e/gitea.e2e.test.ts` runs against any Gitea or Forgejo repository
  (`GITEA_E2E_TOKEN`, `GITEA_E2E_API_URL`, `GITEA_E2E_REPOSITORY`, `GITEA_E2E_FLAVOR`); `e2e/gitea-local.sh` starts a
  throwaway instance in Docker, and CI runs it against several versions. The AI release notes scenarios call the real
  Copilot CLI and are skipped without `COPILOT_GITHUB_TOKEN`. It is not part of `pnpm test`.
- Renovate (`renovate.json`) uses `build(deps)` commits for everything; related packages are grouped.

## Manual setup that cannot be committed

Pages source "GitHub Actions" + custom domain, GitHub App for the release token (variable `RELWOLF_APP_CLIENT_ID`, secret `RELWOLF_APP_PRIVATE_KEY`), secrets `GITLAB_E2E_TOKEN` and `GH_E2E_TOKEN` (fine-grained PAT on the sandbox repository: contents, pull requests and issues read/write; the repository needs squash merging enabled), secret `COPILOT_GITHUB_TOKEN` (fine-grained PAT of a Copilot subscriber with "Copilot Requests", for the AI release notes and their E2E scenarios), public GHCR package,
auto-delete head branches, Renovate GitHub App, squash merging.
