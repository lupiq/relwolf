import {describe, expect, it} from 'vitest';
import {
  applyChangelogLinks,
  applyChangelogTitle,
  cliffEnv,
  insertSummary,
} from '../src/changelog.js';

describe('applyChangelogTitle', () => {
  const changelog = '# Changelog\n\n## 1.0.0\n- a ${component}\n';

  it('replaces ${component} everywhere', () => {
    expect(
      applyChangelogTitle('# Changelog ${component}\n\n## 1.0.0\n', 'api'),
    ).toBe('# Changelog api\n\n## 1.0.0\n');
  });

  it('replaces the leading heading with the title', () => {
    expect(
      applyChangelogTitle(changelog, 'api', 'Changelog ${component}'),
    ).toBe('# Changelog api\n\n## 1.0.0\n- a api\n');
  });

  it('keeps the changelog without a title or a leading heading', () => {
    expect(applyChangelogTitle('## 1.0.0\n', 'api', 'X')).toBe('## 1.0.0\n');
    expect(applyChangelogTitle('# Changelog\n', 'api')).toBe('# Changelog\n');
  });
});

describe('applyChangelogLinks', () => {
  const links = [{label: 'api', href: 'services/api/CHANGELOG.md'}];

  it('writes the links below the heading', () => {
    expect(
      applyChangelogLinks('# Changelog\n\n## 1.0.0\n', 'See:', links),
    ).toBe(
      '# Changelog\n\n<!-- relwolf:changelog-links:start -->\nSee:\n\n- [api](services/api/CHANGELOG.md)\n<!-- relwolf:changelog-links:end -->\n\n## 1.0.0\n',
    );
  });

  it('is idempotent and removes the block without links', () => {
    const once = applyChangelogLinks(
      '# Changelog\n\n## 1.0.0\n',
      'See:',
      links,
    );

    expect(applyChangelogLinks(once, 'See:', links)).toBe(once);
    expect(applyChangelogLinks(once, 'See:', [])).toBe(
      '# Changelog\n\n## 1.0.0\n',
    );
  });

  it('puts the block on top without a heading', () => {
    expect(applyChangelogLinks('## 1.0.0\n', 'See:', links)).toMatch(
      /^<!-- relwolf:changelog-links:start -->\nSee:[\s\S]*end -->\n\n## 1\.0\.0\n$/,
    );
  });
});

describe('cliffEnv', () => {
  it('passes RELWOLF_TOKEN as GITLAB_TOKEN and the API URL on GitLab', () => {
    const env = cliffEnv({
      GITLAB_CI: 'true',
      RELWOLF_TOKEN: 'rw',
      CI_API_V4_URL: 'https://gitlab.example.com/api/v4',
    });

    expect(env.GITLAB_TOKEN).toBe('rw');
    expect(env.GITLAB_API_URL).toBe('https://gitlab.example.com/api/v4');
    expect(env.GITHUB_TOKEN).toBeUndefined();
  });

  it('passes RELWOLF_TOKEN as GITHUB_TOKEN on GitHub', () => {
    const env = cliffEnv({GITHUB_ACTIONS: 'true', RELWOLF_TOKEN: 'rw'});

    expect(env.GITHUB_TOKEN).toBe('rw');
    expect(env.GITLAB_TOKEN).toBeUndefined();
  });

  it.each(['FORGEJO_ACTIONS', 'GITEA_ACTIONS'])(
    'passes RELWOLF_TOKEN as GITEA_TOKEN and the server URL with %s',
    marker => {
      const env = cliffEnv({
        [marker]: 'true',
        GITHUB_ACTIONS: 'true',
        RELWOLF_TOKEN: 'rw',
        GITHUB_API_URL: 'https://git.example.com/api/v1',
      });

      expect(env.GITEA_TOKEN).toBe('rw');
      expect(env.GITEA_API_URL).toBe('https://git.example.com');
      expect(env.GITHUB_TOKEN).toBeUndefined();
    },
  );

  it('keeps variables set by the user', () => {
    const gitlab = cliffEnv({
      GITLAB_CI: 'true',
      RELWOLF_TOKEN: 'rw',
      GITLAB_TOKEN: 'own',
      GITLAB_API_URL: 'https://own/api/v4',
      CI_API_V4_URL: 'https://ci/api/v4',
    });

    expect(gitlab.GITLAB_TOKEN).toBe('own');
    expect(gitlab.GITLAB_API_URL).toBe('https://own/api/v4');
    expect(
      cliffEnv({
        GITHUB_ACTIONS: 'true',
        RELWOLF_TOKEN: 'rw',
        GITHUB_TOKEN: 'own',
      }).GITHUB_TOKEN,
    ).toBe('own');
  });

  it('does nothing without RELWOLF_TOKEN', () => {
    const env = {GITLAB_CI: 'true'};

    expect(cliffEnv(env)).toBe(env);
  });
});

describe('insertSummary', () => {
  it('puts the summary above the first section', () => {
    expect(insertSummary('## 1.0.0\n\n### Features\n\n- A\n', 'Summary ')).toBe(
      '## 1.0.0\n\nSummary\n\n### Features\n\n- A\n',
    );
  });

  it('appends it to an entry without sections', () => {
    expect(insertSummary('## 1.0.0\n\n- A', 'Summary')).toBe(
      '## 1.0.0\n\n- A\n\nSummary',
    );
  });
});
