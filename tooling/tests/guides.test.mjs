// The site guides, llms/guides.txt and llms-full.txt all come from the Markdown
// files listed in website/guides.mjs. These tests pin that single source, the
// parser's small Markdown subset and the release version the install text uses.
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { GUIDE_SOURCES, documentedExample, guides, parseGuide, publishedVersion, resolveGuides } from '../../website/guides.mjs';

const root = resolve(fileURLToPath(new URL('../..', import.meta.url)));
// Windows checkouts convert to CRLF; compare the text the parser sees.
const text = path => readFileSync(join(root, path), 'utf8').replace(/\r\n/g, '\n');
const uiVersion = JSON.parse(text('packages/ui/package.json')).version;

test('every site guide is read from one Markdown file', () => {
  assert.equal(guides.length, 10);
  assert.ok(guides.some(g => g.slug === "openui"));
  assert.deepEqual(guides.map(g => g.slug), GUIDE_SOURCES.map(g => g.slug));
  assert.equal(new Set(GUIDE_SOURCES.map(g => g.path)).size, GUIDE_SOURCES.length);
  for (const { slug, path } of GUIDE_SOURCES) {
    assert.ok(existsSync(join(root, path)), path);
    const guide = guides.find(g => g.slug === slug);
    assert.equal('# ' + guide.title, text(path).split('\n')[0], path + ' title');
    assert.ok(guide.sections.length && guide.sections.every(s => s.title && Array.isArray(s.paragraphs)), path);
  }
});

test('the installation guide installs the version this checkout packs', () => {
  assert.equal(publishedVersion, uiVersion);
  const install = guides.find(g => g.slug === 'installation').sections.find(s => s.title === 'Install the release').code;
  assert.deepEqual(install.match(/https:\/\/[^\s\\]+\.tgz/g), ['core', 'ui'].map(name =>
    `https://github.com/mikevocalz/NYC-Tron-UI/releases/download/v${uiVersion}/nyc-tron-${name}-${uiVersion}.tgz`));
  assert.match(documentedExample, /^import \{ Button \} from "@nyc-tron\/ui\/components\/Button";\n[\s\S]*<Button title="Hello" onPress=\{\(\) => \{\}\} \/>;\n\}\n$/);
});

test('README release downloads use the packed version', () => {
  const readme = text('README.md');
  const versions = [...readme.matchAll(/\/releases\/download\/v([^/\s<]+)\//g)].map(m => m[1]);
  assert.ok(versions.length >= 3);
  for (const version of versions) assert.equal(version, uiVersion);
  assert.match(readme, new RegExp('gh release download v' + uiVersion.replaceAll('.', '\\.') + ' '));
  assert.doesNotMatch(readme, /sixteen archives|latest v1 tag/);
});

test('a pending manifest swaps in the proposal wording', () => {
  const pending = resolveGuides('pending'), confirmed = resolveGuides('confirmed');
  assert.equal(confirmed, guides);
  assert.match(pending.find(g => g.slug === 'getting-started').sections[0].paragraphs.join(' '), /awaiting owner confirmation/);
  assert.match(pending.find(g => g.slug === 'versioning').sections[0].paragraphs.join(' '), /not yet confirmed/);
});

test('the guide parser maps links, lists, subsections and reference links', () => {
  const guide = parseGuide([
    '# Sample', '', 'One line description.', '',
    '## [1.2.3] - 2026-01-01', '', '### Added', '',
    '- First `item` with [a site link](https://mikevocalz.github.io/NYC-Tron-UI/components/).',
    '- [Theming](guides/theming.md)', '',
    '<!-- not rendered -->',
    'See [support](SUPPORT.md#node) and **bold**.', '',
    '```sh', 'echo hi', '```', '',
    '[1.2.3]: https://example.com/v1.2.3',
  ].join('\n'), 'docs/SAMPLE.md', 'sample');
  assert.equal(guide.description, 'One line description.');
  assert.deepEqual(guide.sections, [{
    title: '1.2.3 - 2026-01-01: Added',
    paragraphs: ['First item with a site link.', 'See support and bold.'],
    code: 'echo hi',
    links: [
      { label: '1.2.3', href: 'https://example.com/v1.2.3' },
      { label: 'a site link', href: '/components/' },
      { label: 'Theming', href: '/guides/theming/' },
      { label: 'support', href: 'https://github.com/mikevocalz/NYC-Tron-UI/blob/main/docs/SUPPORT.md#node' },
    ],
  }]);
});

test('the guide parser rejects Markdown the site cannot render', () => {
  const page = body => ['# T', '', 'D.', '', '## S', '', ...body].join('\n');
  assert.throws(() => parseGuide(page(['| a | b |', '| - | - |']), 'x.md', 'x'), /tables are not supported/);
  assert.throws(() => parseGuide(page(['```', 'a', '```', '', '```', 'b', '```']), 'x.md', 'x'), /more than one code block/);
  assert.throws(() => parseGuide(page(['[out](../../../outside.md)']), 'docs/x.md', 'x'), /leaves the repository/);
  assert.throws(() => parseGuide('# T\n\n## S\n', 'x.md', 'x'), /description/);
});
