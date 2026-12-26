import { mkdir, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { setTimeout as sleep } from 'node:timers/promises';
import { fileURLToPath } from 'node:url';
import { more, profile, projectExtras, stack } from './profile.config.mjs';
import * as cards from './lib/cards.mjs';
import { footerSvg, heroSvg } from './lib/scene.mjs';
import { modes, xml } from './lib/theme.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
export const owner = profile.owner;
const API = 'https://api.github.com';

const countOf = value => {
  if (!Number.isSafeInteger(value) || value < 0) throw new Error('Invalid public repository count');
  return value;
};
const textOf = value => typeof value === 'string' && value.trim() ? value.trim() : null;

export function publicProjects(repos) {
  if (!Array.isArray(repos)) throw new Error('Expected array of repositories');
  const unique = new Map();
  for (const repo of repos) {
    if (repo?.private !== false || repo.visibility !== 'public' || repo.owner?.login?.toLowerCase() !== owner.toLowerCase()) continue;
    if (typeof repo.name !== 'string' || !/^[A-Za-z0-9._-]+$/.test(repo.name) || repo.name.toLowerCase() === owner.toLowerCase()) continue;
    const key = repo.name.toLowerCase();
    unique.set(key, {
      name: repo.name,
      description: textOf(repo.description) ?? projectExtras[key]?.description ?? 'No description yet.',
      language: textOf(repo.language),
      license: repo.license?.spdx_id === 'NOASSERTION' ? null : textOf(repo.license?.spdx_id),
      stars: countOf(repo.stargazers_count),
      forks: countOf(repo.forks_count),
      archived: repo.archived === true,
      fork: repo.fork === true,
    });
  }
  return [...unique.values()].sort((a, b) => b.stars - a.stars || a.name.localeCompare(b.name, 'en'));
}

// The token only raises the rate limit. Private repositories are filtered out either way.
export function createClient({ token, fetcher = fetch, wait = sleep, attempts = 4 } = {}) {
  return async (path, { body } = {}) => {
    const headers = { 'Accept': 'application/vnd.github+json', 'X-GitHub-Api-Version': '2026-03-10', 'User-Agent': `${owner}-profile` };
    if (token) headers.Authorization = `Bearer ${token}`;
    for (let attempt = 1; ; attempt++) {
      const response = await fetcher(new URL(path, API), { method: body ? 'POST' : 'GET', headers, body: body && JSON.stringify(body), signal: AbortSignal.timeout(30_000) });
      if (response.ok) return response.json();
      const retry = response.status === 403 || response.status === 429 || response.status >= 500;
      if (!retry || attempt >= attempts) throw new Error('GitHub API request failed: HTTP ' + response.status);
      await wait(2 ** attempt * 1000);
    }
  };
}

export async function fetchPublicRepos(client) {
  const result = [];
  for (let page = 1; ; page++) {
    const data = await client(`/users/${owner}/repos?` + new URLSearchParams({ type: 'owner', sort: 'full_name', direction: 'asc', per_page: '100', page: String(page) }));
    if (!Array.isArray(data)) throw new Error('GitHub API returned an invalid response');
    result.push(...data);
    if (data.length < 100) return result;
  }
}

export async function fetchLanguages(client, projects) {
  const total = {};
  for (const project of projects.filter(p => !p.fork)) {
    const data = await client(`/repos/${owner}/${encodeURIComponent(project.name)}/languages`);
    for (const [language, bytes] of Object.entries(data)) total[language] = (total[language] ?? 0) + countOf(bytes);
  }
  return total;
}

export function summarizeCalendar(calendar) {
  const days = calendar.weeks.flatMap(week => week.contributionDays).sort((a, b) => a.date.localeCompare(b.date));
  let streak = 0, longestStreak = 0;
  for (const day of days) {
    streak = day.contributionCount > 0 ? streak + 1 : 0;
    longestStreak = Math.max(longestStreak, streak);
  }
  return { contributions: calendar.totalContributions, activeDays: days.filter(day => day.contributionCount > 0).length, longestStreak };
}

export async function fetchActivity(client) {
  const query = 'query($login:String!){user(login:$login){contributionsCollection{contributionCalendar{totalContributions weeks{contributionDays{date contributionCount}}}}}}';
  const result = await client('/graphql', { body: { query, variables: { login: owner } } });
  const calendar = result.data?.user?.contributionsCollection?.contributionCalendar;
  if (result.errors?.length || !calendar) throw new Error('GitHub GraphQL returned no contribution calendar');
  return summarizeCalendar(calendar);
}

const picture = (path, alt, width) => `<picture><source media="(prefers-color-scheme: dark)" srcset="${path}-dark.svg"><img src="${path}-light.svg" alt="${xml(alt)}" width="${width}"></picture>`;
const link = (href, content) => `<a href="${href}">${content}</a>`;
const row = items => `<p align="center">\n${items.join('\n')}\n</p>`;
const projectFile = project => 'project-' + project.name.toLowerCase();

export function projectsHtml(projects) {
  const items = projects.map(p => link(`https://github.com/${owner}/${encodeURIComponent(p.name)}`, picture('assets/generated/' + projectFile(p), cards.projectAlt(p), 410)));
  if (projects.length % 2 || !projects.length) items.push(link(`https://github.com/${owner}?tab=repositories`, picture('assets/generated/more', `${more.title}. ${more.description} ${more.action}`, 410)));
  return row(items);
}

export function updateBlock(readme, name, content) {
  const start = `<!-- ${name}:START -->`, end = `<!-- ${name}:END -->`;
  if (readme.split(start).length !== 2 || readme.split(end).length !== 2 || readme.indexOf(end) < readme.indexOf(start)) throw new Error('Missing or duplicated markers: ' + name);
  return readme.slice(0, readme.indexOf(start) + start.length) + '\n' + content + '\n' + readme.slice(readme.indexOf(end));
}

const exists = async path => readFile(path, 'utf8').catch(error => { if (error.code === 'ENOENT') return null; throw error; });

// `activity` is null without a token. The live cards then keep their last real data.
export async function writeProfile({ projects, languages, activity }, target = root) {
  const branding = join(target, 'assets/branding'), generated = join(target, 'assets/generated');
  await mkdir(branding, { recursive: true });
  await mkdir(generated, { recursive: true });

  const stats = cards.statRows({ projects, activity }), shares = cards.languageRows(languages);
  const art = new Map(await Promise.all(projects.map(async p => {
    const path = projectExtras[p.name.toLowerCase()]?.art;
    return [p.name, path ? await readFile(join(root, path), 'utf8') : null];
  })));
  const rows = cards.stackRows(stack), current = new Set(projects.map(projectFile));
  for (const file of await readdir(generated)) {
    if (file.startsWith('project-') && !current.has(file.replace(/-(dark|light)\.svg$/, ''))) await rm(join(generated, file));
  }

  // Written by the Platane/snk step of the workflow, right before this script runs.
  const snake = await exists(join(target, '.cache/snake.svg'));

  for (const mode of modes) {
    const save = (folder, name, content) => writeFile(join(folder, `${name}-${mode}.svg`), content);
    await save(branding, 'hero', heroSvg(mode, profile));
    await save(branding, 'footer', footerSvg(mode, profile));
    for (const group of stack) await save(branding, 'stack-' + group.id, cards.stackSvg(group, mode, rows));
    for (const project of projects) await save(generated, projectFile(project), cards.projectSvg(project, mode, art.get(project.name)));
    await save(generated, 'more', cards.moreSvg(mode, more));
    if (activity) {
      await save(generated, 'stats', cards.statsSvg(stats, mode));
      await save(generated, 'languages', cards.languagesSvg(shares, mode));
    }
    if (snake) await save(generated, 'snake', cards.snakeCard(snake, mode));
  }

  const path = join(target, 'README.md');
  let readme = await readFile(path, 'utf8');
  readme = updateBlock(readme, 'PROJECTS', projectsHtml(projects));
  readme = updateBlock(readme, 'STACK', row(stack.map(group => picture('assets/branding/stack-' + group.id, cards.stackAlt(group), 410))));
  if (activity) {
    readme = updateBlock(readme, 'LIVE', row([
      picture('assets/generated/stats', cards.statsAlt(stats), 410),
      picture('assets/generated/languages', cards.languagesAlt(shares), 410),
      picture('assets/generated/snake', 'Animated snake eating its way through my GitHub contribution calendar of the past year', 824),
    ]));
  }
  await writeFile(path, readme);
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const token = process.env.GITHUB_TOKEN;
  const client = createClient({ token });
  const projects = publicProjects(await fetchPublicRepos(client));
  const languages = await fetchLanguages(client, projects);
  // GraphQL always requires a token.
  const activity = token ? await fetchActivity(client) : null;
  await writeProfile({ projects, languages, activity });
  console.log(`Updated profile using ${projects.length} public project repositories${activity ? '' : ' (no GITHUB_TOKEN: live cards unchanged)'}.`);
}
