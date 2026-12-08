---
title: GitHub vs. GitLab vs. Gitea and Forgejo
description: Differences between relwolf on GitHub, GitLab, Gitea and Forgejo - tokens, labels, merge strategies, releases and pre-release handling at a glance.
---

# GitHub, GitLab, Gitea and Forgejo

relwolf's hosting platform is an interface with three implementations (Gitea and Forgejo share one). The provider is
auto-detected from `GITLAB_CI`, `FORGEJO_ACTIONS` / `GITEA_ACTIONS` or `GITHUB_ACTIONS`, or set with
`RELWOLF_PROVIDER` (`gitlab`, `github`, `gitea` or `forgejo`).

| Topic                 | GitLab                                          | GitHub                                               | Gitea and Forgejo                                        |
| --------------------- | ----------------------------------------------- | ---------------------------------------------------- | -------------------------------------------------------- |
| Run relwolf with      | Docker image as `image:` of a CI job            | `lupiq/relwolf` GitHub Action (Linux runners)        | Docker image as `container:` of an Actions job           |
| Release request       | Merge request                                   | Pull request                                         | Pull request                                             |
| Token variable        | CI/CD variable `RELWOLF_TOKEN` (masked)         | Repository secret `RELWOLF_TOKEN`, passed as `token` | Repository secret `RELWOLF_TOKEN`, passed as `env`       |
| Token type            | Personal/project access token, scope `api`      | Personal access token, GitHub App or `GITHUB_TOKEN`  | Personal access token, `write:repository`, `write:issue` |
| Full clone            | `GIT_DEPTH: 0`                                  | `fetch-depth: 0`                                     | `fetch-depth: 0`                                         |
| Prevent parallel runs | `resource_group: relwolf`                       | `concurrency: group: release`                        | `concurrency: group: release`                            |
| Merge method          | Fast-forward merge + Squash                     | Squash merging only                                  | Squash merging only                                      |
| Force a version       | Run pipeline with variable `RELWOLF_RELEASE_AS` | Action input `release-as` (e.g. `workflow_dispatch`) | Environment variable `RELWOLF_RELEASE_AS`                |
| Draft request         | Title prefix `Draft:`                           | Draft pull request                                   | Title prefix `WIP:`                                      |
| Pre-release flag      | Not available (hint ignored)                    | Releases are flagged as pre-release                  | Releases are flagged as pre-release                      |
| Self-managed          | Supported (`CI_API_V4_URL`)                     | GitHub Enterprise via `GITHUB_API_URL`               | Always self-hosted or Codeberg (`GITHUB_API_URL`)        |

## Side-by-side setup

::: code-group

```yaml [GitLab]
relwolf:
  image: ghcr.io/lupiq/relwolf:0 # x-relwolf-major
  stage: release # add it to your `stages:` or use an existing stage such as deploy
  resource_group: relwolf
  variables:
    GIT_DEPTH: 0
  rules:
    - if: $CI_COMMIT_BRANCH == $CI_DEFAULT_BRANCH
  script:
    - relwolf
```

```yaml [GitHub]
name: Release
on:
  push:
    branches: [main]
concurrency:
  group: release
permissions:
  contents: write
  pull-requests: write
jobs:
  relwolf:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v7
        with:
          fetch-depth: 0
      - uses: lupiq/relwolf@v0 # x-relwolf-major
        with:
          token: ${{ secrets.RELWOLF_TOKEN }}
```

```yaml [Gitea / Forgejo]
name: Release
on:
  push:
    branches: [main]
concurrency:
  group: release
jobs:
  relwolf:
    runs-on: docker
    container:
      image: ghcr.io/lupiq/relwolf:0 # x-relwolf-major
    steps:
      - uses: actions/checkout@v7
        with:
          fetch-depth: 0
      - run: relwolf
        env:
          RELWOLF_TOKEN: ${{ secrets.RELWOLF_TOKEN }}
```

:::

relwolf releases itself with the GitHub provider (`.github/workflows/release.yml`).

See the [Gitea and Forgejo guide](/guide/gitea) for the details.

## Other platforms

The provider layer is replaceable: implement the `Provider` interface (`src/providers/types.ts`) and extend
`providers/index.ts`. See [Contributing](/development/contributing).
