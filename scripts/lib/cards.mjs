import { themes, glassCard, num } from './theme.mjs';
import { text, icon, measure, wrap } from './text.mjs';

const WIDTH = 410, WIDE = 840, PAD = 26;
const fmt = value => new Intl.NumberFormat('en-US').format(value);
const count = (value, one, many = one + 's') => `${fmt(value)} ${value === 1 ? one : many}`;

const surface = (t, x, y, w, h, r) => `<rect x="${num(x)}" y="${num(y)}" width="${num(w)}" height="${num(h)}" rx="${r}" fill="${t.glass.fill}" fill-opacity="${t.glass.chip}" stroke="${t.glass.line}" stroke-opacity="${t.glass.lineOpacity}"/>`;

function chip(t, { x, y, label, icon: name, size = 14, height = 32 }) {
  const left = name ? 33 : 13, width = left + measure(label, size, 'bold') + 13;
  return {
    width,
    svg: surface(t, x, y, width, height, height / 2)
      + (name ? icon(name, { x: x + 12, y: y + height / 2 - 8, size: 16, color: t.accent }) : '')
      + text(label, { x: x + left, y: y + height / 2 + size * .36, size, face: 'bold', fill: t.ink }),
  };
}

function flow(t, items, { x, y, width, gap = 8, height = 32 }) {
  let cx = x, cy = y, rows = 1, out = '';
  for (const item of items) {
    const size = chip(t, { ...item, x: 0, y: 0, height }).width;
    if (cx > x && cx + size > x + width) { cx = x; cy += height + gap; rows++; }
    out += chip(t, { ...item, x: cx, y: cy, height }).svg;
    cx += size + gap;
  }
  return { svg: out, rows };
}

function heading(t, title, name) {
  return surface(t, PAD, 24, 36, 36, 12) + icon(name, { x: PAD + 9, y: 33, size: 18, color: t.accent })
    + text(title, { x: PAD + 48, y: 48, size: 17, face: 'display', fill: t.ink });
}

const artMotion = `<style>
.dc-body{animation:bob 3.2s ease-in-out infinite alternate}.dc-blink{transform-origin:60px 63px;animation:blink 4.4s infinite}
.dc-type rect{animation:type 1.1s steps(2) infinite alternate}.dc-type rect:nth-child(2){animation-delay:-.4s}.dc-type rect:nth-child(3){animation-delay:-.8s}
@keyframes bob{to{transform:translateY(-3px)}}@keyframes blink{0%,92%,100%{transform:none}96%{transform:scaleY(.1)}}@keyframes type{to{opacity:.35}}
@media (prefers-reduced-motion:reduce){*{animation:none!important}}
</style>`;

const inner = source => source.slice(source.indexOf('>', source.indexOf('<svg')) + 1, source.lastIndexOf('</svg>'));

export function projectSvg(project, mode, art) {
  const t = themes[mode], height = 252;
  const facts = [
    project.language && { label: project.language, icon: 'code-xml' },
    project.license && { label: project.license, icon: 'scale' },
    project.stars > 0 && { label: fmt(project.stars), icon: 'star' },
    project.forks > 0 && { label: fmt(project.forks), icon: 'git-fork' },
    project.fork && { label: 'Fork' },
    project.archived && { label: 'Archived' },
  ].filter(Boolean);
  const logo = art
    ? surface(t, PAD, 24, 68, 68, 20) + `<svg x="${PAD + 4}" y="28" width="60" height="60" viewBox="12 6 104 104">${inner(art)}</svg>`
    : surface(t, PAD, 24, 68, 68, 20) + icon('folder-git-2', { x: PAD + 19, y: 43, size: 30, color: t.accent });
  let size = 22;
  while (size > 13 && measure(project.name, size, 'display') > WIDTH - 2 * PAD - 86 - 44) size--;
  const lines = wrap(project.description, { size: 15, width: WIDTH - 2 * PAD, lines: 3 });
  const body = (art ? artMotion : '') + logo
    + text(project.name, { x: PAD + 86, y: 58 + size * .36, size, face: 'display', fill: t.ink })
    + `<circle cx="${WIDTH - PAD - 17}" cy="58" r="17" fill="url(#hot)"/>` + icon('arrow-up-right', { x: WIDTH - PAD - 26, y: 49, size: 18, color: '#fff' })
    + lines.map((line, i) => text(line, { x: PAD, y: 124 + i * 23, size: 15, fill: t.ink, opacity: .84 })).join('')
    + flow(t, facts, { x: PAD, y: height - 58, width: WIDTH - 2 * PAD }).svg;
  return glassCard({ mode, width: WIDTH, height, title: project.name, desc: projectAlt(project), body });
}

