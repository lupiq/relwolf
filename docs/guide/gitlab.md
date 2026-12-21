---
title: Release automation with GitLab CI
description: Create a GitLab token, configure squash merging and run relwolf on GitLab.com or a self-managed instance.
---

# Automate releases with GitLab CI {#gitlab}

Add a Docker job to `.gitlab-ci.yml` to calculate the next [semantic version](/guide/version-rules) from
Conventional Commits. Review the changelog in a merge request. After you squash-merge it, the next pipeline
creates the tag and GitLab release. The same job runs on GitLab.com and self-managed GitLab.

If you’ve used release-please on GitHub, [compare the two workflows](/guide/comparison) before choosing your
merge settings.

::: tip Set up with your AI agent
The [`relwolf-setup` skill](/guide/ai-setup) can create the files of this guide for you.
:::

## 1. Create a token

Create a **personal or project access token** with the `api` scope and role Developer or higher. It must be able to push
the release branch (`relwolf/<branch>`, e.g. `relwolf/main`), create merge requests, tags and releases.

Store it as a masked CI/CD variable named **`RELWOLF_TOKEN`** (required; relwolf aborts without it). GitLab exposes
CI/CD variables to the job as environment variables, so the job needs no further configuration for it.

## 2. Project settings

- Merge method **Fast-forward merge** with **Squash** enabled (relwolf assumes there are no merge commits).
- _Delete source branch_ as default is recommended.

## 3. Add the job

```yaml [.gitlab-ci.yml]
relwolf:
  image: ghcr.io/lupiq/relwolf:0 # x-relwolf-major
  stage: release # add it to your `stages:` or use an existing stage such as deploy
  resource_group: relwolf
  variables:
    GIT_DEPTH: 0 # relwolf needs the full history and all tags
  rules:
    - if: $CI_COMMIT_BRANCH == $CI_DEFAULT_BRANCH
  script:
    - relwolf
```

If you set `branch` in `relwolf.yaml`, update the job rule to match that branch as well.

The image has no `ENTRYPOINT`, so `relwolf` is simply a command on the `PATH`. `resource_group` prevents two relwolf
jobs from running at the same time.

::: tip Image tags
`:1` follows the latest stable release of major version 1. Use `:1.2` or `:1.2.3` to pin more strictly. See
[Docker image](/reference/docker-image).
:::

## 4. Configure (optional)

Add a [`relwolf.yaml`](/configuration/relwolf-yaml) to the repository root to update version files, set a pre-release channel or
configure a monorepo.

## 5. AI release notes (optional)

The image contains the GitHub Copilot CLI, so the default provider of the [AI release notes](/configuration/ai-release-notes)
works without installing anything. Store a fine-grained personal access token of a Copilot subscriber with the account
permission **Copilot Requests** as a masked CI/CD variable `COPILOT_GITHUB_TOKEN`. For `provider: openai` or `anthropic`
use `RELWOLF_AI_API_KEY` instead.

## Forcing a version

Run a pipeline manually (_Build → Pipelines → Run pipeline_) on the default branch with the variable
`RELWOLF_RELEASE_AS=1.0.0`. See [Controlling the next version](/guide/release-as).

## What you will see

For example, a patch after `v1.2.2` on `main` produces the following results.

- A merge request `chore(release): Create release v1.2.3` from `relwolf/main`, labelled `relwolf: pending`.
- On the next run after merging, the tag `v1.2.3`, a GitLab release with the changelog entry and the label `relwolf: tagged`.
