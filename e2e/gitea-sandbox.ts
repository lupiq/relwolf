import {rmSync} from 'node:fs';
import {parseConfig} from '../src/config.js';
import {GiteaProvider} from '../src/providers/gitea.js';
import {HttpClient} from '../src/providers/http.js';
import {run, type RunResult} from '../src/release.js';
import {
  checkoutBranch,
  MAIN,
  newBranchName,
  PENDING_LABEL,
  type ReleaseRequestInfo,
  type Sandbox,
  sleep,
  timeoutFetch,
} from './sandbox.js';

const encodePath = (value: string): string =>
  value.split('/').map(encodeURIComponent).join('/');

/** A dedicated Gitea or Forgejo repository used as a sandbox; both share the same API. */
export class GiteaSandbox implements Sandbox {
  private readonly http: HttpClient;
  private readonly repo: string;
  private readonly dirs: Array<string> = [];
  private repositoryUrl = '';

  constructor(
    private readonly apiUrl: string,
    private readonly token: string,
    private readonly repository: string,
    readonly flavor: 'gitea' | 'forgejo' = 'gitea',
  ) {
    const [owner, name] = repository.split('/');

    this.repo = `/repos/${encodeURIComponent(owner ?? '')}/${encodeURIComponent(name ?? '')}`;
    this.http = new HttpClient(
      apiUrl,
      {Authorization: `token ${token}`, Accept: 'application/json'},
      timeoutFetch,
    );
  }

  static fromEnv(env: NodeJS.ProcessEnv): GiteaSandbox {
    const token = env.GITEA_E2E_TOKEN;
    const repository = env.GITEA_E2E_REPOSITORY;
    const apiUrl = env.GITEA_E2E_API_URL;

    if (!token || !apiUrl || !repository?.includes('/')) {
      throw new Error(
        'GITEA_E2E_TOKEN, GITEA_E2E_API_URL (e.g. http://localhost:3000/api/v1) and GITEA_E2E_REPOSITORY ' +
          '("owner/name") must be set to run the Gitea/Forgejo E2E tests (locally they can be put into .env.e2e; ' +
          'see e2e/gitea-local.sh for a throwaway instance). Set GITEA_E2E_FLAVOR to "forgejo" for Forgejo.',
      );
    }

    return new GiteaSandbox(
      apiUrl,
      token,
      repository,
      env.GITEA_E2E_FLAVOR === 'forgejo' ? 'forgejo' : 'gitea',
    );
  }

  async init(): Promise<void> {
    const {data} = await this.http.request('GET', this.repo);

    this.repositoryUrl = data.clone_url as string;

    const main = await this.http.request(
      'GET',
      `${this.repo}/branches/${MAIN}`,
      {allow: [404]},
    );

    if (main.status !== 200) {
      await this.http.request('POST', `${this.repo}/contents`, {
        body: {
          branch: MAIN,
          message: 'chore: Initialize sandbox',
          files: [
            {
              operation: 'create',
              path: 'README.md',
              content: Buffer.from('# relwolf E2E sandbox\n').toString(
                'base64',
              ),
            },
          ],
        },
      });
    }

    await this.cleanup();
  }

  newBranchName(): string {
    return newBranchName();
  }

  async createBranch(branch: string): Promise<void> {
    await this.http.request('POST', `${this.repo}/branches`, {
      body: {new_branch_name: branch, old_ref_name: MAIN},
    });
  }

  async commit(
    branch: string,
    message: string,
    files: Record<string, string>,
  ): Promise<string> {
    const operations = [];

    for (const [filePath, content] of Object.entries(files)) {
      const existing = await this.http.request(
        'GET',
        `${this.repo}/contents/${encodePath(filePath)}`,
        {query: {ref: branch}, allow: [404]},
      );

      operations.push({
        operation: existing.status === 404 ? 'create' : 'update',
        path: filePath,
        content: Buffer.from(content, 'utf8').toString('base64'),
        ...(existing.status === 404 ? {} : {sha: existing.data.sha as string}),
      });
    }

    const {data} = await this.http.request('POST', `${this.repo}/contents`, {
      body: {branch, message, files: operations},
    });

    return data.commit.sha as string;
  }

  async fileContent(ref: string, filePath: string): Promise<string | null> {
    const response = await this.http.request(
      'GET',
      `${this.repo}/contents/${encodePath(filePath)}`,
      {query: {ref}, allow: [404]},
    );

    if (response.status === 404) {
      return null;
    }

    return Buffer.from(response.data.content as string, 'base64').toString(
      'utf8',
    );
  }

