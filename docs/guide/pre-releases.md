---
title: Beta and release candidate versions
description: Publish numbered pre-releases with a beta or rc identifier and promote the changes to a stable release.
---

# Pre-releases

Set `prerelease: beta` to publish `1.3.0-beta.1`, `1.3.0-beta.2`, …

```yaml [relwolf.yaml]
prerelease: beta
```

- By default, another pre-release requires a releasable commit since the last pre-release.
  The counter starts at 1 when the base version or identifier changes.
- Removing the option graduates to the stable version (`1.3.0`) with the changelog covering everything since the last
  stable release.
- The bump level is always computed from the commits since the **last stable** tag; the changelog starts at the last tag
  (of any kind) while in pre-release mode.
- GitHub, Gitea and Forgejo mark the release as a pre-release. GitLab shows the version suffix but has no equivalent flag.
- [Partial version markers](/configuration/updaters#partial-markers) are left unchanged for pre-releases, because no
  floating tag exists for them.

| Step                                | Version        |
| ----------------------------------- | -------------- |
| `feat:` after `v1.2.0` with `beta`  | `1.3.0-beta.1` |
| another `fix:`                      | `1.3.0-beta.2` |
| remove `prerelease` and run relwolf | `1.3.0`        |

With [Changesets](/configuration/changesets#pre-releases), use the pre mode of changesets instead.
