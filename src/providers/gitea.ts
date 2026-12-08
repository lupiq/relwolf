import {HttpClient, type FetchLike} from './http.js';
import type {
  FileChange,
  LabelDefinition,
  Provider,
  ReleaseComment,
  ReleaseRequest,
} from './types.js';
import {ProviderError} from './types.js';

export interface GiteaOptions {
  /** e.g. https://gitea.example.com/api/v1 */
  apiUrl: string;
  /** "owner/name" */
  repository: string;
  token: string;
  /** Name shown in the log and in error hints: Gitea or Forgejo. */
  name?: 'gitea' | 'forgejo';
  fetch?: FetchLike;
  /** Time limit of every HTTP request attempt. */
  timeoutMs?: number;
}

interface GiteaLabel {
  id: number;
  name: string;
}

interface GiteaPull {
  number: number;
  title: string;
  body: string | null;
  html_url: string;
  state: string;
  merged?: boolean;
  merged_at?: string | null;
  merge_commit_sha?: string | null;
  labels: Array<GiteaLabel> | null;
  /** `repo` is null if the fork was deleted. */
  head: {ref: string; repo: {id: number} | null};
  base: {ref: string; repo: {id: number}};
}

/** Gitea and Forgejo have no draft flag in their API; a pull request is a draft if its title has such a prefix. */
const DRAFT_PREFIX = /^(?:wip:\s*|\[wip\]\s*)/i;

const withDraft = (title: string, draft: boolean): string =>
  draft && !DRAFT_PREFIX.test(title) ? `WIP: ${title}` : title;

function toReleaseRequest(pull: GiteaPull): ReleaseRequest {
  const state = pull.merged
    ? 'merged'
    : pull.state === 'open'
      ? 'open'
      : 'closed';

  return {
    id: pull.number,
    title: pull.title.replace(DRAFT_PREFIX, ''),
    body: pull.body ?? '',
    url: pull.html_url,
    state,
    labels: (pull.labels ?? []).map(label => label.name),
    draft: DRAFT_PREFIX.test(pull.title),
    mergeSha: pull.merge_commit_sha ?? undefined,
    sourceBranch: pull.head.ref,
    fork: pull.head.repo?.id !== pull.base.repo.id,
  };
}

/** Time the server needs to process the deletion of a branch. */
const SETTLE_MS = 2000;

const encodePath = (path: string): string =>
  path.split('/').map(encodeURIComponent).join('/');

const GITEA_TOKEN_HELP =
  'Use an access token with the scopes "write:repository" and "write:issue" (Settings > Applications) of a user ' +
  'with write access to the repository. The token of the Actions job (GITHUB_TOKEN) usually cannot create pull requests';

export function giteaHint(status: number): string | undefined {
  if (status === 401) {
    return 'The token was rejected. Check that it is valid, not expired or revoked.';
  }

  if (status === 403) {
    return `The token is not allowed to do this. ${GITEA_TOKEN_HELP}. Branch protection can also block the request.`;
  }

  if (status === 404) {
    return `The repository or resource was not found. The API answers 404 if the token cannot access the repository. ${GITEA_TOKEN_HELP}.`;
  }

  return undefined;
}

export class GiteaProvider implements Provider {
  readonly name: string;
  private readonly http: HttpClient;
  private readonly repo: string;
  private labelIds: Map<string, number> | undefined;

  constructor(options: GiteaOptions) {
    const [owner, name] = options.repository.split('/');

    if (!owner || !name) {
      throw new Error(
        `Invalid repository "${options.repository}", expected "owner/name"`,
      );
    }

    this.name = options.name ?? 'gitea';
    this.repo = `/repos/${encodeURIComponent(owner)}/${encodeURIComponent(name)}`;
    this.http = new HttpClient(
      options.apiUrl,
      {
        Authorization: `token ${options.token}`,
        Accept: 'application/json',
      },
      options.fetch,
      {
        hint: giteaHint,
        ...(options.timeoutMs ? {timeoutMs: options.timeoutMs} : {}),
      },
    );
  }

  /** Gitea addresses labels by id, so the repository's labels are loaded once and refreshed on a miss. */
  private async labelId(name: string, refresh = false): Promise<number> {
    if (!this.labelIds || refresh) {
      const labels = (await this.http.requestAll(`${this.repo}/labels`, {
        limit: '50',
      })) as Array<GiteaLabel>;

      this.labelIds = new Map(labels.map(label => [label.name, label.id]));
    }

    const id = this.labelIds.get(name);

    if (id === undefined) {
      if (!refresh) {
        return this.labelId(name, true);
      }

      throw new Error(`The label "${name}" does not exist in the repository.`);
    }

    return id;
  }

  async ensureLabel(label: LabelDefinition): Promise<void> {
    const labels = (await this.http.requestAll(`${this.repo}/labels`, {
      limit: '50',
    })) as Array<GiteaLabel>;

    if (labels.some(existing => existing.name === label.name)) {
      return;
    }

    await this.http.request('POST', `${this.repo}/labels`, {
      body: {
        name: label.name,
        color: label.color.startsWith('#') ? label.color : `#${label.color}`,
        description: label.description,
      },
      allow: [409, 422],
    });
    this.labelIds = undefined;
  }

