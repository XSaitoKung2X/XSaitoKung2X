import test from 'node:test';
import assert from 'node:assert/strict';
import { cp, mkdtemp, mkdir, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createClient, fetchActivity, fetchLanguages, fetchPublicRepos, projectsHtml, publicProjects, summarizeCalendar, updateBlock, writeProfile } from '../scripts/update-profile.mjs';
import { languageRows, projectSvg, snakeCard, stackRows, stackSvg, statRows, statsSvg } from '../scripts/lib/cards.mjs';
import { footerSvg, heroSvg } from '../scripts/lib/scene.mjs';
import { modes } from '../scripts/lib/theme.mjs';
import { measure, wrap } from '../scripts/lib/text.mjs';
import { profile, stack } from '../scripts/profile.config.mjs';

const repo = (name, extra = {}) => ({ name, private: false, visibility: 'public', owner: { login: 'XSaitoKung2X' }, description: 'Public tool', language: 'Rust', license: { spdx_id: 'MIT' }, stargazers_count: 0, forks_count: 0, ...extra });
const ok = data => ({ ok: true, status: 200, json: async () => data });
const snake = '<svg viewBox="-16 -32 880 192" width="880" height="192" xmlns="http://www.w3.org/2000/svg"><desc>x</desc><style>:root{--c0:red}.c{fill:var(--c0)}</style><rect class="c" x="2" y="2"/></svg>';
const calendar = counts => ({ totalContributions: counts.reduce((a, b) => a + b, 0), weeks: [{ contributionDays: counts.map((contributionCount, i) => ({ date: `2026-01-${String(i + 1).padStart(2, '0')}`, contributionCount })) }] });

test('excludes private, internal, foreign, malformed and profile repositories', () => {
  const results = publicProjects([repo('public-tool'), repo('hidden', { private: true, visibility: 'private' }), repo('internal', { visibility: 'internal' }), repo('foreign', { owner: { login: 'someone' } }), repo('XSaitoKung2X'), repo('bad/path'), repo('missing', { visibility: undefined }), repo('public-tool')]);
  assert.deepEqual(results.map(r => r.name), ['public-tool']);
  assert.ok(!projectsHtml(results).includes('hidden'));
});

test('rejects invalid counts instead of guessing', () => {
  assert.throws(() => publicProjects([repo('invalid', { stargazers_count: null })]));
});

test('project cards show real facts and leave out zeros', () => {
  const [starred, plain] = publicProjects([repo('alpha', { stargazers_count: 1, forks_count: 3, archived: true, fork: true }), repo('beta', { license: { spdx_id: 'NOASSERTION' } })]);
  assert.match(projectSvg(starred, 'dark'), /1 star\. 3 forks\. Fork\. Archived\./);
  assert.doesNotMatch(projectSvg(plain, 'light'), /star|fork|license/i);
});

test('escapes repository data in HTML and SVG', () => {
  const projects = publicProjects([repo('hostile', { description: '"><img src=x onerror=alert(1)>', language: '<script>' })]);
  const svg = projectSvg(projects[0], 'dark');
  assert.ok(!projectsHtml(projects).includes('<img src=x'));
  assert.ok(!svg.includes('<script>') && !svg.includes('<img'));
});

test('text without outlines falls back to escaped system text', () => {
  const svg = projectSvg(publicProjects([repo('kana', { description: 'ツール <b>' })])[0], 'dark');
  assert.match(svg, /<text [^>]*>ツール &lt;b&gt;<\/text>/);
});

test('the filler card only completes an odd row', () => {
  const html = count => projectsHtml(publicProjects(Array.from({ length: count }, (_, i) => repo('tool-' + i))));
  assert.match(html(0), /assets\/generated\/more-dark/);
  assert.match(html(1), /assets\/generated\/more-dark/);
  assert.doesNotMatch(html(2), /assets\/generated\/more-dark/);
});

test('language shares are measured in bytes and folded beyond five', () => {
  const rows = languageRows({ Rust: 600, TypeScript: 200, Shell: 100, CSS: 50, HTML: 30, Lua: 20 });
  assert.deepEqual(rows.map(r => [r.label, r.value]), [['Rust', '60.0%'], ['TypeScript', '20.0%'], ['Shell', '10.0%'], ['CSS', '5.0%'], ['Other', '5.0%']]);
  assert.deepEqual(languageRows({}), []);
});

test('activity counts days and the longest streak', () => {
  assert.deepEqual(summarizeCalendar(calendar([1, 0, 2, 3, 4, 0, 1])), { contributions: 11, activeDays: 5, longestStreak: 3 });
  assert.deepEqual(summarizeCalendar(calendar([0, 0])), { contributions: 0, activeDays: 0, longestStreak: 0 });
});

test('statistics never contain zero or missing values', () => {
  const rows = statRows({ projects: publicProjects([repo('a')]), activity: { contributions: 1234, activeDays: 0, longestStreak: 1 } });
  assert.deepEqual(rows.map(r => r.value), ['1,234', '1 day', '1']);
  assert.match(statsSvg([], 'dark'), /No public activity yet/);
});

