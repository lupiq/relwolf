---
title: How release requests work
description: Follow both phases of a CI run, from tagging merged requests to preparing the next release. Learn how relwolf preserves edits and handles retries.
---

# How it works

A run on the configured release branch handles merged requests first. It can publish a release and open the next
request in the same job.

For example, [pull request #33](https://github.com/lupiq/relwolf/pull/33) updated four files for
[relwolf v0.14.0](https://github.com/lupiq/relwolf/releases/tag/v0.14.0). Compare the diff with the
[configuration used for that release](https://github.com/lupiq/relwolf/blob/v0.14.0/relwolf.yaml)
to see which version references relwolf managed.

<img src="/img/relwolf-flow.svg" class="rw-flow-light" width="720" height="612" loading="lazy" decoding="async" alt="Flowchart of a relwolf run: a push starts the CI job, which tags a merged release request if there is one, then prepares or updates the release request if there are releasable commits, and waits for a human to review and merge it." style="max-width:100%;height:auto" />
<img src="/img/relwolf-flow-dark.svg" class="rw-flow-dark" width="720" height="612" loading="lazy" decoding="async" alt="Flowchart of a relwolf run: a push starts the CI job, which tags a merged release request if there is one, then prepares or updates the release request if there are releasable commits, and waits for a human to review and merge it." style="max-width:100%;height:auto" />

## 1. Tag merged releases

Merge requests labelled `relwolf: pending` that were merged into the release branch get their tag created on the commit
the merge produced (the squash commit) and a release published. The notes are taken from the merge request description,
so you can edit them before merging. Afterwards the label is switched to `relwolf: tagged`.

Only merge requests from relwolf's own release branches (`relwolf/<branch>` or `relwolf/<branch>/<unit>`) in the same
project are tagged, because anyone who may set labels could otherwise publish a release for an arbitrary merge request.
Labelled merge requests from other branches or forks are skipped with a message in the job log.

If the merge commit is not yet in the history of this checkout, relwolf defers the request to a later run.
On a retry, relwolf reuses a tag on the correct commit and skips an existing release. If the tag already exists on another commit, the run
aborts instead of publishing a release for it.

## 2. Prepare the next release

With Conventional Commits, relwolf analyses each package since its highest reachable stable version.
If the [version rules](/guide/version-rules) call for a release, relwolf

- generates the new changelog entry with [git-cliff](https://git-cliff.org/),
- updates the version in the configured files,
- force-pushes a single commit to `relwolf/<branch>` through the API (the working tree is only touched by a
  [`pre-commit-script`](/configuration/relwolf-yaml#pre-commit-script) and reset afterwards),
- creates or updates the merge request `chore(release): Create release v1.2.3` labelled `relwolf: pending`.

Branch prefix, labels, title and body are [configurable](/configuration/relwolf-yaml#release-request). With several packages they
share one request by default; see [Monorepos](/configuration/monorepos) for separate requests and linked versions.

With [`strategy: changesets`](/configuration/changesets), the pending changesets replace the commit analysis and
git-cliff; the rest of the run is the same.

## Customising a release

The description of the release request contains a **release title** and a **release text**. Edit them before merging
to name the release and add a short Markdown introduction above the changelog. See
[Release title and text](/configuration/relwolf-yaml#release-title-and-text), including the optional random emoji.

## Reading the job log

The log starts with the relwolf version and explains how the next version was determined:

```text
[relwolf] Version 0.4.0
[relwolf] Loaded relwolf.yaml.
[relwolf] Release branch "main" on gitlab; 1 package: root.
[relwolf] Phase 1: tag merged release requests.
[relwolf] No merged release requests labelled "relwolf: pending".
[relwolf] Phase 2: prepare the next release.
[relwolf] Last stable release: v1.2.3.
[relwolf] Analysed 5 commits: 2 chore, 2 fix, 1 feat.
[relwolf] Found 1 feat commit, bumping minor: v1.2.3 -> v1.3.0
[relwolf] Release commit changes 2 file(s): CHANGELOG.md, package.json.
[relwolf] Created release request #12: https://gitlab.example.com/group/project/-/merge_requests/12
[relwolf] Done: nothing tagged; #12 created.
```

With several packages every line of the version analysis is prefixed with the package, e.g. `[api]`.

## Skipped pipelines

After loading configuration and provider credentials, relwolf skips tags, merge requests and other branches.
The `branch` option overrides GitLab’s `CI_DEFAULT_BRANCH` or the Actions default of `main`.

## The merge request is the state

The release merge request body stores the release notes (between hidden `relwolf:notes` markers), the base commit and
an optional [version request](/guide/release-as). If title and body are identical to the new result, nothing is
recommitted. No separate database is needed.

## Git access

The CI job provides a full git clone. relwolf uses the provider API for all remote writes. It also creates a local
lightweight tag if the tag from phase one is missing in the checkout, so phase two sees the new release. Only the [`pre-commit-script`](/configuration/relwolf-yaml#pre-commit-script)
and the [Changesets](/configuration/changesets) strategy write to the working tree, which is reset afterwards.

## Example timeline

```text
feat: Add search        → release MR "Create release v0.1.0" opened
fix: Fix typo           → release MR updated (still v0.1.0, changelog has both)
(release MR merged)     → tag v0.1.0 + release created
fix: Fix crash on start → release MR "Create release v0.1.1" opened
```
