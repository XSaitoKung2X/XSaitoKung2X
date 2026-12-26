export const modes = ['dark', 'light'];

export const themes = {
  // Night: crimson moon over obsidian.
  dark: {
    ink: '#fff4f3', muted: '#cdaab1', accent: '#ff6f88', accentDeep: '#d3254f', peach: '#ffc3ae',
    base: ['#1a0b14', '#0c070d'],
    glow: ['#a3173f', '#5b1a3f', '#e0506c'],
    glass: { fill: '#ffc4d0', fillOpacity: [.13, .04], edge: '#ffe3e6', edgeOpacity: [.6, .1], chip: .09, line: '#ffc4d0', lineOpacity: .17, track: .13 },
    snake: { body: '#ffd2bf', dots: ['#2b111d', '#94264c', '#c4365f', '#ef5a7c', '#ffa3b2'] },
  },
  // Dawn: the same scene in daylight.
  light: {
    ink: '#33101c', muted: '#7d4a58', accent: '#b8154a', accentDeep: '#8f0f38', peach: '#e8604f',
    base: ['#fff7f5', '#ffe6e4'],
    glow: ['#ff9db0', '#ffc9b8', '#ff7f98'],
    glass: { fill: '#ffffff', fillOpacity: [.78, .42], edge: '#ffffff', edgeOpacity: [1, .55], chip: .78, line: '#d98a9b', lineOpacity: .32, track: .95 },
    snake: { body: '#5c1430', dots: ['#f8dfe1', '#ffb9c5', '#f77f98', '#dc3f66', '#a80f40'] },
  },
};

export const xml = value => String(value).replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' }[char]));

export const num = value => String(Math.round(value * 100) / 100);

export function svg({ width, height, title, desc, body }) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-labelledby="title desc">
<title id="title">${xml(title)}</title><desc id="desc">${xml(desc)}</desc>
${body}
</svg>
`;
}

// Transparent strip below every card. It keeps cards apart when they stack on small screens.
const GUTTER = 6;

// Shared glass surface. Soft gradients stand in for a blurred backdrop, so
// viewers never pay for a filter on every animation frame.
export function glassCard({ mode, width, height, title, desc, body, glow = [[.95, 0], [.1, 1], [.6, .4]], radius = 24, defs = '' }) {
  const t = themes[mode], g = t.glass;
  const spots = glow.map(([x, y], i) => `<ellipse cx="${num(x * width)}" cy="${num(y * height)}" rx="${num(width * [.52, .55, .3][i])}" ry="${num(Math.max(height, width * .4) * [.8, .7, .5][i])}" fill="url(#glow${i})"/>`).join('');
  return svg({
    width, height: height + GUTTER, title, desc,
    body: `<defs>
<linearGradient id="base" x2=".6" y2="1"><stop stop-color="${t.base[0]}"/><stop offset="1" stop-color="${t.base[1]}"/></linearGradient>
${t.glow.map((c, i) => `<radialGradient id="glow${i}"><stop stop-color="${c}" stop-opacity="${[.8, .7, .16][i]}"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></radialGradient>`).join('\n')}
<linearGradient id="glass" x2=".5" y2="1"><stop stop-color="${g.fill}" stop-opacity="${g.fillOpacity[0]}"/><stop offset="1" stop-color="${g.fill}" stop-opacity="${g.fillOpacity[1]}"/></linearGradient>
<linearGradient id="edge" x2="1" y2="1"><stop stop-color="${g.edge}" stop-opacity="${g.edgeOpacity[0]}"/><stop offset=".45" stop-color="${g.edge}" stop-opacity="${g.edgeOpacity[1]}"/><stop offset="1" stop-color="${t.accent}" stop-opacity=".55"/></linearGradient>
<linearGradient id="hot" x2="1" y2="1"><stop stop-color="${t.peach}"/><stop offset=".45" stop-color="${t.accent}"/><stop offset="1" stop-color="${t.accentDeep}"/></linearGradient>
<clipPath id="card"><rect x="1" y="1" width="${width - 2}" height="${height - 2}" rx="${radius}"/></clipPath>
${defs}</defs>
<g clip-path="url(#card)"><rect width="${width}" height="${height}" fill="url(#base)"/>${spots}<rect width="${width}" height="${height}" fill="url(#glass)"/></g>
${body}
<rect x="1" y="1" width="${width - 2}" height="${height - 2}" rx="${radius}" fill="none" stroke="url(#edge)" stroke-width="1.5"/>`,
  });
}