  async commitFiles(options: {
    branch: string;
    baseSha: string;
    message: string;
    files: Array<FileChange>;
  }): Promise<void> {
    // There is no API to write trees and commits; only the "change files" endpoint, which commits on top of a branch.
    const files = await this.fileOperations(options.files, options.baseSha);
    const base = `relwolf-base/${options.baseSha.slice(0, 12)}-${Math.random().toString(36).slice(2, 8)}`;

    // Recent versions can force-push the commit to another branch, so the base commit is made available as a
    // throwaway branch. Gitea calls the option force_push, Forgejo force_overwrite_new_branch.
    await this.createBranch(base, options.baseSha);

    try {
      await this.http.request('POST', `${this.repo}/contents`, {
        body: {
          branch: base,
          new_branch: options.branch,
          force_push: true,
          force_overwrite_new_branch: true,
          message: options.message,
          files,
        },
      });
    } catch (error) {
      if (
        !(error instanceof ProviderError) ||
        error.status !== 422 ||
        !/already exists/i.test(error.message)
      ) {
        throw error;
      }

      await this.recreateBranch(options, files);
    } finally {
      await this.deleteBranch(base).catch(() => undefined);
    }
  }

  /**
   * Fallback for versions that cannot overwrite an existing branch: the branch is deleted and created again. Deleting
   * a branch closes its pull requests, which are reopened afterwards.
   */
  private async recreateBranch(
    options: {branch: string; baseSha: string; message: string},
    files: Array<unknown>,
  ): Promise<void> {
    const open = (
      (await this.http.requestAll(`${this.repo}/pulls`, {
        state: 'open',
        limit: '50',
      })) as Array<GiteaPull>
    ).filter(pull => pull.head.ref === options.branch);

    await this.deleteBranch(options.branch);
    // Older versions close the pull requests of a deleted branch in the background; give them time to finish.
    await new Promise(resolve => setTimeout(resolve, SETTLE_MS));
    await this.createBranch(options.branch, options.baseSha);
    await this.http.request('POST', `${this.repo}/contents`, {
      body: {branch: options.branch, message: options.message, files},
    });

    for (const pull of open) {
      await this.reopen(pull.number);
    }
  }

  private async reopen(id: number): Promise<void> {
    // Closing the pull requests of a deleted branch may be processed in the background and finish after the reopening.
    for (let attempt = 0; attempt < 5; attempt++) {
      await this.http.request('PATCH', `${this.repo}/pulls/${id}`, {
        body: {state: 'open'},
      });
      await new Promise(resolve => setTimeout(resolve, 500));

      const {data} = await this.http.request('GET', `${this.repo}/pulls/${id}`);

      if ((data as GiteaPull).state === 'open') {
        return;
      }
    }

    throw new Error(`Could not reopen pull request #${id}.`);
  }

  private async createBranch(name: string, sha: string): Promise<void> {
    await this.http.request('POST', `${this.repo}/branches`, {
      body: {new_branch_name: name, old_ref_name: sha},
    });
  }

  private async deleteBranch(name: string): Promise<void> {
    await this.http.request(
      'DELETE',
      `${this.repo}/branches/${encodePath(name)}`,
      {allow: [404]},
    );
  }

  private async fileOperations(
    files: Array<FileChange>,
    baseSha: string,
  ): Promise<Array<Record<string, string>>> {
    const operations = [];

    for (const file of files) {
      if (file.deleted) {
        operations.push({
          operation: 'delete',
          path: file.path,
          sha: await this.blobSha(file.path, baseSha),
        });
      } else {
        operations.push({
          operation: file.exists ? 'update' : 'create',
          path: file.path,
          content: Buffer.from(file.content, 'utf8').toString('base64'),
          ...(file.exists ? {sha: await this.blobSha(file.path, baseSha)} : {}),
        });
      }
    }

    return operations;
  }

  private async blobSha(path: string, ref: string): Promise<string> {
    const {data} = await this.http.request(
      'GET',
      `${this.repo}/contents/${encodePath(path)}`,
      {query: {ref}},
    );

    return (data as {sha: string}).sha;
  }

  async findOpenReleaseRequest(options: {
    sourceBranch: string;
    targetBranch: string;
  }): Promise<ReleaseRequest | null> {
    const pulls = (await this.http.requestAll(`${this.repo}/pulls`, {
      state: 'open',
      limit: '50',
    })) as Array<GiteaPull>;
    const pull = pulls.find(
      candidate =>
        candidate.head.ref === options.sourceBranch &&
        candidate.base.ref === options.targetBranch &&
        candidate.head.repo?.id === candidate.base.repo.id,
    );

    return pull ? toReleaseRequest(pull) : null;
  }

