---
title: Environment variables
description: All environment variables supported by relwolf - token, provider, API URL, release-as and CI context for GitLab, GitHub, Gitea and Forgejo.
---

# Environment variables

| Variable                                                                    | Purpose                                                                                                                                                                                                      |
| --------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `RELWOLF_TOKEN`                                                             | **Required.** Access token used for all API calls                                                                                                                                                            |
| `RELWOLF_PROVIDER`                                                          | `gitlab`, `github`, `gitea` or `forgejo`; auto-detected from `GITLAB_CI` / `FORGEJO_ACTIONS` / `GITEA_ACTIONS` / `GITHUB_ACTIONS`                                                                            |
| `RELWOLF_RELEASE_AS`                                                        | Forces the next version, see [Controlling the next version](/guide/release-as)                                                                                                                               |
| `RELWOLF_AI_API_KEY`                                                        | API key (`openai`, `anthropic`) or Copilot token (`copilot-cli`, alias `COPILOT_GITHUB_TOKEN`; `RELWOLF_COPILOT_CLI` sets the CLI path) for the [AI release notes](/configuration/ai-release-notes)          |
| `RELWOLF_AI_CLIENT_ID`, `RELWOLF_AI_CLIENT_SECRET`                          | OAuth 2.0 client credentials of the `openai` provider instead of `RELWOLF_AI_API_KEY`, when `token-url` is set                                                                                               |
| `RELWOLF_GENERATE_AI_RELEASE_NOTES`                                         | `true` generates the [AI release notes](/configuration/ai-release-notes#generating-on-request) in this run when `generate: manual` is configured                                                             |
| `RELWOLF_MESSAGE_WEBHOOK_URL`                                               | Webhook URL for the [messages](/configuration/messages) about created releases                                                                                                                               |
| `RELWOLF_GIT_CLIFF`                                                         | Path to a git-cliff executable instead of the bundled one                                                                                                                                                    |
| `GITLAB_TOKEN`, `GITHUB_TOKEN`, `GITEA_TOKEN`, `GITLAB_API_URL`             | Optional; passed to git-cliff, default to `RELWOLF_TOKEN` / `CI_API_V4_URL`. `GITHUB_TOKEN` is also used by the [changesets GitHub changelog](/configuration/changesets#changelog-generators)                |
| `CI_API_V4_URL`, `CI_PROJECT_ID`, `CI_COMMIT_BRANCH`, `CI_DEFAULT_BRANCH`   | GitLab CI (set by GitLab, works for gitlab.com and self-managed)                                                                                                                                             |
| `GITHUB_API_URL`, `GITHUB_REPOSITORY`, `GITHUB_REF_TYPE`, `GITHUB_REF_NAME` | GitHub Actions (set by GitHub); Gitea and Forgejo Actions set them too, plus `GITEA_ACTIONS` / `FORGEJO_ACTIONS`. Outside of Actions set them yourself, e.g. `GITHUB_API_URL=https://git.example.com/api/v1` |

The CI variables are provided by the platform; you normally only set `RELWOLF_TOKEN` (and optionally
`RELWOLF_RELEASE_AS`).
