---
title: Docker image
description: The public relwolf Docker image on ghcr.io - tags, platforms and usage as image of a GitLab CI job or as container of a Gitea or Forgejo Actions job.
---

# Docker image

`ghcr.io/lupiq/relwolf` (linux/amd64, linux/arm64), built by GitHub Actions on every release tag. The image is public and
contains Node.js 26, git, the [GitHub Copilot CLI](/configuration/ai-release-notes#provider) (for the optional AI release notes) and relwolf with git-cliff. When running relwolf without the image, Node.js 26 or newer is required.

| Tag            | Meaning                                |
| -------------- | -------------------------------------- |
| `latest`       | latest stable release                  |
| `X.Y.Z`        | exact version (also pre-releases)      |
| `X.Y`          | latest stable patch of a minor version |
| `X`            | latest stable minor of a major version |
| `sha-<commit>` | a specific build                       |

```yaml
image: ghcr.io/lupiq/relwolf:0 # x-relwolf-major
```

The image has **no `ENTRYPOINT`** (GitLab overrides it), and `relwolf` is on the `PATH`. On Gitea and Forgejo use it as
`container: image:` of an Actions job, see [Gitea and Forgejo](/guide/gitea).

::: info
relwolf detects the provider and branch from CI environment variables, so it is meant to run inside CI jobs.
:::