  async createReleaseRequest(options: {
    sourceBranch: string;
    targetBranch: string;
    title: string;
    body: string;
    labels: Array<string>;
    draft: boolean;
    assignees: Array<string>;
    reviewers: Array<string>;
  }): Promise<ReleaseRequest> {
    const labels = await Promise.all(
      options.labels.map(name => this.labelId(name)),
    );
    const {data} = await this.http.request('POST', `${this.repo}/pulls`, {
      body: {
        title: withDraft(options.title, options.draft),
        head: options.sourceBranch,
        base: options.targetBranch,
        body: options.body,
        labels,
        ...(options.assignees.length > 0 ? {assignees: options.assignees} : {}),
      },
    });

    const pull = data as GiteaPull;

    if (options.reviewers.length > 0) {
      await this.http.request(
        'POST',
        `${this.repo}/pulls/${pull.number}/requested_reviewers`,
        {body: {reviewers: options.reviewers}},
      );
    }

    return toReleaseRequest({
      ...pull,
      labels: options.labels.map((name, index) => ({
        id: labels[index] ?? 0,
        name,
      })),
    });
  }

  async updateReleaseRequest(
    id: number,
    options: {title: string; body: string; draft?: boolean},
  ): Promise<void> {
    await this.http.request('PATCH', `${this.repo}/pulls/${id}`, {
      body: {
        title: withDraft(options.title, options.draft ?? false),
        body: options.body,
      },
    });
  }

  async findComment(
    id: number,
    marker: string,
  ): Promise<ReleaseComment | null> {
    const comments = (await this.http.requestAll(
      `${this.repo}/issues/${id}/comments`,
      {limit: '50'},
    )) as Array<{id: number; body?: string | null}>;
    const found = comments.find(comment =>
      comment.body?.includes(`<!-- ${marker} `),
    );

    return found ? {id: found.id, body: found.body ?? ''} : null;
  }

  async saveComment(
    id: number,
    body: string,
    commentId?: number,
  ): Promise<void> {
    if (commentId === undefined) {
      await this.http.request('POST', `${this.repo}/issues/${id}/comments`, {
        body: {body},
      });
    } else {
      await this.http.request(
        'PATCH',
        `${this.repo}/issues/comments/${commentId}`,
        {body: {body}},
      );
    }
  }

  async closeReleaseRequest(id: number): Promise<void> {
    await this.http.request('PATCH', `${this.repo}/pulls/${id}`, {
      body: {state: 'closed'},
    });
  }

  async listMergedReleaseRequests(options: {
    targetBranch: string;
    label: string;
  }): Promise<Array<ReleaseRequest>> {
    const data = (await this.http.requestAll(`${this.repo}/pulls`, {
      state: 'closed',
      sort: 'recentupdate',
      limit: '50',
    })) as Array<GiteaPull>;

    return data
      .filter(
        pull =>
          pull.merged &&
          pull.base.ref === options.targetBranch &&
          (pull.labels ?? []).some(label => label.name === options.label),
      )
      .sort((a, b) => (a.merged_at ?? '').localeCompare(b.merged_at ?? ''))
      .map(toReleaseRequest);
  }

  async setLabels(
    id: number,
    options: {add: Array<string>; remove: Array<string>},
  ): Promise<void> {
    if (options.add.length > 0) {
      await this.http.request('POST', `${this.repo}/issues/${id}/labels`, {
        body: {
          labels: await Promise.all(
            options.add.map(name => this.labelId(name)),
          ),
        },
      });
    }

    for (const name of options.remove) {
      let labelId: number;

      try {
        labelId = await this.labelId(name);
      } catch {
        continue;
      }

      await this.http.request(
        'DELETE',
        `${this.repo}/issues/${id}/labels/${labelId}`,
        {allow: [404]},
      );
    }
  }

  async createTag(
    name: string,
    sha: string,
  ): Promise<{created: boolean; sha: string}> {
    const response = await this.http.request('POST', `${this.repo}/tags`, {
      body: {tag_name: name, target: sha},
      allow: [409],
    });

    if (response.status < 300) {
      return {created: true, sha};
    }

    return {created: false, sha: await this.tagCommit(name)};
  }

  /** The commit a tag points to; the API reports the commit also for annotated tags. */
  private async tagCommit(name: string): Promise<string> {
    const {data} = await this.http.request(
      'GET',
      `${this.repo}/tags/${encodePath(name)}`,
    );
    const sha = (data as {commit?: {sha?: string}} | null)?.commit?.sha;

    if (!sha) {
      throw new Error(
        `Could not determine the commit of the existing tag ${name}.`,
      );
    }

    return sha;
  }

  async releaseExists(tag: string): Promise<boolean> {
    const response = await this.http.request(
      'GET',
      `${this.repo}/releases/tags/${encodePath(tag)}`,
      {allow: [404]},
    );

    return response.status !== 404;
  }

  async createRelease(options: {
    tag: string;
    name: string;
    body: string;
    prerelease: boolean;
  }): Promise<void> {
    await this.http.request('POST', `${this.repo}/releases`, {
      body: {
        tag_name: options.tag,
        name: options.name,
        body: options.body,
        prerelease: options.prerelease,
      },
    });
  }
}
