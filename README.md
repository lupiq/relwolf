<img src="docs/public/logo.svg" alt="" width="68" />

# relwolf

Open-source release automation for **GitHub, GitLab, Gitea and Forgejo**.

relwolf runs in CI, determines the next version from Conventional Commits or Changesets, and opens a pull or merge
request with the changelog and configured version updates. Merge it and the next run tags the merge commit and
publishes the release.

[![CI](https://github.com/lupiq/relwolf/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/lupiq/relwolf/actions/workflows/ci.yml)
[![Coverage](https://codecov.io/gh/lupiq/relwolf/graph/badge.svg)](https://codecov.io/gh/lupiq/relwolf)
[![Latest release](https://img.shields.io/github/v/release/lupiq/relwolf)](https://github.com/lupiq/relwolf/releases/latest)
[![License: MIT](https://img.shields.io/github/license/lupiq/relwolf)](LICENSE)

[Documentation](https://relwolf.lupiq.io/) · [Try the playground](https://lupiq.io/#demo) ·
[Configuration](https://relwolf.lupiq.io/configuration/relwolf-yaml) ·
[GitHub Marketplace](https://github.com/marketplace/actions/relwolf-release-bot)

## How it works

With the default Conventional Commits strategy, each push to the release branch updates the same request.

```text
Last release                   v1.2.3
fix: Handle empty results      → v1.2.4 proposed
feat: Add search filters       → v1.3.0 proposed
Merge the request              → v1.3.0 published on the next run
```

<img src="docs/public/img/release-example.png" width="760" alt="Illustration of relwolf releasing itself. The proposed minor update from v0.13.0 to v0.14.0 changes four files and publishes the release for commit 596b087." />

See [relwolf’s own configuration](relwolf.yaml), the [actual request](https://github.com/lupiq/relwolf/pull/33) and [resulting release](https://github.com/lupiq/relwolf/releases/tag/v0.14.0).
The request holds the release state, including the title and introduction you can edit before merging.
You only need one CI job. There’s no service or database to host.

If you’re looking for a [release-please alternative](https://relwolf.lupiq.io/guide/comparison), relwolf
supports the same pull request workflow on GitHub, Gitea and Forgejo and uses merge requests on GitLab.
You can also [version packages with Changesets](https://relwolf.lupiq.io/configuration/changesets) and
[customise the changelog with git-cliff](https://relwolf.lupiq.io/configuration/changelog).

## Quick start

1. Enable squash merging and fetch the full Git history with tags.
2. Pick the job for your platform below. Store the token as a CI secret.
3. Push a `fix:` or `feat:` commit to the release branch. Check the proposed version and changelog before merging.

The Actions examples assume `main`. For another branch, change the workflow trigger and set `branch` in
`relwolf.yaml`. GitLab uses `CI_DEFAULT_BRANCH` by default.

### GitHub Actions

Create a repository secret named `RELWOLF_TOKEN` with a fine-grained personal access token that can write contents and pull requests. For an organisation, consider a [GitHub App](https://relwolf.lupiq.io/guide/github#alternative-github-app) to generate a short-lived token in the job.

Add `.github/workflows/release.yml`:

```yaml
name: Release
on:
  push:
    branches: [main]
concurrency:
  group: release
permissions:
  contents: read
jobs:
  relwolf:
    runs-on: ubuntu-latest # Linux runners only
    steps:
      - uses: actions/checkout@v7
        with:
          fetch-depth: 0 # relwolf needs the full history and all tags
      - uses: lupiq/relwolf@v0 # x-relwolf-major
        with:
          token: ${{ secrets.RELWOLF_TOKEN }}
```

Use the [GitHub guide](https://relwolf.lupiq.io/guide/github) to choose a token. With the built-in
`GITHUB_TOKEN`, pull request workflows can require approval and tag pushes won’t start downstream workflows.

<details>
<summary>GitLab CI</summary>

Set the merge method to _Fast-forward merge_ with _Squash_, create a personal or project access token with the `api`
scope (role Developer or higher) and add it as a masked CI/CD variable `RELWOLF_TOKEN`. Then add to `.gitlab-ci.yml`:

```yaml
relwolf:
  image: ghcr.io/lupiq/relwolf:0 # x-relwolf-major
  stage: deploy # choose a stage in your pipeline
  resource_group: relwolf
  variables:
    GIT_DEPTH: 0 # relwolf needs the full history and all tags
  rules:
    - if: $CI_COMMIT_BRANCH == $CI_DEFAULT_BRANCH
  script:
    - relwolf
```

More details: [GitLab guide](https://relwolf.lupiq.io/guide/gitlab).

</details>

<details>
<summary>Gitea and Forgejo Actions</summary>

Create a personal access token with `write:repository` and `write:issue` and store it as the secret
`RELWOLF_TOKEN`. Then add a workflow (`.gitea/workflows/release.yml` or `.forgejo/workflows/release.yml`):

```yaml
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

More details: [Gitea and Forgejo guide](https://relwolf.lupiq.io/guide/gitea).

</details>

### Set up with your AI agent

Install the optional [relwolf-setup skill](https://relwolf.lupiq.io/guide/ai-setup) and ask your agent to set up
relwolf. It inspects your repository and proposes the CI job and configuration for review.

```sh
npx skills add lupiq/relwolf
```

## Configuration

Without a configuration file, relwolf releases one root package and writes `CHANGELOG.md`. To also update
`package.json` and its npm lockfile, create `relwolf.yaml` at the repository root.

```yaml
# yaml-language-server: $schema=https://relwolf.lupiq.io/schema.json
packages:
  '.':
    updaters:
      - type: package-json
```

### Version rules

The highest applicable bump since the last stable tag wins. Without a stable tag, the calculation starts at
`0.0.0` unless you configure `initial-version`.

| Commit                                                      | Default bump                 |
| ----------------------------------------------------------- | ---------------------------- |
| `fix:`                                                      | Patch                        |
| `feat:`                                                     | Minor                        |
| `feat!:` or a valid header with a `BREAKING CHANGE:` footer | Major, or minor before 1.0.0 |
| Other non-breaking commits                                  | None                         |

[Customise the rules](https://relwolf.lupiq.io/guide/version-rules), [force a version](https://relwolf.lupiq.io/guide/release-as)
or [publish pre-releases](https://relwolf.lupiq.io/guide/pre-releases).

## Further reading

- [Changesets](https://relwolf.lupiq.io/configuration/changesets) for JavaScript workspaces that use change files.
- [Monorepos](https://relwolf.lupiq.io/configuration/monorepos) for independent packages, linked versions and separate requests.
- [Updaters](https://relwolf.lupiq.io/configuration/updaters) for manifests, lockfiles, JSONPath and version markers.
- [Changelog templates](https://relwolf.lupiq.io/configuration/changelog), [AI release notes](https://relwolf.lupiq.io/configuration/ai-release-notes) and [notifications](https://relwolf.lupiq.io/configuration/messages).
- [Migrate existing tags and changelogs](https://relwolf.lupiq.io/guide/migrating) when adopting relwolf.
- [Docker image](https://relwolf.lupiq.io/reference/docker-image), [environment variables](https://relwolf.lupiq.io/reference/environment-variables) and [troubleshooting](https://relwolf.lupiq.io/reference/troubleshooting).

## Contributing

Contributions are welcome. Development setup, scripts and conventions are described in
[CONTRIBUTING.md](CONTRIBUTING.md); design decisions and maintainer notes are in [AGENTS.md](AGENTS.md). Security issues:
see [SECURITY.md](SECURITY.md).

## License

relwolf is developed by [lupiq](https://lupiq.com) and released under the [MIT License](LICENSE).
