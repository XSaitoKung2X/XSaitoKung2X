import test from 'node:test';
import assert from 'node:assert/strict';
import { publicProjects, fetchPublicRepos, projectTable, updateReadme, statsSvg, languageSvg } from '../scripts/update-profile.mjs';

const repo = (name, extra={})=>({name,private:false,visibility:'public',owner:{login:'XSaitoKung2X'},description:'Public tool',language:'Rust',license:{spdx_id:'MIT'},stargazers_count:0,forks_count:0,...extra});

test('excludes private, internal, foreign, malformed and profile repositories',()=>{
  const results=publicProjects([repo('public-tool'),repo('hidden',{private:true,visibility:'private'}),repo('internal',{visibility:'internal'}),repo('foreign',{owner:{login:'someone'}}),repo('XSaitoKung2X'),repo('bad/path'),repo('missing',{visibility:undefined}),repo('public-tool')]);
  assert.deepEqual(results.map(r=>r.name),['public-tool']);
  assert.ok(!projectTable(results).includes('hidden'));
});
test('uses actual counts and separates archived/fork status',()=>{
  const results=publicProjects([repo('alpha',{stargazers_count:7,forks_count:3}),repo('beta',{stargazers_count:5,archived:true,fork:true})]);
  assert.match(statsSvg(results,'dark'),/Total stars: 12/);
  assert.match(statsSvg(results,'light'),/Total forks: 3/);
  assert.match(statsSvg(results,'dark'),/Original, non-archived: 1/);
  assert.match(projectTable(results),/Fork, Archived/);
  assert.throws(()=>publicProjects([repo('invalid',{stargazers_count:null})]));
});
test('handles missing description and escapes markdown and SVG data',()=>{
  const result=publicProjects([repo('disclaude',{description:null}),repo('hostile',{description:'<img src=x>|[link](evil)\n**bold**',language:'<script>'})]);
  const table=projectTable(result);
  assert.match(table,/Cross-platform Claude Code/);
  assert.ok(!table.includes('<img'));
  assert.ok(table.includes('&#124;'));
  const svg=languageSvg(result,'dark');
  assert.ok(svg.includes('&lt;script&gt;'));
  assert.ok(!svg.includes('<script>'));
});
test('language distribution counts repositories, including unclassified',()=>{
  const projects=publicProjects([repo('a'),repo('b'),repo('c',{language:null})]);
  const svg=languageSvg(projects,'light');
  assert.match(svg,/Rust: 2 repositories/);
  assert.match(svg,/66\.7%/);
  assert.match(svg,/Unclassified: 1 repositories/);
  assert.match(languageSvg([],'dark'),/No public project repositories/);
});
test('replaces markers exactly and is idempotent',()=>{
  const original='Header\n<!-- PUBLIC_PROJECTS:START -->\nold\n<!-- PUBLIC_PROJECTS:END -->\nFooter';
  const next=updateReadme(original,'new');
  assert.equal(next,'Header\n<!-- PUBLIC_PROJECTS:START -->\nnew\n<!-- PUBLIC_PROJECTS:END -->\nFooter');
  assert.equal(updateReadme(next,'new'),next);
  assert.throws(()=>updateReadme('No markers','new'));
  assert.throws(()=>updateReadme(original+original,'new'));
});
test('paginates public endpoint without authentication',async()=>{
  const requests=[];
  const data=await fetchPublicRepos(async(url,options)=>{
    requests.push(url);
    assert.equal(url.host,'api.github.com');
    assert.equal(url.pathname,'/users/XSaitoKung2X/repos');
    assert.ok(!('Authorization' in options.headers));
    const page=Number(url.searchParams.get('page'));
    return {ok:true,json:async()=>page===1?Array.from({length:100},(_,i)=>repo('repo-'+i)):[repo('last')]};
  });
  assert.equal(requests.length,2);
  assert.equal(data.length,101);
});
test('API failure does not silently substitute empty data',async()=>{
  await assert.rejects(fetchPublicRepos(async()=>({ok:false,status:403})),/HTTP 403/);
});
