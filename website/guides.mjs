// The documentation site guides, read at build time from the repository's
// Markdown files. Each guide has one source file listed in GUIDE_SOURCES; the
// site (website/build.mjs), the agent files (tooling/llms.mjs) and the clean
// consumer check (tooling/docs-clean-consumer.mjs) all read these objects, so
// the guides cannot drift apart. Edit the Markdown, never this list's output.
//
// Supported Markdown, kept small so the website and llms/guides.txt render the
// same content: "# Title", a one-paragraph description, "## Section" headings,
// "### Subsection" headings (shown as "Section: Subsection"), paragraphs, "-"
// lists, at most one fenced code block per section, links (inline, list or
// reference style) and HTML comments (skipped). Tables are rejected.
import { readFileSync } from 'node:fs';
import { dirname, join, normalize, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, '..');
const REPOSITORY = 'https://github.com/mikevocalz/NYC-Tron-UI';
const SITE = 'https://mikevocalz.github.io/NYC-Tron-UI';

/** Slug and Markdown source of every guide, in site order. */
export const GUIDE_SOURCES = [
  ['getting-started', 'docs/guides/getting-started.md'],
  ['installation', 'docs/guides/installation.md'],
  ['theming', 'docs/guides/theming.md'],
  ['platform-support', 'docs/guides/platform-support.md'],
  ['migration', 'docs/MIGRATION.md'],
  ['changelog', 'CHANGELOG.md'],
  ['versioning', 'docs/VERSIONING.md'],
  ['contributing', 'CONTRIBUTING.md'],
  ['distribution', 'docs/DISTRIBUTION_PROPOSAL.md'],
  ['openui', 'docs/guides/openui.md'],
].map(([slug, path]) => ({ slug, path }));

/** The release the installation guide installs: the version the release workflow packs for core and UI. */
export const publishedVersion = JSON.parse(readFileSync(join(root, 'packages/ui/package.json'), 'utf8')).version;

const fail = (path, message) => { throw new Error(`guides: ${path}: ${message}`); };
const slugByPath = new Map(GUIDE_SOURCES.map(g => [g.path, g.slug]));

function resolveHref(href, fromPath) {
  if (href.startsWith(SITE + '/')) return href.slice(SITE.length);
  if (/^[a-z]+:/i.test(href)) return href;
  if (href.startsWith('#')) return REPOSITORY + '/blob/main/' + fromPath + href;
  const [file, anchor] = href.split('#');
  const target = relative(root, normalize(join(root, dirname(fromPath), file))).split('\\').join('/');
  if (target.startsWith('..')) fail(fromPath, 'link leaves the repository: ' + href);
  if (slugByPath.has(target)) return '/guides/' + slugByPath.get(target) + '/';
  return REPOSITORY + '/blob/main/' + target + (anchor ? '#' + anchor : '');
}

