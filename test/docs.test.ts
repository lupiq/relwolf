import {globSync, readFileSync} from 'node:fs';
import {describe, expect, it} from 'vitest';
import {parse} from 'yaml';
import {breadcrumbs} from '../docs/.vitepress/theme/breadcrumbs.js';
import {showcaseStep} from '../docs/.vitepress/theme/showcase.js';
import {configSchema, parseConfig} from '../src/config.js';

const read = (path: string): string => readFileSync(path, 'utf8');
const files = ['README.md', ...globSync('docs/**/*.md')];

describe('documentation', () => {
  it('links breadcrumb parents and omits unlinked sidebar groups', () => {
    const sidebar = [
      {
        text: 'Guide',
        link: '/guide/',
        items: [{text: 'GitHub', link: '/guide/github'}],
      },
      {text: 'v1', items: [{text: 'Changelog', link: '/changelog'}]},
    ];
    const home = {text: 'relwolf', link: '/'};

    expect(breadcrumbs('guide/github.md', 'GitHub Actions', sidebar)).toEqual([
      home,
      {text: 'Guide', link: '/guide/'},
      {text: 'GitHub', link: ''},
    ]);
    expect(breadcrumbs('guide/index.md', 'Setup guides', sidebar)).toEqual([
      home,
      {text: 'Guide', link: ''},
    ]);
    expect(breadcrumbs('changelog.md', 'Changelog', sidebar)).toEqual([
      home,
      {text: 'Changelog', link: ''},
    ]);
  });
  it('advances and reverses the release example over three equal scroll intervals', () => {
    const distances = [-1, 0, 299, 300, 599, 600, 900, 901, 450, 0];

    expect(distances.map(distance => showcaseStep(distance, 900, 3))).toEqual([
      0, 0, 0, 1, 1, 2, 2, 2, 1, 0,
    ]);
  });
  it('opens external HTML links in a new tab', () => {
    for (const file of globSync([
      'docs/**/*.md',
      'docs/.vitepress/theme/*.vue',
    ])) {
      for (const [link] of read(file).matchAll(
        /<a\s[^>]*href="https?:\/\/[^>]+>/g,
      )) {
        expect(link, file).toContain('target="_blank"');
        expect(link, file).toMatch(/rel="[^"]*\bnoopener\b/);
      }
    }
  });
  it('contains valid YAML and usable relwolf.yaml examples', () => {
    for (const file of files) {
      const text = read(file);

      for (const match of text.matchAll(
        /^( *)```ya?ml([^\n]*)\n([\s\S]*?)^\1```/gm,
      )) {
        const [, , label, yaml] = match;
        const snippet = yaml!.trimEnd();
        const location = `${file}:${text.slice(0, match.index).split('\n').length}`;

        expect(() => parse(snippet), location).not.toThrow();

        if (label!.trim() === '[relwolf.yaml]' || /^packages:/m.test(snippet)) {
          expect(() => parseConfig(snippet), location).not.toThrow();
        }
      }
    }
  });
  it('covers every global configuration key', () => {
    const reference = read('docs/configuration/relwolf-yaml.md');

    for (const key of Object.keys(configSchema.shape)) {
      expect(reference).toContain('`' + key + '`');
    }
  });
  it('keeps versioned CI examples in sync with the release updaters', () => {
    const config = parseConfig(read('relwolf.yaml'));
    const registered = config.packages.flatMap(pkg =>
      pkg.updaters.filter(u => u.type === 'generic').map(u => u.path),
    );

    for (const file of files) {
      const versioned =
        /(?:lupiq\/relwolf@v|ghcr\.io\/lupiq\/relwolf:)[\d.]+\s+# x-relwolf-(major|minor|version)$/m.test(
          read(file),
        );

      expect(registered.includes(file), file).toBe(versioned);
    }
  });
});
