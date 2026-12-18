---
title: Setup and release guides
description: Choose a CI platform, set up your first release and learn how to manage versions, pre-releases and existing changelogs.
---

# Guide

Start with your CI platform or [try the release workflow](https://lupiq.io/#demo) with sample commits.

## Set up

- [Getting started](/guide/getting-started): the concepts, the requirements and the quickest way to your first release
- [Set up with AI](/guide/ai-setup): let your AI agent analyze the repository and configure relwolf
- [GitLab](/guide/gitlab): set up the CI job
- [GitHub](/guide/github): set up the GitHub Action
- [Gitea and Forgejo](/guide/gitea): set up the Actions workflow

## Understand

- [How it works](/guide/how-it-works): the two phases of a run, the job log and where the state is kept
- [Version rules](/guide/version-rules): how Conventional Commits map to SemVer
- [Commit messages](/guide/commit-messages): best practices, ticket scopes and Git hooks
- [relwolf vs. release-please](/guide/comparison): what is different and which one fits your project

## Go further

- [Controlling the next version](/guide/release-as): force a version such as `1.0.0`
- [Pre-releases](/guide/pre-releases): `beta` and `rc` releases
- [Recipes](/guide/recipes): `relwolf.yaml` examples for Node.js, Maven, Python, Rust and more
- [Migrating changelogs](/guide/migrating): adopt relwolf in a project with history

Options, monorepos, version files and the changelog format are described in the [configuration](/configuration/)
section.