// Inline Markdown to plain text; every link is also returned so the page keeps its reference.
function inline(text, path, references) {
  const links = [];
  const plain = text
    .replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_, label, href) => { links.push({ label: inline(label, path, references).text, href: resolveHref(href, path) }); return label; })
    .replace(/\[([^\]]+)\](?!\()/g, (whole, label) => {
      const href = references.get(label.toLowerCase());
      if (!href) return whole;
      links.push({ label, href: resolveHref(href, path) });
      return label;
    })
    .replace(/`([^`]+)`/g, '$1')
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/\s+/g, ' ')
    .trim();
  return { text: plain, links };
}

/** Parse one guide's Markdown into the site's guide object. Pure apart from link resolution. */
export function parseGuide(markdown, path, slug) {
  const references = new Map();
  const lines = markdown.replace(/\r\n/g, '\n').replace(/<!--[\s\S]*?-->/g, '').split('\n').filter(line => {
    const ref = /^\[([^\]]+)\]:\s*(\S+)\s*$/.exec(line);
    if (ref) references.set(ref[1].toLowerCase(), ref[2]);
    return !ref;
  });
  let title, description, h2 = null, section = null, block = [];
  const sections = [];
  const addLinks = links => { for (const link of links) if (!section.links.some(l => l.href === link.href)) section.links.push(link); };
  const flush = () => {
    if (!block.length) return;
    const items = block[0].startsWith('- ') ? block.join('\n').split(/\n(?=- )/).map(item => item.slice(2)) : [block.join(' ')];
    block = [];
    for (const item of items) {
      const { text, links } = inline(item, path, references);
      if (description === undefined) { description = text; continue; }
      if (!section) fail(path, 'text before the first "## " section: ' + text);
      addLinks(links);
      // A list item or paragraph that is only a link becomes a link, not prose.
      if (!(links.length === 1 && text === links[0].label)) section.paragraphs.push(text);
    }
  };
  const open = heading => { flush(); section = { title: heading, paragraphs: [], links: [] }; sections.push(section); };
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (/^```/.test(line)) {
      flush();
      if (!section) fail(path, 'code before the first section');
      if (section.code !== undefined) fail(path, 'more than one code block in section "' + section.title + '"');
      const body = [];
      for (i++; i < lines.length && !/^```/.test(lines[i]); i++) body.push(lines[i]);
      if (i === lines.length) fail(path, 'unclosed code block');
      section.code = body.join('\n');
      continue;
    }
    const heading = /^(#{1,3}) (.+)$/.exec(line);
    if (heading) {
      flush();
      const { text, links } = inline(heading[2], path, references);
      if (heading[1] === '#') { if (title !== undefined) fail(path, 'more than one "# " title'); title = text; continue; }
      if (heading[1] === '##') { h2 = text; open(text); addLinks(links); continue; }
      if (!h2) fail(path, '"### " before any "## " section');
      // An empty "## " section (a changelog version heading) hands its links to its first subsection.
      let carried = [];
      if (section.title === h2 && !section.paragraphs.length && section.code === undefined) { carried = section.links; sections.pop(); }
      open(h2 + ': ' + text);
      addLinks(carried);
      addLinks(links);
      continue;
    }
    if (/^\s*\|/.test(line)) fail(path, 'tables are not supported in guide sources; use a list');
    if (!line.trim()) { flush(); continue; }
    if (line.startsWith('- ') && block.length && !block[0].startsWith('- ')) flush();
    block.push(line.startsWith('- ') ? line : line.trim());
  }
  flush();
  if (!title) fail(path, 'missing "# " title');
  if (!description) fail(path, 'missing description paragraph under the title');
  if (!sections.length) fail(path, 'no "## " sections');
  return { slug, title, description, sections: sections.map(s => ({ title: s.title, paragraphs: s.paragraphs, ...(s.code !== undefined ? { code: s.code } : {}), ...(s.links.length ? { links: s.links } : {}) })) };
}

export const guides = GUIDE_SOURCES.map(({ slug, path }) => parseGuide(readFileSync(join(root, path), 'utf8'), path, slug));

const installation = guides.find(g => g.slug === 'installation');
/** The App.tsx the installation guide tells the reader to copy. */
export const documentedExample = (installation.sections.find(s => s.title === 'Render Button')?.code ?? fail('docs/guides/installation.md', 'missing the "Render Button" example')) + '\n';

// Every release download in the guides must use the version this checkout packs.
for (const g of guides) for (const s of g.sections) {
  // Lines that start with "-" are the removed side of a migration diff.
  const current = (s.code ?? '').split('\n').filter(line => !line.startsWith('-')).join('\n');
  for (const [, version] of current.matchAll(/\/releases\/download\/v([^/\s]+)\//g)) {
    if (version !== publishedVersion) fail(GUIDE_SOURCES.find(x => x.slug === g.slug).path, `release URL uses v${version}; packages/ui/package.json is ${publishedVersion}`);
  }
}

// Wording that depends on whether the owner has confirmed the stability labels.
// The Markdown carries the confirmed sentence; a pending manifest swaps in the other one.
const CONFIRMATION_WORDING = [
  ['Every public component export is stable under the owner-confirmed manifest.', 'The new stable/preview list is a proposal awaiting owner confirmation.'],
  ['Stable labels follow the owner-confirmed manifest.', 'Stable labels are not yet confirmed in the current proposed manifest.'],
];

export function resolveGuides(ownerConfirmation) {
  if (ownerConfirmation !== 'pending') return guides;
  return guides.map(g => ({ ...g, sections: g.sections.map(section => ({ ...section, paragraphs: section.paragraphs.map(p => CONFIRMATION_WORDING.reduce((text, [confirmed, pending]) => text.replace(confirmed, pending), p)) })) }));
}
