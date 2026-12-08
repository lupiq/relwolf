---
title: Getting started with relwolf
description: Automate releases from Conventional Commits. relwolf opens a release merge request with changelog and version bump, then tags and publishes on merge.
---

# Getting started

relwolf follows the workflow of Google's [release-please](https://github.com/googleapis/release-please):

1. On every push to the default branch, relwolf reads the
   [Conventional Commits](https://www.conventionalcommits.org/) since the last release and determines the next
   [SemVer](https://semver.org/) version.
2. It opens (or updates) a **release merge request** from the branch `relwolf/<branch>` (for example `relwolf/main`)
   into the default branch. It contains the updated changelog and the new version in your project files.
3. When that merge request is merged, relwolf **tags** the resulting commit on the default branch (`v1.2.3`) and creates
   a **release** whose description is the changelog entry.

relwolf runs once per job (no daemon, no webhooks) and is shipped as a Docker image, so it can be used directly as the
`image:` of a GitLab CI job, as the container of a Gitea or Forgejo Actions job, or through the GitHub Action.

Prefer to describe changes in changeset files instead of commit messages? With
[`strategy: changesets`](/configuration/changesets), [Changesets](https://changesets.dev) decides versions and
changelogs, and relwolf takes care of the release merge request, tags and releases.

::: tip Set up with your AI agent
The [`relwolf-setup` skill](/guide/ai-setup) analyzes your repository (single project or monorepo), asks for your
preferences and creates `relwolf.yaml` and the CI job for you.
:::

## Choose your platform

|             | GitLab                             | GitHub                        | Gitea and Forgejo                               |
| ----------- | ---------------------------------- | ----------------------------- | ----------------------------------------------- |
| How to run  | Docker image as the image of a job | `lupiq/relwolf` GitHub Action | Docker image as the container of an Actions job |
| Release     | Merge request                      | Pull request                  | Pull request                                    |
| Setup guide | [GitLab guide](/guide/gitlab)      | [GitHub guide](/guide/github) | [Gitea and Forgejo guide](/guide/gitea)         |

See [GitHub vs. GitLab vs. Gitea and Forgejo](/reference/github-vs-gitlab) for all differences. Coming from release-please? See
[relwolf vs. release-please](/guide/comparison).

## Requirements

- Squash merging (GitLab: _Fast-forward merge_ with _Squash_). relwolf assumes there are no merge commits.
- A full git clone with all tags. relwolf aborts with a clear error on shallow clones.
- An access token with permission to push the branch `relwolf/<branch>`, create merge requests, tags and releases.
- Commits following [Conventional Commits](https://www.conventionalcommits.org/) (not needed with
  [Changesets](/configuration/changesets)).

## Next steps

- Set up the [GitLab](/guide/gitlab) or [GitHub](/guide/github) job.
- Learn [how it works](/guide/how-it-works) and which [commits bump what](/guide/version-rules).
- Add a [relwolf.yaml](/configuration/relwolf-yaml) to update version files such as `package.json` or `pom.xml`.
