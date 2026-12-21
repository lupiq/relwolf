---
title: Version rules for Conventional Commits
description: See which commits trigger a patch, minor or major release, how reverts work and what changes before version 1.0.0.
---

# How Conventional Commits determine the next version {#version-rules}

By default, relwolf takes the highest version bump across all eligible commits since the last stable tag.
For example, a `fix:` and a `feat:` after `v1.2.3` together propose `v1.3.0`. See how to
[write commit messages](/guide/commit-messages) or use [Changesets](/configuration/changesets) to specify
the bump in a file instead.

| Commit                                   | Bump  |
| ---------------------------------------- | ----- |
| `feat!:`, `fix(x)!:`, `BREAKING CHANGE:` | major |
| `feat:`                                  | minor |
| `fix:`                                   | patch |
| everything else                          | none  |

::: tip Customisable types
The table shows the defaults. Use [`minor-types` and `patch-types`](/configuration/relwolf-yaml#commit-types) to change which
commit types trigger a minor or patch release, e.g. `patch-types: [fix, build]`. Breaking changes take precedence over both lists, subject to the 0.x rule below.
:::

- Before `1.0.0` a breaking change only bumps the minor version (`bump-minor-pre-major`, default `true`).
- Without a stable tag the first release is calculated from `0.0.0` (`feat` → `0.1.0`, `fix` → `0.0.1`), unless
  `initial-version` is set.
- Tags are `v1.2.3` by default; the format is set by [`tag-template`](/configuration/relwolf-yaml#tags-and-release-names).
- Only commits touching a package's path count for that package; `exclude-paths` can ignore further paths.
- Reverted commits do not count: a commit with a header such as `Revert "feat: Add search"` cancels an earlier
  commit in the same range. relwolf matches Git’s `This reverts commit <sha>` line first. Without it, relwolf
  matches the nearest older commit with the quoted subject. A `revert:` header alone does not do this. If nothing else is releasable, an open release merge request is closed.
  Both commits are also left out of the changelog.

## Examples

[Try these commit types](https://lupiq.io/#demo) in the Conventional Commits playground.

| Last tag | Commits since                                                 | Next version | Why                         |
| -------- | ------------------------------------------------------------- | ------------ | --------------------------- |
| `v1.2.3` | `fix: Fix typo`                                               | `1.2.4`      | patch                       |
| `v1.2.3` | `fix: Fix typo`, `feat: Add search`                           | `1.3.0`      | highest bump wins           |
| `v1.2.3` | `feat!: Remove legacy API`                                    | `2.0.0`      | breaking change             |
| `v0.4.0` | `feat!: Remove legacy API`                                    | `0.5.0`      | `bump-minor-pre-major`      |
| `v0.4.0` | `feat!: Remove legacy API` with `bump-minor-pre-major: false` | `1.0.0`      | breaking change bumps major |
| none     | `feat: Add search`                                            | `0.1.0`      | computed from `0.0.0`       |
| `v1.2.3` | `docs: Update readme`, `chore: Update deps`                   | none         | nothing releasable          |
| `v1.2.3` | `build: Update base image` with `patch-types: [fix, build]`   | `1.2.4`      | custom patch type           |

Use [`RELWOLF_RELEASE_AS`](/guide/release-as) to override the computed version.

How to write commit messages that work well with these rules: [Commit messages](/guide/commit-messages).
