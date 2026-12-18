# Gitea and Forgejo Actions

Works with Gitea 1.22+ and Forgejo 11+ (including Codeberg). relwolf is not published as an action here; run the Docker
image as the job container. Create `.gitea/workflows/release.yml` (Forgejo also reads `.forgejo/workflows/`; Gitea also
reads `.github/workflows/`) or add the job to an existing workflow.

```yaml
name: Release
on:
  push:
    branches: [main] # the default branch
concurrency:
  group: release
jobs:
  relwolf:
    runs-on: docker # a label of the user's runner, ask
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

- Ask for the runner label (`runs-on`) and reuse the checkout action version used elsewhere in the repository.
- Forgejo resolves short action names on its own server, Gitea on github.com; use the full URL if the action is not
  found.
- Keep `:0 # x-relwolf-major` as written unless https://relwolf.lupiq.io/guide/gitea shows a newer major.
- The platform, API URL and repository are detected from the Actions environment. Outside of Actions set
  `RELWOLF_PROVIDER` (`gitea` or `forgejo`), `GITHUB_API_URL`, `GITHUB_REPOSITORY`, `GITHUB_SERVER_URL`,
  `GITHUB_REF_TYPE=branch` and `GITHUB_REF_NAME` alongside `RELWOLF_TOKEN`.
- Optional secrets go into the `env:` of the step: `COPILOT_GITHUB_TOKEN`, `RELWOLF_AI_API_KEY`,
  `RELWOLF_MESSAGE_WEBHOOK_URL`, `RELWOLF_RELEASE_AS` (add a `workflow_dispatch` trigger for forcing a version).
- A `pre-commit-script` runs in the same image (Node, npm, git, POSIX shell); other tools must be installed in an
  earlier step of the job or run via `npx --yes <tool>`.
- No draft pull requests: a draft release request is marked with the title prefix `WIP:`.

## Token (manual)

Personal access token of a user with write access, stored as the repository secret `RELWOLF_TOKEN`, with the
permissions `write:repository` and `write:issue`. The job token (`GITHUB_TOKEN`) is not recommended.

## Repository settings (manual)

Allow squash merging only; enable _Delete branch after merge_ and Actions for the repository.
