---
title: Release automation with GitHub Actions
description: Configure a GitHub App or token, add the relwolf Action and publish GitHub releases from merged pull requests.
---

# Automate releases with GitHub Actions {#github}

Run the relwolf Action on each push to your release branch. It opens a pull request with the next version
and changelog. Squash-merge it and the next run tags the merge commit and publishes a GitHub release.

The Action runs in a Docker container and requires a **Linux runner**. Choose a token below based on whether
you need other workflows to run on the release pull request or tag.

::: tip Set up with your AI agent
The [`relwolf-setup` skill](/guide/ai-setup) can create the files of this guide for you.
:::

## 1. Create a token

The example uses a fine-grained personal access token stored in the repository secret **`RELWOLF_TOKEN`**.
You can also generate an installation token during the job or use the built-in token.

| Token                   | Permissions                                                                                                                          | Notes                                                                                        |
| ----------------------- | ------------------------------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------- |
| Personal access token   | _contents_ and _pull requests_ write                                                                                                 | Recommended: CI runs on the release pull request and the tag push triggers other workflows   |
| GitHub App token        | _Contents_ and _Pull requests_ read and write                                                                                        | Like a personal access token, but not tied to a person, see [below](#alternative-github-app) |
| Built-in `GITHUB_TOKEN` | `contents: write`, `pull-requests: write`, and _Allow GitHub Actions to create and approve pull requests_ in the repository settings | Pull request workflows can require approval. Tag pushes do not trigger workflows.            |

For the built-in token, pass <code v-pre>${{ secrets.GITHUB_TOKEN }}</code> as the action’s `token` input and grant both
write permissions in the workflow. GitHub requires approval for workflow runs triggered by opening, updating
or reopening a pull request with this token. Use an App or personal token for automatic checks and downstream
tag workflows. See [GitHub’s event rules](https://docs.github.com/en/actions/how-tos/write-workflows/choose-when-workflows-run/trigger-a-workflow).

### Alternative: GitHub App

A GitHub App is a good alternative to a personal access token: the release pull requests are authored by the app
(`your-app[bot]`) instead of a person, so maintainers can review and merge them. Tokens of an app also trigger other
workflows.

1. Open _Settings → Developer settings → GitHub Apps → New GitHub App_. Do this in the settings of the **organization**
   if the repository belongs to one, otherwise the app can only be installed on your personal account.
2. Enter a unique name (e.g. `acme-relwolf`, the name of your organization plus `relwolf`) and any homepage URL.
3. Disable _Webhook → Active_.
4. Set the repository permissions _Contents_ and _Pull requests_ (also covers labels and assignees) to _Read and write_.
5. Under _Where can this GitHub App be installed?_ choose _Only on this account_ and create the app.
6. Copy the **Client ID** from the app page and store it as the repository variable `RELWOLF_APP_CLIENT_ID`.
7. Click _Generate a private key_ and store the content of the downloaded `.pem` file as the repository secret
   `RELWOLF_APP_PRIVATE_KEY`.
8. Open _Install App_ in the app settings and install it on the repository.

Then generate a token in the workflow with
[`actions/create-github-app-token`](https://github.com/actions/create-github-app-token):

```yaml
- uses: actions/create-github-app-token@v3
  id: app-token
  with:
    client-id: ${{ vars.RELWOLF_APP_CLIENT_ID }}
    private-key: ${{ secrets.RELWOLF_APP_PRIVATE_KEY }}
- uses: lupiq/relwolf@v0 # x-relwolf-major
  with:
    token: ${{ steps.app-token.outputs.token }}
```

## 2. Repository settings

- Allow **squash merging** only.
- Enable _Automatically delete head branches_.

## 3. Add the workflow

The Actions provider defaults to `main`. For a different release branch, change `on.push.branches` **and**
set [`branch` in relwolf.yaml](/configuration/relwolf-yaml#options) to the same name.

```yaml [.github/workflows/release.yml]
name: Release
on:
  push:
    branches: [main]
concurrency:
  group: release
permissions:
  contents: read
jobs:
  relwolf:
    runs-on: ubuntu-latest # Linux runners only (Docker container action)
    steps:
      - uses: actions/checkout@v7
        with:
          fetch-depth: 0 # relwolf needs the full history and all tags
      - uses: lupiq/relwolf@v0 # x-relwolf-major
        with:
          token: ${{ secrets.RELWOLF_TOKEN }}
```

The action runs the Docker image of the same version. A major tag such as `@v1` follows the latest stable release of
that major version; use an exact tag such as `@v1.2.3` to pin.

## 4. Configure (optional)

Add a [`relwolf.yaml`](/configuration/relwolf-yaml) to the repository root to update version files, set a pre-release
channel or configure a monorepo.

## 5. AI release notes (optional)

The Docker image contains the GitHub Copilot CLI, so the default provider of the
[AI release notes](/configuration/ai-release-notes) works without installing anything. Store a fine-grained personal
access token of a Copilot subscriber with the account permission **Copilot Requests** as the secret
`COPILOT_GITHUB_TOKEN` and pass it to the step as an environment variable (the action has no input for it):

```yaml
- uses: lupiq/relwolf@v0 # x-relwolf-major
  with:
    token: ${{ secrets.RELWOLF_TOKEN }}
  env:
    COPILOT_GITHUB_TOKEN: ${{ secrets.COPILOT_GITHUB_TOKEN }}
```

For `provider: openai` or `anthropic` pass `RELWOLF_AI_API_KEY` the same way.

## Action inputs

| Input        | Required | Description                                                                                   |
| ------------ | -------- | --------------------------------------------------------------------------------------------- |
| `token`      | yes      | Access token for all API calls (becomes `RELWOLF_TOKEN`)                                      |
| `release-as` | no       | Forces the version of the next release, see [Controlling the next version](/guide/release-as) |

## Forcing a version

Add a manual trigger to the workflow above and pass the new input to the action.

```yaml
on:
  push:
    branches: [main]
  workflow_dispatch:
    inputs:
      release-as:
        description: 'Force the next version, e.g. 1.0.0 ("auto" removes a request)'
        required: false
        default: ''
concurrency:
  group: release
permissions:
  contents: read
jobs:
  relwolf:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v7
        with:
          fetch-depth: 0
      - uses: lupiq/relwolf@v0 # x-relwolf-major
        with:
          token: ${{ secrets.RELWOLF_TOKEN }}
          release-as: ${{ inputs.release-as }}
```

Then start the workflow from the _Actions_ tab, or with `gh workflow run release.yml -f release-as=1.0.0`.

## What you will see

For example, a patch after `v1.2.2` on `main` produces the following results.

- A pull request `chore(release): Create release v1.2.3` from `relwolf/main`, labelled `relwolf: pending`.
- On the next run after merging, the tag `v1.2.3`, a GitHub release with the changelog entry and the label `relwolf: tagged`.