  async releaseRequest(number: number): Promise<ReleaseRequestInfo> {
    const {data} = await this.http.request(
      'GET',
      `${this.repo}/pulls/${number}`,
    );

    return {
      title: data.title as string,
      body: (data.body as string | null) ?? '',
      state: data.merged ? 'merged' : data.state === 'open' ? 'open' : 'closed',
      labels: ((data.labels ?? []) as Array<{name: string}>).map(
        label => label.name,
      ),
      sourceBranch: data.head.ref as string,
    };
  }

  async merge(number: number): Promise<void> {
    for (let attempt = 0; ; attempt++) {
      const response = await this.http.request(
        'POST',
        `${this.repo}/pulls/${number}/merge`,
        {body: {Do: 'squash'}, allow: [405, 409, 422]},
      );

      if (response.status < 300) {
        break;
      }

      // The mergeability check runs in the background and answers 405 until it is done.
      if (attempt >= 29) {
        throw new Error(
          `Pull request #${number} could not be merged: ${JSON.stringify(response.data)}`,
        );
      }

      await sleep(2000);
    }

    for (let attempt = 0; attempt < 30; attempt++) {
      if ((await this.releaseRequest(number)).state === 'merged') {
        return;
      }

      await sleep(1000);
    }

    throw new Error(`Pull request #${number} did not reach the merged state.`);
  }

  async tagExists(tag: string): Promise<boolean> {
    const response = await this.http.request(
      'GET',
      `${this.repo}/tags/${encodePath(tag)}`,
      {allow: [404]},
    );

    return response.status !== 404;
  }

  async createTag(tag: string, sha: string): Promise<void> {
    await this.http.request('POST', `${this.repo}/tags`, {
      body: {tag_name: tag, target: sha, message: `Manual tag ${tag}`},
    });
  }

  async releaseBody(tag: string): Promise<string | null> {
    const response = await this.http.request(
      'GET',
      `${this.repo}/releases/tags/${encodeURIComponent(tag)}`,
      {allow: [404]},
    );

    return response.status === 404
      ? null
      : ((response.data.body as string | null) ?? '');
  }

  async runRelwolf(
    branch: string,
    configYaml = '',
    releaseAs?: string,
  ): Promise<RunResult> {
    return run({
      cwd: this.checkout(branch),
      config: parseConfig(`branch: ${branch}\n${configYaml}`),
      provider: new GiteaProvider({
        apiUrl: this.apiUrl,
        repository: this.repository,
        token: this.token,
        name: this.flavor,
      }),
      currentBranch: branch,
      defaultBranch: MAIN,
      releaseAs,
      log: process.env.E2E_DEBUG ? console.log : undefined,
    });
  }

  private checkout(branch: string): string {
    const dir = checkoutBranch({
      repositoryUrl: this.repositoryUrl,
      username: 'x-access-token',
      token: this.token,
      branch,
    });

    this.dirs.push(dir);

    return dir;
  }

  /** Removes everything the scenarios created: releases, tags, e2e branches and open or pending pull requests. */
  async cleanup(): Promise<void> {
    for (const dir of this.dirs.splice(0)) {
      rmSync(dir, {recursive: true, force: true});
    }

    const releases = await this.http.requestAll(`${this.repo}/releases`, {
      limit: '50',
    });

    for (const release of releases as Array<{id: number}>) {
      await this.http.request('DELETE', `${this.repo}/releases/${release.id}`, {
        allow: [404],
      });
    }

    const tags = await this.http.requestAll(`${this.repo}/tags`, {
      limit: '50',
    });

    for (const tag of tags as Array<{name: string}>) {
      await this.http.request(
        'DELETE',
        `${this.repo}/tags/${encodePath(tag.name)}`,
        {allow: [404]},
      );
    }

    const open = (await this.http.requestAll(`${this.repo}/pulls`, {
      state: 'open',
      limit: '50',
    })) as Array<{number: number}>;

    for (const pull of open) {
      await this.http.request('PATCH', `${this.repo}/pulls/${pull.number}`, {
        body: {state: 'closed'},
      });
    }

    // Merged pull requests cannot be deleted; take the pending label off so they are never tagged by a later run.
    const closed = (await this.http.requestAll(`${this.repo}/pulls`, {
      state: 'closed',
      limit: '50',
    })) as Array<{number: number; labels: Array<{id: number; name: string}>}>;

    for (const pull of closed) {
      for (const label of pull.labels.filter(
        item => item.name === PENDING_LABEL,
      )) {
        await this.http.request(
          'DELETE',
          `${this.repo}/issues/${pull.number}/labels/${label.id}`,
          {allow: [404]},
        );
      }
    }

    const branches = await this.http.requestAll(`${this.repo}/branches`, {
      limit: '50',
    });

    for (const branch of branches as Array<{name: string}>) {
      if (!/^(relwolf\/)?e2e-/.test(branch.name)) {
        continue;
      }

      await this.http.request(
        'DELETE',
        `${this.repo}/branches/${encodePath(branch.name)}`,
        {allow: [404]},
      );
    }
  }
}
