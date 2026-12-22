import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
export const owner = 'XSaitoKung2X';
const START = '<!-- PUBLIC_PROJECTS:START -->';
const END = '<!-- PUBLIC_PROJECTS:END -->';
const fallbackDescriptions = {
  disclaude: 'Cross-platform Claude Code activity, usage metrics and Discord Rich Presence, with a privacy-focused local dashboard.',
};
const themes = {
  dark: { bg: '#09090b', panel: '#181015', fg: '#fafafa', muted: '#aaa0a8', border: '#522431', accent: '#f16b85', colors: ['#f16b85','#cf4263','#a82a4a','#87546a','#bb8397','#72717d','#4b3846'] },
  light: { bg: '#faf7f8', panel: '#f7e6ea', fg: '#21151a', muted: '#65545b', border: '#e4afb9', accent: '#a7193e', colors: ['#a7193e','#d14c6a','#e98397','#99546b','#76586c','#827c88','#c8a9b5'] },
};
export const xml = value => String(value).replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[char]));
const cell = value => xml(String(value).replace(/[\r\n\t]+/g, ' ')).replace(/[|\\`*_[\]~!]/g, char => '&#' + char.charCodeAt(0) + ';');
const number = value => {
  if (!Number.isSafeInteger(value) || value < 0) throw new Error('Invalid public repository count');
  return value;
};
export function publicProjects(repos) {
  if (!Array.isArray(repos)) throw new Error('Expected array of repositories');
  const unique = new Map();
  for (const repo of repos) {
    if (repo?.private !== false || repo.visibility !== 'public' || repo.owner?.login?.toLowerCase() !== owner.toLowerCase()) continue;
    if (typeof repo.name !== 'string' || !/^[A-Za-z0-9._-]+$/.test(repo.name) || repo.name.toLowerCase() === owner.toLowerCase()) continue;
    unique.set(repo.name.toLowerCase(), {
      name: repo.name,
      description: typeof repo.description === 'string' && repo.description.trim() ? repo.description : fallbackDescriptions[repo.name.toLowerCase()] ?? '—',
      language: typeof repo.language === 'string' && repo.language.trim() ? repo.language : 'Unclassified',
      license: typeof repo.license?.spdx_id === 'string' && repo.license.spdx_id !== 'NOASSERTION' ? repo.license.spdx_id : '—',
      stars: number(repo.stargazers_count),
      forks: number(repo.forks_count),
      archived: repo.archived === true,
      fork: repo.fork === true,
    });
  }
  return [...unique.values()].sort((a,b) => b.stars-a.stars || a.name.localeCompare(b.name, 'en'));
}

export async function fetchPublicRepos(fetcher = fetch) {
  const result = [];
  const headers = { 'Accept': 'application/vnd.github+json', 'X-GitHub-Api-Version': '2026-03-10', 'User-Agent': 'XSaitoKung2X-profile' };
  // Intentionally unauthenticated: the repository endpoint returns only public data.
  for (let page = 1; ; page++) {
    const url = new URL('https://api.github.com/users/' + owner + '/repos');
    url.search = new URLSearchParams({type:'owner', sort:'full_name', direction:'asc', per_page:'100', page:String(page)});
    const response = await fetcher(url, {headers, signal: AbortSignal.timeout(30_000)});
    if (!response.ok) throw new Error('GitHub API request failed: HTTP ' + response.status);
    const data = await response.json();
    if (!Array.isArray(data)) throw new Error('GitHub API returned an invalid response');
    result.push(...data);
    if (data.length < 100) return result;
  }
}

export function projectTable(projects) {
  if (!projects.length) return 'No public project repositories are currently listed.';
  const rows = projects.map(p => {
    const name = p.name;
    const url = 'https://github.com/' + owner + '/' + encodeURIComponent(name);
    const flags = [p.fork && 'Fork', p.archived && 'Archived'].filter(Boolean).join(', ');
    return '| [**' + cell(name) + '**](' + url + ')' + (flags ? ' · ' + flags : '') + ' | ' + cell(p.description) + ' | ' + cell(p.language) + ' | ' + cell(p.license) + ' | ' + p.stars + ' |';
  });
  return ['| Project | Description | Language | License | Stars |', '| :-- | :-- | :-- | :-- | --: |', ...rows].join('\n');
}
export function updateReadme(readme, table) {
  if (readme.split(START).length !== 2 || readme.split(END).length !== 2 || readme.indexOf(END) < readme.indexOf(START)) throw new Error('Missing or duplicated project markers');
  return readme.slice(0,readme.indexOf(START)+START.length) + '\n' + table + '\n' + readme.slice(readme.indexOf(END));
}
const fmt = n => new Intl.NumberFormat('en-US').format(n);
function frame(t, title, height, body, desc='Generated from public GitHub repository data.') {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1000" height="${height}" viewBox="0 0 1000 ${height}" role="img" aria-labelledby="title desc">
<title id="title">${xml(title)}</title><desc id="desc">${xml(desc)}</desc>
<rect x="1" y="1" width="998" height="${height-2}" rx="16" fill="${t.bg}" stroke="${t.border}"/>
<path d="M25 25h5v20h-5z" fill="${t.accent}"/>
<g font-family="system-ui, -apple-system, Segoe UI, sans-serif">
<text x="42" y="42" fill="${t.fg}" font-size="21" font-weight="700">${xml(title)}</text>
${body}
</g></svg>\n`;
}

export function statsSvg(projects, mode) {
  const t = themes[mode];
  const metrics = [
    ['Public repositories',projects.length],
    ['Total stars',projects.reduce((n,p)=>n+p.stars,0)],
    ['Total forks',projects.reduce((n,p)=>n+p.forks,0)],
    ['Original, non-archived',projects.filter(p=>!p.fork&&!p.archived).length],
  ];
  const body = metrics.map(([label,value],i)=>{
    const x=25+i*240;
    return `<rect x="${x}" y="66" width="230" height="86" rx="10" fill="${t.panel}"/>
<text x="${x+15}" y="91" fill="${t.muted}" font-size="14">${xml(label)}</text>
<text x="${x+15}" y="130" fill="${t.accent}" font-size="29" font-weight="700">${fmt(value)}</text>`;
  }).join('\n');
  return frame(t,'Public repository overview',174,body,metrics.map(([k,v])=>k+': '+v).join('; '));
}
export function languageSvg(projects, mode) {
  const t=themes[mode];
  const counts=new Map();
  for(const p of projects) counts.set(p.language,(counts.get(p.language)??0)+1);
  let entries=[...counts].sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0],'en'));
  if(entries.length>7) entries=[...entries.slice(0,6),['Other languages',entries.slice(6).reduce((n,e)=>n+e[1],0)]];
  const total=projects.length;
  if(!total) return frame(t,'Primary languages',118,`<text x="30" y="86" fill="${t.muted}" font-size="16">No public project repositories to classify.</text>`);
  let x=25;
  const bars=entries.map(([_,count],i)=>{
    const width=count/total*950;
    const rect=`<rect x="${x.toFixed(3)}" y="63" width="${width.toFixed(3)}" height="14" fill="${t.colors[i]}"/>`;
    x+=width; return rect;
  }).join('');
  const legend=entries.map(([lang,count],i)=>{
    const col=i%3, row=Math.floor(i/3), lx=25+col*320, ly=106+row*28;
    const label=lang.length>24?lang.slice(0,23)+'…':lang;
    return `<rect x="${lx}" y="${ly-11}" width="12" height="12" rx="3" fill="${t.colors[i]}"/>
<text x="${lx+20}" y="${ly}" fill="${t.fg}" font-size="14">${xml(label)} <tspan fill="${t.muted}">${fmt(count)} · ${(count/total*100).toFixed(1)}%</tspan></text>`;
  }).join('\n');
  return frame(t,'Primary languages',119+Math.floor((entries.length-1)/3)*28,bars+legend,entries.map(([k,v])=>k+': '+v+' repositories').join('; '));
}
export function pendingSnakeSvg(mode) {
  const t=themes[mode];
  return frame(t,'Contribution animation',120,`<text x="30" y="84" font-size="16" fill="${t.muted}">The first successful GitHub Actions run will generate the animation.</text>`,'Waiting for the first successful workflow run; no contribution data has been fabricated.');
}
export async function writeProfile(projects, target=root) {
  const readmePath=join(target,'README.md');
  const readme=await readFile(readmePath,'utf8');
  const next=updateReadme(readme,projectTable(projects));
  const generated=join(target,'assets','generated');
  await mkdir(generated,{recursive:true});
  for(const mode of ['dark','light']){
    await writeFile(join(generated,'stats-'+mode+'.svg'),statsSvg(projects,mode));
    await writeFile(join(generated,'languages-'+mode+'.svg'),languageSvg(projects,mode));
  }
  await writeFile(readmePath,next);
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  const projects=publicProjects(await fetchPublicRepos());
  await writeProfile(projects);
  console.log('Updated profile using '+projects.length+' public project repositories.');
}
