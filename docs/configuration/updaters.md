---
title: Version file updaters
description: Update manifests and lockfiles or use JSONPath queries and marker comments to keep versions in sync across project files.
---

# Updaters

Updaters change the version in your project files in the release commit.

| Type           | Default path                  | What it changes                                                                                 |
| -------------- | ----------------------------- | ----------------------------------------------------------------------------------------------- |
| `package-json` | `package.json`                | the top-level `"version"` (and the lockfiles, see below)                                        |
| `pom-xml`      | `pom.xml`                     | the project's own `<version>` (not the parent's or any dependency's)                            |
| `gradle`       | `build.gradle`                | a top-level `version = '…'` / `version "…"` (Groovy/Kotlin DSL) or `version=…` in `.properties` |
| `pyproject`    | `pyproject.toml`              | `[project] version` (PEP 621) or `[tool.poetry] version`; dynamic versions are not supported    |
| `cargo`        | `Cargo.toml`                  | `[package] version` or `[workspace.package] version` (and its own entry in `Cargo.lock`)        |
| `dotnet`       | – (`path` needed)             | the first `<Version>` of a `.csproj` or `Directory.Build.props`                                 |
| `helm`         | `Chart.yaml`                  | `version` and, if present, `appVersion`                                                         |
| `json`         | – (`path` + `key` or `query`) | the string at a key path or JSONPath of any JSON file                                           |
| `yaml`         | – (`path` + `key` or `query`) | the scalar at a key path or JSONPath of any YAML file                                           |
| `toml`         | – (`path` + `key` or `query`) | the string at a key path or JSONPath of any TOML file                                           |
| `generic`      | – (`path` needed)             | the first version on every line containing a marker (see below)                                 |

Each updater takes a `path`, relative to the package; it is optional for types with a default path. The path may be a glob (e.g. `charts/*/Chart.yaml`); every tracked file that matches is updated, and a glob without match fails the run.

