---
title: relwolf.yaml reference
description: Look up global and package options, defaults, template placeholders and the pre-commit script. Enable editor completion with the JSON schema.
---

# relwolf.yaml

`relwolf.yaml` in the repository root is optional. Without it, relwolf releases a single root package without file
updaters. Everything is configured through this file; there are no CLI flags. Secrets and CI context come from
[environment variables](/reference/environment-variables).

Start with the smallest configuration that fits your project. This example adds an npm manifest updater and
treats `build` commits as patches alongside `fix`. The [options table](#options) lists the defaults.

```yaml [relwolf.yaml]
# yaml-language-server: $schema=https://relwolf.lupiq.io/schema.json
patch-types: [fix, build]
packages:
  '.':
    updaters:
      - type: package-json
```

Paths of package updaters and the changelog are relative to the package path; paths of the top-level `updaters` are
relative to the repository root. Unknown keys are rejected.

## Pre-commit script

`pre-commit-script` is the path (relative to the repository root) of a script in the working tree. Once relwolf has
computed the release files (changelog, version updates, lockfiles), it writes them into the working tree, runs the
script in the repository root and commits everything that changed afterwards, including new files. Use it for steps
relwolf cannot do itself, for example formatting the generated changelog:

```sh [scripts/format.sh]
#!/bin/sh
set -e
pnpm run format
```

- The script is executed directly: it needs a shebang line and the executable bit (`chmod +x`).
- Install what the script needs (dependencies, tools) in your pipeline before relwolf runs; relwolf does not.
- The script gets the environment of the job without `RELWOLF_TOKEN`, `GITHUB_TOKEN`, `GITLAB_TOKEN` and `GITEA_TOKEN` by default. Set `pre-commit-script-tokens: true` if the script needs them. Other variables, including `CI_JOB_TOKEN`, AI keys and webhook URLs, remain available. Run only trusted scripts.
- Run relwolf on a clean checkout. It aborts if a release file has uncommitted changes. Other uncommitted changes are
  neither committed nor touched.
- Afterwards the working tree is reset to `HEAD`; the changes only exist in the release commit.
- A non-zero exit code aborts the run. With Conventional Commits, deleting or renaming files also aborts the run. Changesets can delete consumed changesets.
- Files are committed as UTF-8 text; binary files are not supported.

## Editor completion

A JSON Schema of the file is published at `https://relwolf.lupiq.io/schema.json` and listed in
[SchemaStore](https://www.schemastore.org/). Editors with SchemaStore support (VS Code with the Red Hat YAML extension,
IntelliJ, …) pick it up automatically for `relwolf.yaml` and `relwolf.yml`; no editor configuration is needed. The relwolf CLI itself reads only `relwolf.yaml`.

To pin the schema explicitly (e.g. in editors without SchemaStore), add this as the first line of the file:

```yaml [relwolf.yaml]
# yaml-language-server: $schema=https://relwolf.lupiq.io/schema.json
```

## Options

| Key                        | Level           | Default                                                       | Description                                                                                                                              |
| -------------------------- | --------------- | ------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------- |
| `packages`                 | global          | single root package (`.`)                                     | Map of paths to [package settings](/configuration/monorepos)                                                                             |
| `strategy`                 | global          | `conventional-commits`                                        | `changesets` lets [Changesets](/configuration/changesets) decide versions and changelogs                                                 |
| `branch`                   | global          | GitLab’s `CI_DEFAULT_BRANCH` or `main`                        | Branch to release from. Also set the CI trigger to this branch                                                                           |
| `cliff-config`             | global          | git-cliff discovery                                           | Path to a git-cliff config                                                                                                               |
| `rewrite-changelog`        | global          | `false`                                                       | Rewrite changelogs if the git-cliff config changed, see [Changelog](/configuration/changelog#rewrite-the-whole-changelog)                |
| `pre-commit-script`        | global          | none                                                          | Script run before the release commit, see [Pre-commit script](#pre-commit-script)                                                        |
| `pre-commit-script-tokens` | global          | `false`                                                       | Pass the tokens to the pre-commit-script, see [Pre-commit script](#pre-commit-script)                                                    |
| `pull-request-title`       | global          | `chore(release): Create release ${tags}`                      | Title template, see [below](#title-and-commit-message)                                                                                   |
| `patch-types`              | global          | `[fix]`                                                       | Commit types that trigger a patch release                                                                                                |
| `minor-types`              | global          | `[feat]`                                                      | Commit types that trigger a minor release                                                                                                |
| `exclude-paths`            | global          | none                                                          | Globs (from the repo root) whose changes never count                                                                                     |
| `bootstrap-sha`            | global          | none                                                          | Start of the history for packages without a tag                                                                                          |
| `tag-template`             | global          | `${component}-v${version}`                                    | Tag format, see below                                                                                                                    |
| `release-name`             | global          | `${tag}`                                                      | Title of the created releases                                                                                                            |
| `release-emoji`            | global          | `false`                                                       | Random emoji in front of the release title, see [below](#release-title-and-text)                                                         |
| `branch-prefix`            | global          | `relwolf/`                                                    | Prefix of the release branch                                                                                                             |
| `labels`                   | global          | `relwolf: pending` / `relwolf: tagged`                        | Labels `pending` and `tagged`                                                                                                            |
| `draft`                    | global          | `false`                                                       | Open the release request as draft                                                                                                        |
| `no-changes-text`          | global          | `No changes, version bumped to stay in sync.`                 | Text for packages without changes (linked versions)                                                                                      |
| `changelog-links`          | global          | `false`                                                       | Link the changelogs of all other packages in the root changelog, see [Changelog](/configuration/changelog#links-to-component-changelogs) |
| `changelog-links-text`     | global          | `For changes to individual components, see their changelogs:` | Text above the links                                                                                                                     |
| `assignees`                | global          | none                                                          | Usernames, set when the request is created                                                                                               |
| `reviewers`                | global          | none                                                          | Usernames, set when the request is created                                                                                               |
| `ai-release-notes`         | global          | disabled                                                      | AI generated release notes, see [AI release notes](/configuration/ai-release-notes)                                                      |
| `messages`                 | global          | none                                                          | Messages about created releases, see [Messages](/configuration/messages)                                                                 |
| `http-timeout`             | global          | `120`                                                         | Seconds an API request attempt may take (1–3600); timed out requests except POST are retried                                             |
| `release-commit-message`   | global          | the title                                                     | Commit message of the release commit                                                                                                     |
| `pull-request-body`        | global          | built in                                                      | Body template, see [Body](#body)                                                                                                         |
| `separate-pull-requests`   | global          | `false`                                                       | One request per package, see [Monorepos](/configuration/monorepos)                                                                       |
| `linked-versions`          | global          | `false`                                                       | Packages sharing one version, see [Monorepos](/configuration/monorepos)                                                                  |
| `linked-tags`              | global          | `per-package`                                                 | `single`: one tag and release per linked group                                                                                           |
| `updaters`                 | global          | none                                                          | `generic` updaters for [component markers](/configuration/updaters#component-markers-monorepos)                                          |
| `prerelease`               | global, package | none                                                          | [Pre-release](/guide/pre-releases) identifier                                                                                            |
| `bump-minor-pre-major`     | global, package | `true`                                                        | Breaking changes only bump minor before `1.0.0`                                                                                          |
| `component`                | package         | none                                                          | Tag prefix, see [Monorepos](/configuration/monorepos)                                                                                    |
| `changelog-path`           | package         | `CHANGELOG.md`                                                | Changelog file, relative to the package                                                                                                  |
| `changelog-title`          | package         | from the git-cliff header                                     | Replaces the leading `# ` heading of the changelog; `${component}` is replaced by the component                                          |
| `initial-version`          | package         | computed from `0.0.0`                                         | First version if no stable tag exists                                                                                                    |
| `updaters`                 | package         | none                                                          | [Files to update](/configuration/updaters)                                                                                               |

## Commit types

`patch-types` and `minor-types` are complete lists (they replace the defaults, so list `fix` again if you want to keep
it). A type may only be in one list. Breaking changes take precedence over both lists. By default they bump minor before 1.0.0 and major afterwards.
`exclude-paths` are globs such as `docs/**`; commits that only touch them are ignored for the version and the changelog.
`bootstrap-sha` is used for the bump calculation while a package has no stable tag: the history up to and including that commit is ignored.

## Tags and release names

`tag-template` contains `${version}` exactly once and may contain `${component}` (once). Without a component, the
placeholder and the separator behind it are dropped, so the default yields `v1.2.3` or `api-v1.2.3`. With several
packages the template must contain `${component}`, unless
[`linked-tags: single`](/configuration/monorepos#linked-versions) leaves only one package that gets tags. Only letters, digits and `._/@-` are allowed as literal characters.

`release-name` supports `${tag}`, `${version}` (without prefix) and `${component}`.

## Release request

`branch-prefix`, `labels`, `draft`, `assignees` and `reviewers` configure the request. `draft` and the people are only
applied when the request is created; relwolf keeps a draft state and never touches assignees afterwards.
Usernames are resolved by the provider; unknown users fail the run.

`no-changes-text` is written below the changelog entry (above a horizontal rule that ends the entry) and into the
release notes of a package that was only released to follow the version of linked packages. Set it to an empty string
to leave such entries as git-cliff renders them. The AI release notes files (`ai-release-notes.additional-files`) get
the text as well, without calling the AI.

### Release title and text

The default body contains two editable blocks, **Release title** and **Release text**. Edit them in the description
of the release request to individualise the releases:

- The title is a template with `${tag}`, `${version}` and `${component}` and applies to every release in the request.
  It starts as your `release-name`. With `release-emoji: true` it is prefixed with a random emoji (only objects, nature
  and food, no people or animals), for example `🚀 ${tag}`. The emoji is chosen once when the request is created and differs from the last 60 releases; later
  updates keep whatever the block contains.
- The text is Markdown and is added above the changelog notes of every release. HTML comments are ignored, so the
  initial hint adds nothing. Leave the block as it is to add no text.
- Your edits survive updates of the request; only the changelog notes are regenerated.

Custom `pull-request-body` templates need the `${release}` placeholder to offer these blocks, and `release-emoji`
requires it.

### Title and commit message

`pull-request-title` sets the title of the release request. It is also the message of the release commit, unless
`release-commit-message` is set (same placeholders, may span several lines).

| Placeholder  | Replaced with                                                                               |
| ------------ | ------------------------------------------------------------------------------------------- |
| `${tags}`    | All tags of the release, comma separated, e.g. `v1.2.3` or `v1.2.3, api-v0.4.0`             |
| `${version}` | The bare version (`1.2.3`) if a single package is released, otherwise the same as `${tags}` |

```yaml [relwolf.yaml]
pull-request-title: 'chore: Release ${version}'
```

Unknown placeholders fail the run. Keep a type that does not bump the version (`chore`, `docs`, …); a `feat` or `fix`
title would count as a releasable commit once the release is squash-merged.

### Body

`pull-request-body` is a complete template with the placeholders `${tags}`, `${version}`, `${releases}` (bullet list),
`${hint}` (note about `RELWOLF_RELEASE_AS`, otherwise empty), `${release}` (the editable release title and text, see
[above](#release-title-and-text)) and `${notes}` (the release notes, required exactly once).
The markers relwolf needs to track the release are always appended.

For example, this template keeps the version hint and editable blocks.

```yaml [relwolf.yaml]
pull-request-body: |
  Release ${tags}

  ${hint}
  ${release}
  ${notes}
```

## Typical setups

::: code-group

```yaml [Node.js]
packages:
  '.':
    updaters:
      - type: package-json
```

```yaml [Maven]
packages:
  '.':
    updaters:
      - type: pom-xml
```

```yaml [Gradle]
packages:
  '.':
    updaters:
      - type: gradle
```

```yaml [Helm / generic]
packages:
  '.':
    updaters:
      - type: generic
        path: deploy/values.yaml
```

:::
