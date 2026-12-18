---
title: Getting started
description: Set up a CI job for GitHub, GitLab, Gitea or Forgejo, review your first version bump and verify the release after merging.
---

# Getting started

relwolf runs as a single CI job. It proposes a version and changelog in a **release request**.
You review it in your usual pull request or merge request view. After you merge, the next run tags the
merge commit and publishes the release.

[Try the playground](https://lupiq.io/#demo) to see how `fix:` and `feat:` change the proposed version
without connecting a repository.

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

## Your first release

1. Follow the setup guide for your platform. Alternatively, the [setup skill](/guide/ai-setup) can propose
   the files for you. You still need to configure the token and merge settings.
2. Choose the release branch. GitLab defaults to `CI_DEFAULT_BRANCH`. GitHub, Gitea and Forgejo default
   to `main`. For a different branch, update the CI trigger and set `branch` in `relwolf.yaml`.
3. Check your [existing tags](/guide/migrating) before the first run. Without a matching tag, relwolf
   considers the whole eligible history. The default strategy writes `CHANGELOG.md`. Configure
   [updaters](/configuration/updaters) to change version files too.
4. Push a releasable change. In a fresh project, a single `feat: Add search` proposes `v0.1.0` with
   the defaults. If you use [Changesets](/configuration/changesets), commit a changeset instead.
5. Review the diff and release notes. Squash-merge the request, then check the next CI log, the new tag
   and the release on your platform. If anything is missing, see [Troubleshooting](/reference/troubleshooting).

## Next steps

- Learn [how it works](/guide/how-it-works) and which [commits bump what](/guide/version-rules).
- Add a [relwolf.yaml](/configuration/relwolf-yaml) to update version files such as `package.json` or `pom.xml`.