In monorepos, a file with the versions of several components uses [component markers](#component-markers-monorepos)
and the top-level `updaters`.

Updaters aim to preserve formatting. YAML queries can change whitespace when the document is written back. See [JSONPath queries](#jsonpath-queries).

## Lockfiles

Lockfiles that repeat the project's own version are updated together with the manifest, if they exist next to it:

| Updater        | Also updates                                                |
| -------------- | ----------------------------------------------------------- |
| `package-json` | `package-lock.json` and `npm-shrinkwrap.json` (both places) |
| `cargo`        | the package’s own entry in `Cargo.lock`                     |

A missing lockfile is skipped silently. Other lockfiles (`pnpm-lock.yaml`, `yarn.lock`, `poetry.lock`, `composer.lock`, `Gemfile.lock`) do not contain the version of the project itself, so there is nothing to update. To leave lockfiles alone:

```yaml [relwolf.yaml]
packages:
  '.':
    updaters:
      - type: package-json
        lockfiles: false
```

## Key paths

The `json`, `yaml` and `toml` updaters replace the string at a dotted `key` path. Array indices are not supported, and keys containing dots cannot be addressed; the `key` path of `yaml` only works for block-style YAML. Use a [`query`](#jsonpath-queries) for those cases.

```yaml [relwolf.yaml]
packages:
  '.':
    updaters:
      - type: yaml
        path: pubspec.yaml # Dart / Flutter
        key: version
      - type: json
        path: composer.json # PHP
        key: version
      - type: toml
        path: pyproject.toml
        key: tool.mytool.version
```

## JSONPath queries

Instead of `key`, the `json`, `yaml` and `toml` updaters accept a `query`: a [JSONPath (RFC 9535)](https://www.rfc-editor.org/rfc/rfc9535) that selects the string to replace. It can address array elements, keys containing dots and elements selected by a filter. `key` and `query` cannot be combined.

```yaml [relwolf.yaml]
packages:
  '.':
    updaters:
      - type: json
        path: package.json
        query: $.packages[0].version
      - type: yaml
        path: charts/values.yaml
        query: $.images[?@.name=='api'].tag
      - type: toml
        path: config.toml
        query: $.bin[?@.name=='cli'].version
```

Quote the query in YAML if it contains `:`, `#` or starts with a special character.

- The query must match **exactly one** string. No match, several matches and a match that is not a string fail the run.
- With `multi-match: true`, every match is updated; at least one match is still required.

  ```yaml [relwolf.yaml]
  packages:
    '.':
      updaters:
        - type: yaml
          path: values.yaml
          query: $..image.tag
          multi-match: true
  ```

- The query is evaluated against the parsed document, so the YAML updater also works with flow-style YAML (and then re-serializes the document: quotes, comments and layout are kept, but flow collections such as `{a: 1}` are written as `{ a: 1 }`). The TOML updater keeps comments and formatting. Multi-document YAML files are not supported.

## Generic updater

```yaml
image:
  tag: 1.2.3 # x-relwolf-version
```

The marker has to be the **last thing on the line** (usually in a comment, optionally before a closing `-->` or `*/`).
Its name selects the granularity of the first matching version on that line. A leading `v` is kept.

## Not needed or covered by `generic`

- **Go, Swift, Terraform modules:** the version lives only in the git tag; nothing to update.
- **Ruby gemspec / `version.rb`, Python `setup.py` / `setup.cfg` / `__init__.py`, Elixir `mix.exs`:** put the marker on the line with the version and list the file as `generic`:

  ```ruby
  VERSION = '1.2.3' # x-relwolf-version
  ```

## Partial markers

| Marker              | Replaces                            | Example           |
| ------------------- | ----------------------------------- | ----------------- |
| `x-relwolf-version` | the full version                    | `1.2.3` → `2.0.0` |
| `x-relwolf-minor`   | `MAJOR.MINOR`, not for pre-releases | `1.2` → `2.0`     |
| `x-relwolf-major`   | `MAJOR`, not for pre-releases       | `1` → `2`         |

Use the partial markers for references to floating tags:

::: code-group

```yaml [GitHub Action]
- uses: org/repo@v1 # x-relwolf-major
```

```yaml [Docker image]
image: org/repo:1.2 # x-relwolf-minor
```

```markdown [Markdown]
Download version 1.2.3 <!-- x-relwolf-version -->
```

:::

Pre-releases leave partial markers unchanged, because no floating tag exists for them.

## Component markers (monorepos)

In a [monorepo](/configuration/monorepos) a single file can contain the versions of several components, for example a
README with installation snippets or a deployment file with one image tag per service. Append `:<component>` to the
marker and list the file in the **top-level** `updaters` (outside `packages`):

```yaml [relwolf.yaml]
updaters: # top level, not inside a package
  - type: generic
    path: README.md # relative to the repository root, may be a glob
packages:
  '.':
    updaters: [{type: package-json}]
  services/api:
    component: api
  services/web:
    component: web
```

```markdown [README.md]
Install the CLI 1.4.0 <!-- x-relwolf-version:root -->

- API image `org/api:2.1.0` <!-- x-relwolf-version:api -->
- Web action `org/web@v3` <!-- x-relwolf-major:web -->
```

When `api` is released as `2.2.0`, only the API line changes. The other lines keep their versions until their
components are released. The job log names the components whose markers stayed unchanged.

- `<component>` is the `component` of a package. Use `root` for the package without a `component` (usually `.`).
  `root` is then reserved for that package, so no other package may be called `root`.
- All three markers accept the suffix: `x-relwolf-version:api`, `x-relwolf-minor:api` and `x-relwolf-major:api`.
  [Pre-releases](#partial-markers) leave the partial markers unchanged, as usual.
- The same end-of-line rules apply. The suffix follows the marker directly, without spaces, e.g.
  `# x-relwolf-version:api` or `<!-- x-relwolf-version:api -->`.
- A file is updated whenever **any** package is released, independent of where the file lives. Markers of packages
  that are not part of the release request stay unchanged.
- With `linked-versions`, all linked components get the same version anyway. With `separate-pull-requests`, each
  release request only updates the markers of its own packages.

The run fails if a file listed in the top-level `updaters`

- does not exist, or the glob matches no tracked file,
- contains no component marker,
- contains a marker without a component (`x-relwolf-version` alone is ambiguous there),
- refers to an unknown component (catches typos), or
- has a component marker on a line without a matching version, even if that component is not released now.

Top-level `updaters` only support `type: generic`; `key` and `lockfiles` are not available.

### Package updaters ignore component markers

The `generic` updaters inside `packages` are not affected by component markers. They update unsuffixed markers with the version of their own
package and skip markers with a component suffix, and a file they handle still needs at least one unsuffixed marker.

Do not list the same file both in a package and in the top-level `updaters`: the top-level updater rejects its
unsuffixed markers. Give every marker in such a file a component instead and list it only in the top-level `updaters`:

```yaml [services/api/deploy.yaml]
api: 2.1.0 # x-relwolf-version:api
web: 3.0.0 # x-relwolf-version:web
```
