---
title: Frequently asked questions
description: Find quick answers about configuration files, merge methods, version overrides, self-hosted platforms and CI triggers.
---

# FAQ

## Do I need a relwolf.yaml?

No. Without one, relwolf releases a single root package and updates no version files. Add a [relwolf.yaml](/configuration/relwolf-yaml) to keep files such as `package.json` or `pom.xml` in sync, to release a monorepo or to change defaults.

## Do I need a cliff.toml?

No. Without one, git-cliff's built-in default configuration produces the changelog. Add a `cliff.toml` to control groups, templates and links, see [Changelog](/configuration/changelog#do-i-need-a-cliff-toml).

## What happens to commits that are not Conventional Commits?

In the default strategy they do not trigger a release, and with git-cliff's default configuration they are left out of the changelog. See [Version rules](/guide/version-rules) and [Commit messages](/guide/commit-messages).

## Can I edit the release notes before releasing?

Yes. The description of the release request contains a release title and a release text. Edit them before merging and relwolf uses your version for the release. See [How it works](/guide/how-it-works).

## Does relwolf push to my default branch?

No. relwolf writes the release commit to a separate branch through the provider API. Your default branch only changes when you merge the release request.

## Which merge method do I need?

Squash merging (GitLab: Fast-forward merge with Squash). relwolf assumes there are no merge commits. See [Getting started](/guide/getting-started#requirements).

## Does it work with self-managed GitLab, GitHub Enterprise, Gitea and Forgejo?

Yes. relwolf supports gitlab.com, self-managed GitLab, github.com, GitHub Enterprise, Gitea and Forgejo (including Codeberg). See [GitHub vs. GitLab vs. Gitea and Forgejo](/reference/github-vs-gitlab).

## Do I have to install Node.js?

No. relwolf is shipped as a Docker image for GitLab CI and as a GitHub Action, and git-cliff is bundled. See the [GitLab](/guide/gitlab), [GitHub](/guide/github) and [Gitea and Forgejo](/guide/gitea) guides.

## Can I force a version such as 1.0.0?

With Conventional Commits, use `RELWOLF_RELEASE_AS` or the action input `release-as`, without an empty commit. See [Controlling the next version](/guide/release-as).

## Can I release a monorepo?

Yes, with independent or linked versions and one release request or one per package. See [Monorepos](/configuration/monorepos).

## Why did my push not create a release request?

Usually there is no releasable commit since the last tag, or the job ran on a different branch. See [Troubleshooting](/reference/troubleshooting#nothing-happens).

## Why does CI not run on the release pull request on GitHub?

GitHub can require approval for pull request workflows triggered by `GITHUB_TOKEN`. Tag pushes with this token do not trigger workflows. Use a personal access token or a GitHub App token as `RELWOLF_TOKEN`, see [Troubleshooting](/reference/troubleshooting#no-ci-on-the-release-pull-request-github).