test('replaces marker blocks exactly and is idempotent', () => {
  const original = 'Header\n<!-- STACK:START -->\nold\n<!-- STACK:END -->\nFooter';
  const next = updateBlock(original, 'STACK', 'new');
  assert.equal(next, 'Header\n<!-- STACK:START -->\nnew\n<!-- STACK:END -->\nFooter');
  assert.equal(updateBlock(next, 'STACK', 'new'), next);
  assert.throws(() => updateBlock('No markers', 'STACK', 'new'));
  assert.throws(() => updateBlock(original + original, 'STACK', 'new'));
});

test('paginates the public endpoint, with the token only as a header', async () => {
  const requests = [];
  const fetcher = async (url, options) => {
    requests.push([url, options.headers]);
    return ok(url.searchParams.get('page') === '1' ? Array.from({ length: 100 }, (_, i) => repo('repo-' + i)) : [repo('last')]);
  };
  assert.equal((await fetchPublicRepos(createClient({ fetcher }))).length, 101);
  assert.equal(requests.length, 2);
  assert.ok(requests.every(([url, headers]) => url.host === 'api.github.com' && url.pathname === '/users/XSaitoKung2X/repos' && !headers.Authorization));
  await fetchPublicRepos(createClient({ token: 'secret', fetcher }));
  assert.equal(requests.at(-1)[1].Authorization, 'Bearer secret');
  assert.ok(!requests.at(-1)[0].href.includes('secret'));
});

test('retries rate limits, then fails without substituting data', async () => {
  const waits = [];
  const wait = async ms => { waits.push(ms); };
  let calls = 0;
  const recovering = createClient({ wait, fetcher: async () => ++calls < 3 ? { ok: false, status: 403 } : ok([]) });
  assert.deepEqual(await fetchPublicRepos(recovering), []);
  assert.deepEqual(waits, [2000, 4000]);
  await assert.rejects(fetchPublicRepos(createClient({ wait, fetcher: async () => ({ ok: false, status: 403 }) })), /HTTP 403/);
  calls = 0;
  await assert.rejects(fetchPublicRepos(createClient({ wait, fetcher: async () => { calls++; return { ok: false, status: 404 }; } })), /HTTP 404/);
  assert.equal(calls, 1);
});

test('sums languages of original projects only', async () => {
  const seen = [];
  const client = async path => { seen.push(path); return { Rust: 10, Shell: 1 }; };
  assert.deepEqual(await fetchLanguages(client, publicProjects([repo('a'), repo('b'), repo('c', { fork: true })])), { Rust: 20, Shell: 2 });
  assert.equal(seen.length, 2);
});

test('a GraphQL error is an error', async () => {
  assert.equal((await fetchActivity(async () => ({ data: { user: { contributionsCollection: { contributionCalendar: calendar([2]) } } } }))).contributions, 2);
  await assert.rejects(fetchActivity(async () => ({ errors: [{ message: 'no' }], data: { user: null } })));
});

test('every configured card and scene renders in both modes', () => {
  for (const mode of modes) {
    for (const svg of [heroSvg(mode, profile), footerSvg(mode, profile), ...stack.map(group => stackSvg(group, mode, stackRows(stack)))]) {
      assert.match(svg, /^<svg /);
      assert.doesNotMatch(svg, /NaN|undefined|href="http/);
    }
  }
});

test('wrapped text stays inside the card', () => {
  const lines = wrap('word '.repeat(80) + 'x'.repeat(200), { size: 15, width: 358, lines: 3 });
  assert.equal(lines.length, 3);
  assert.ok(lines.every(line => measure(line, 15) <= 358));
  assert.ok(lines[2].endsWith('…'));
});

test('only accepts a plain contribution animation', () => {
  assert.match(snakeCard(snake, 'dark'), /viewBox="-16 -32 880 192"/);
  assert.doesNotMatch(snakeCard(snake, 'dark'), /--c0:red/);
  assert.throws(() => snakeCard('<svg></svg>', 'dark'));
  assert.throws(() => snakeCard(snake.replace('<rect', '<script>1</script><rect'), 'dark'));
});

test('writes a complete profile, removes stale cards and keeps live data without a token', async t => {
  const target = await mkdtemp(join(tmpdir(), 'profile-'));
  t.after(() => rm(target, { recursive: true, force: true }));
  await cp(new URL('../README.md', import.meta.url), join(target, 'README.md'));
  await mkdir(join(target, 'assets/generated'), { recursive: true });
  await mkdir(join(target, '.cache'));
  await writeFile(join(target, 'assets/generated/project-gone-dark.svg'), 'old');
  await writeFile(join(target, '.cache/snake.svg'), snake);

  const data = { projects: publicProjects([repo('alpha')]), languages: { Rust: 5 }, activity: summarizeCalendar(calendar([3, 4])) };
  await writeProfile(data, target);
  const readme = await readFile(join(target, 'README.md'), 'utf8');
  const files = await readdir(join(target, 'assets/generated'));
  assert.ok(!files.includes('project-gone-dark.svg'));
  assert.match(readme, /Contributions, past year: 7\. Active days, past year: 2\. Longest streak: 2 days\./);
  for (const [, path] of readme.matchAll(/(?:src|srcset)="([^"]+)"/g)) assert.ok(await readFile(join(target, path)), path);

  await writeProfile({ ...data, activity: null }, target);
  assert.equal(await readFile(join(target, 'README.md'), 'utf8'), readme);
});