export const projectAlt = p => `${p.name}: ${p.description}` + [
  p.language && ` Written in ${p.language}.`, p.license && ` ${p.license} license.`,
  p.stars > 0 && ` ${count(p.stars, 'star')}.`, p.forks > 0 && ` ${count(p.forks, 'fork')}.`,
  p.fork && ' Fork.', p.archived && ' Archived.',
].filter(Boolean).join('');

// Fills the free half of the last row when the number of projects is odd.
export function moreSvg(mode, { title, description, action }) {
  const t = themes[mode], height = 252;
  const label = measure(action, 14.5, 'bold'), width = label + 66;
  const body = surface(t, PAD, 24, 68, 68, 20) + icon('folder-git-2', { x: PAD + 19, y: 43, size: 30, color: t.accent })
    + text(title, { x: PAD + 86, y: 65, size: 20, face: 'display', fill: t.ink })
    + wrap(description, { size: 15, width: WIDTH - 2 * PAD, lines: 3 }).map((line, i) => text(line, { x: PAD, y: 124 + i * 23, size: 15, fill: t.ink, opacity: .84 })).join('')
    + `<rect x="${PAD}" y="${height - 62}" width="${num(width)}" height="38" rx="19" fill="url(#hot)"/>`
    + text(action, { x: PAD + 20, y: height - 37.8, size: 14.5, face: 'bold', fill: mode === 'dark' ? '#2a0713' : '#fff' })
    + icon('arrow-up-right', { x: PAD + label + 30, y: height - 52, size: 18, color: mode === 'dark' ? '#2a0713' : '#fff' });
  return glassCard({ mode, width: WIDTH, height, title, desc: description, body, glow: [[.05, 0], [.95, 1], [.5, .5]] });
}

export function stackSvg(group, mode, rows) {
  const t = themes[mode];
  const chips = flow(t, group.items.map(([label, name]) => ({ label, icon: name })), { x: PAD, y: 78, width: WIDTH - 2 * PAD });
  const height = 78 + rows * 40 - 8 + PAD;
  return glassCard({
    mode, width: WIDTH, height, title: group.title, desc: stackAlt(group), body: heading(t, group.title, group.icon) + chips.svg,
    glow: { languages: [[.95, 0], [.1, 1], [.6, .4]], frontend: [[.05, 0], [.95, 1], [.4, .6]], backend: [[1, 1], [0, .1], [.5, .3]] }[group.id] ?? [[0, 1], [1, 0], [.5, .5]],
  });
}
export const stackRows = groups => Math.max(...groups.map(group => flow(themes.dark, group.items.map(([label, name]) => ({ label, icon: name })), { x: PAD, y: 0, width: WIDTH - 2 * PAD }).rows));
export const stackAlt = group => `${group.title}: ${group.items.map(([label]) => label).join(', ')}`;

const ROWS_TOP = 82, ROW = 34, LIVE_HEIGHT = ROWS_TOP + 5 * ROW + 14;

// Zero values are left out instead of being dressed up.
export function statRows({ projects, activity }) {
  const sum = key => projects.reduce((total, project) => total + project[key], 0);
  return [
    ['Contributions, past year', activity?.contributions, 'git-commit-horizontal'],
    ['Active days, past year', activity?.activeDays, 'calendar-check-2'],
    ['Longest streak', activity?.longestStreak, 'flame', value => count(value, 'day')],
    ['Stars earned', sum('stars'), 'star'],
    ['Public projects', projects.length, 'folder-git-2'],
  ].filter(([, value]) => value > 0).map(([label, value, name, format = fmt]) => ({ label, value: format(value), icon: name }));
}
export const statsAlt = rows => rows.length ? rows.map(row => `${row.label}: ${row.value}`).join('. ') + '.' : 'No public activity yet.';

