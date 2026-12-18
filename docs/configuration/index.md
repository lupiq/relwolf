---
title: Configuration overview
description: Find settings for release requests, version files, monorepos, changelogs, Changesets, AI release notes and notifications.
---

# Configuration

relwolf is configured through a single optional file, `relwolf.yaml`, in the repository root. There are no CLI flags;
secrets and CI context come from [environment variables](/reference/environment-variables).

- [relwolf.yaml](/configuration/relwolf-yaml): all options at a glance, the pre-commit script and editor completion
- [Monorepos](/configuration/monorepos): several packages, component tags and linked versions
- [Updaters](/configuration/updaters): update the version in `package.json`, `pom.xml`, Gradle, `pyproject.toml`,
  `Cargo.toml`, Helm charts and any other file
- [Changelog (git-cliff)](/configuration/changelog): format of the changelog and release notes
- [Changesets](/configuration/changesets): let Changesets decide versions and changelogs instead of Conventional
  Commits
- [AI release notes](/configuration/ai-release-notes): optional AI-generated release notes for every release
- [Messages](/configuration/messages): notify Slack, Microsoft Teams or a custom webhook when relwolf publishes a release
