---
title: Release automation with Gitea and Forgejo Actions
description: Set up a runner, token and container job to publish releases on Gitea or Forgejo, including Codeberg.
---

# Automate releases with Gitea and Forgejo Actions {#gitea-and-forgejo}

Run relwolf in an Actions workflow on [Gitea](https://about.gitea.com) or [Forgejo](https://forgejo.org),
including [Codeberg](https://codeberg.org). Each push to your release branch can update a pull request with
the proposed version and changelog. After you squash-merge it, the next run creates the tag and release.
relwolf selects the API options for your platform automatically.

The [`relwolf-setup` skill](/guide/ai-setup) can create the files of this guide for you.

::: warning Verified against the API, not against a runner
The provider was developed against the OpenAPI specification and tested against real Gitea and Forgejo instances
(Docker), but the workflow below could not be tested on an Actions runner. If something does not work, please
[open an issue](https://github.com/lupiq/relwolf/issues).
:::

## Supported versions

| Platform | Versions                                         |
| -------- | ------------------------------------------------ |
| Gitea    | 1.22 and newer (CI runs against 1.25 and latest) |
| Forgejo  | 11 and newer (CI runs against 17)                |

Gitea and Forgejo have no API to create a commit from a tree. relwolf therefore creates the release commit through the
_change files_ endpoint. Recent versions can overwrite the release branch directly. On older ones relwolf deletes and
recreates the branch and reopens the release pull request, which Gitea and Forgejo close when the branch disappears.
This only matters when the release pull request is updated; it is handled automatically.

## 1. Create a token

Create a **personal access token** and store it as the repository secret **`RELWOLF_TOKEN`**. Use _Settings →
Applications → Generate New Token_ with the permissions:

- `write:repository` (push the release branch, create tags and releases)
- `write:issue` (labels, comments, assignees and the release pull request)

The token of the user must be able to write to the repository. The job token (`GITHUB_TOKEN`) is not recommended: it
cannot create pull requests everywhere, and events created with it do not trigger other workflows.

## 2. Repository settings

- Allow **squash merging** only.
- Enable _Delete branch after merge_ (_Settings → Repository → Pull requests_).
- Enable Actions for the repository.

## 3. Add the workflow

The Actions provider defaults to `main`. For a different release branch, change `on.push.branches` **and**
set [`branch` in relwolf.yaml](/configuration/relwolf-yaml#options) to the same name.

relwolf is not published as an action for Gitea and Forgejo. Run the [Docker image](/reference/docker-image) as the job
container; it contains `git` and `relwolf` on the `PATH`.

```yaml [.gitea/workflows/release.yml]
name: Release
on:
  push:
    branches: [main]
concurrency:
  group: release
jobs:
  relwolf:
    runs-on: docker # a label of your runner
    container:
      image: ghcr.io/lupiq/relwolf:0 # x-relwolf-major
    steps:
      - uses: https://github.com/actions/checkout@v7
        with:
          fetch-depth: 0 # relwolf needs the full history and all tags
      - run: relwolf
        env:
          RELWOLF_TOKEN: ${{ secrets.RELWOLF_TOKEN }}
```

Forgejo reads workflows from `.forgejo/workflows/` (and `.gitea/workflows/`), Gitea from `.gitea/workflows/` (and
`.github/workflows/`).

Actions of Gitea and Forgejo set the `GITHUB_*` variables as well as their own marker (`GITEA_ACTIONS`,
`FORGEJO_ACTIONS`). relwolf checks these markers first, so it detects the right platform, the API URL and the
repository by itself. Outside of Actions set `RELWOLF_PROVIDER` to `gitea` or `forgejo` and provide
`GITHUB_API_URL` (e.g. `https://git.example.com/api/v1`), `GITHUB_REPOSITORY` (`owner/name`), `GITHUB_SERVER_URL` and
`RELWOLF_TOKEN`. Set `GITHUB_REF_TYPE=branch` and `GITHUB_REF_NAME` to the checked-out release branch
as well, or the job will skip the release.

::: warning Where `uses:` is resolved
Forgejo resolves short action names such as `actions/checkout` on its own server (`code.forgejo.org`), Gitea on
`github.com` by default. Use a full URL if the action cannot be found, or check out the repository with `git` yourself.
:::

::: tip Image tags
`:1` follows the latest stable release of major version 1. Use `:1.2` or `:1.2.3` to pin more strictly. See
[Docker image](/reference/docker-image).
:::

## 4. Configure (optional)

Add a [`relwolf.yaml`](/configuration/relwolf-yaml) to the repository root to update version files, set a pre-release
channel or configure a monorepo.

## 5. AI release notes (optional)

The image contains the GitHub Copilot CLI, so the default provider of the
[AI release notes](/configuration/ai-release-notes) works without installing anything. Store a fine-grained personal
access token of a Copilot subscriber with the account permission **Copilot Requests** as the secret
`COPILOT_GITHUB_TOKEN` and pass it as an environment variable of the `relwolf` step. For `provider: openai` or
`anthropic` use `RELWOLF_AI_API_KEY` instead.

## Forcing a version

Add a `workflow_dispatch` trigger and pass `RELWOLF_RELEASE_AS` to the step, see
[Controlling the next version](/guide/release-as).

## Differences to GitHub and GitLab

- Gitea and Forgejo have no draft pull requests. A draft release request is marked with the prefix `WIP:` in its title.
- The release request is labelled like on the other platforms (`relwolf: pending`, `relwolf: tagged`). Labels are
  created automatically.
- Reviewers and assignees are set through the API; an unknown user name is reported as an error.

## What you will see

For example, a patch after `v1.2.2` on `main` produces the following results.

- A pull request `chore(release): Create release v1.2.3` from `relwolf/main`, labelled `relwolf: pending`.
- On the next run after merging, the tag `v1.2.3`, a release with the changelog entry and the label `relwolf: tagged`.