export function statsSvg(rows, mode) {
  const t = themes[mode], gap = 5 * ROW / Math.max(rows.length, 3);
  const body = heading(t, 'Activity', 'activity') + rows.map((row, i) => {
    const y = ROWS_TOP + gap * i + gap / 2;
    return (i ? `<path d="M${PAD} ${num(y - gap / 2)}H${WIDTH - PAD}" stroke="${t.glass.line}" stroke-opacity="${t.glass.lineOpacity}"/>` : '')
      + icon(row.icon, { x: PAD, y: y - 9, size: 18, color: t.accent })
      + text(row.label, { x: PAD + 30, y: y + 5.2, size: 15, fill: t.ink, opacity: .84 })
      + text(row.value, { x: WIDTH - PAD, y: y + 6.2, size: 17, face: 'display', fill: t.ink, anchor: 'end' });
  }).join('');
  return glassCard({ mode, width: WIDTH, height: LIVE_HEIGHT, title: 'Activity', desc: statsAlt(rows), body });
}

// Share of code by bytes, as reported by GitHub for original public repositories.
export function languageRows(bytes) {
  const sorted = Object.entries(bytes).filter(([, size]) => size > 0).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'en'));
  const total = sorted.reduce((sum, [, size]) => sum + size, 0);
  const shown = sorted.length > 5 ? [...sorted.slice(0, 4), ['Other', sorted.slice(4).reduce((sum, [, size]) => sum + size, 0)]] : sorted;
  return shown.map(([label, size]) => ({ label, share: size / total, value: (size / total * 100).toFixed(1) + '%' }));
}
export const languagesAlt = rows => rows.length ? 'Share of public code by bytes. ' + rows.map(row => `${row.label}: ${row.value}`).join(', ') + '.' : 'No public code to measure yet.';

export function languagesSvg(rows, mode) {
  const t = themes[mode], barX = PAD + 108, barWidth = WIDTH - PAD - 62 - barX;
  const body = heading(t, 'Code by language', 'languages') + (rows.length ? rows.map((row, i) => {
    const y = ROWS_TOP + ROW * i + ROW / 2;
    return text(row.label, { x: PAD, y: y + 5.2, size: 15, fill: t.ink, opacity: .84 })
      + `<rect x="${barX}" y="${y - 4}" width="${barWidth}" height="8" rx="4" fill="${mode === 'dark' ? t.glass.fill : t.snake.dots[0]}" fill-opacity="${t.glass.track}"/>`
      + `<rect x="${barX}" y="${y - 4}" width="${num(Math.max(row.share * barWidth, 8))}" height="8" rx="4" fill="${t.accent}"/>`
      + text(row.value, { x: WIDTH - PAD, y: y + 5, size: 14, face: 'bold', fill: t.ink, anchor: 'end' });
  }).join('') : text('No public code to measure yet.', { x: PAD, y: 110, size: 15, fill: t.ink }));
  return glassCard({ mode, width: WIDTH, height: LIVE_HEIGHT, title: 'Code by language', desc: languagesAlt(rows), body, glow: [[.05, 0], [.95, 1], [.4, .6]] });
}

// Takes the plain Platane/snk output, applies the theme colors and puts it on glass.
export function snakeCard(raw, mode) {
  const viewBox = raw.match(/<svg[^>]*viewBox="([-\d. ]+)"/)?.[1];
  if (!viewBox || !/:root\{[^}]*\}/.test(raw) || /<script|<foreignObject|\son\w+=/i.test(raw)) throw new Error('Unexpected contribution animation');
  const [, , w, h] = viewBox.split(' ').map(Number);
  const width = WIDE - 2 * PAD, height = width * h / w, t = themes[mode], { body: color, dots } = t.snake;
  const animation = inner(raw).replace(/<desc>.*?<\/desc>/s, '')
    .replace(/:root\{[^}]*\}/, `:root{--cb:#1b1f230a;--cs:${color};--ce:${dots[0]};${dots.map((dot, i) => `--c${i}:${dot}`).join(';')}}`)
    .replace('</style>', '@media (prefers-reduced-motion:reduce){.c,.s,.u{animation:none!important}}</style>');
  const body = heading(t, 'A year of contributions', 'calendar-check-2')
    + `<svg x="${PAD}" y="66" width="${width}" height="${num(height)}" viewBox="${viewBox}">${animation}</svg>`;
  return glassCard({ mode, width: WIDE, height: Math.round(66 + height + 20), title: 'A year of contributions', desc: 'A snake eats its way through the GitHub contribution calendar of the past year.', body, glow: [[.2, 0], [.85, 1], [.5, .5]] });
}
