import {GiteaProvider} from './gitea.js';
import {GitHubProvider} from './github.js';
import {GitLabProvider} from './gitlab.js';
import type {FetchLike} from './http.js';
import type {Provider} from './types.js';

export interface ProviderContext {
  provider: Provider;
  /** Branch the CI job runs for; empty for non-branch pipelines (tags, merge requests). */
  currentBranch: string;
  defaultBranch?: string | undefined;
}

function required(env: NodeJS.ProcessEnv, name: string): string {
  const value = env[name];

  if (!value) {
    throw new Error(
      name === 'RELWOLF_TOKEN'
        ? 'Missing required environment variable RELWOLF_TOKEN. Create an access token and provide it as a masked CI/CD variable (GitLab) or as the "token" input of the action (GitHub, Gitea, Forgejo), see https://relwolf.lupiq.io/guide/gitlab, https://relwolf.lupiq.io/guide/github and https://relwolf.lupiq.io/guide/gitea.'
        : `Missing required environment variable ${name}. It is set by the CI platform; is relwolf running inside a CI job?`,
    );
  }

  return value;
}

export type ProviderName = 'gitlab' | 'github' | 'gitea' | 'forgejo';

const PROVIDER_NAMES: ReadonlyArray<ProviderName> = [
  'gitlab',
  'github',
  'gitea',
  'forgejo',
];

export function detectProvider(env: NodeJS.ProcessEnv): ProviderName {
  const explicit = env.RELWOLF_PROVIDER;

  if (explicit) {
    const name = PROVIDER_NAMES.find(candidate => candidate === explicit);

    if (!name) {
      throw new Error(
        `RELWOLF_PROVIDER must be "gitlab", "github", "gitea" or "forgejo", got "${explicit}"`,
      );
    }

    return name;
  }

  if (env.GITLAB_CI) {
    return 'gitlab';
  }

  // Forgejo and Gitea Actions set the GitHub variables as well, so they have to be checked first.
  if (env.FORGEJO_ACTIONS) {
    return 'forgejo';
  }

  if (env.GITEA_ACTIONS) {
    return 'gitea';
  }

  if (env.GITHUB_ACTIONS) {
    return 'github';
  }

  throw new Error(
    'Could not detect the CI provider; set RELWOLF_PROVIDER to "gitlab", "github", "gitea" or "forgejo"',
  );
}

export interface ProviderOptions {
  fetch?: FetchLike;
  /** Time limit of every HTTP request attempt. */
  timeoutMs?: number;
}

export function createProviderFromEnv(
  env: NodeJS.ProcessEnv,
  options: ProviderOptions = {},
): ProviderContext {
  const token = required(env, 'RELWOLF_TOKEN');

  const name = detectProvider(env);

  if (name === 'gitlab') {
    return {
      provider: new GitLabProvider({
        apiUrl: required(env, 'CI_API_V4_URL'),
        projectId: required(env, 'CI_PROJECT_ID'),
        token,
        ...options,
      }),
      currentBranch: env.CI_COMMIT_BRANCH ?? '',
      defaultBranch: env.CI_DEFAULT_BRANCH,
    };
  }

  if (name === 'gitea' || name === 'forgejo') {
    const apiUrl =
      env.FORGEJO_API_URL ?? env.GITEA_API_URL ?? env.GITHUB_API_URL;

    if (!apiUrl) {
      throw new Error(
        `Missing the API URL of ${name}. It is set as GITHUB_API_URL (and ${name === 'forgejo' ? 'FORGEJO' : 'GITEA'}_API_URL) by the Actions runner; set it to e.g. https://${name}.example.com/api/v1 when running elsewhere.`,
      );
    }

    return {
      provider: new GiteaProvider({
        apiUrl,
        repository: required(
          {
            ...env,
            GITHUB_REPOSITORY:
              env.GITHUB_REPOSITORY ??
              env.FORGEJO_REPOSITORY ??
              env.GITEA_REPOSITORY,
          },
          'GITHUB_REPOSITORY',
        ),
        token,
        name,
        ...options,
      }),
      currentBranch:
        env.GITHUB_REF_TYPE === 'branch' ? (env.GITHUB_REF_NAME ?? '') : '',
    };
  }

  return {
    provider: new GitHubProvider({
      apiUrl: env.GITHUB_API_URL ?? 'https://api.github.com',
      repository: required(env, 'GITHUB_REPOSITORY'),
      token,
      ...options,
    }),
    currentBranch:
      env.GITHUB_REF_TYPE === 'branch' ? (env.GITHUB_REF_NAME ?? '') : '',
  };
}
