import { themes, svg, num } from './theme.mjs';
import { text, icon, measure } from './text.mjs';

const W = 840, H = 350, HORIZON = 270;

const palettes = {
  dark: {
    sky: [[0, '#07050b'], [.42, '#1b0a1a'], [.74, '#4d1029'], [1, '#a1254a']],
    moon: [[0, '#ffe2d3'], [.45, '#ff8d8c'], [1, '#d12450']], halo: '#ff4f73', haloOpacity: .55,
    cloud: '#2a0c1e', cloudLight: '#7a1c3d', ridge: ['#641735', '#3a0e23'], mist: '#c23a5d',
    water: [[0, '#7d1b3b'], [.3, '#2f0b1e'], [1, '#0b060d']], glint: '#ff9a96',
    gate: '#14070f', gateRim: '#ff6f88', figure: '#0d050b', scarf: '#ff3d63', scarfDeep: '#b3133f',
    bark: '#5a2a3c', petals: ['#ffb7c5', '#ff8fa6', '#ffd9df'], heart: '#d3254f', star: '#ffe3dc',
    panel: [['#ffd3db', .2], ['#ff9fb2', .07]], panelBase: '#2a0a1a', panelBaseOpacity: .42, mistOpacity: .8,
  },
  light: {
    sky: [[0, '#ffeeea'], [.42, '#ffdcd8'], [.74, '#ffc0bd'], [1, '#ffa79f']],
    moon: [[0, '#ff8a78'], [.5, '#f2445f'], [1, '#cf1748']], halo: '#ffffff', haloOpacity: .9,
    cloud: '#fff6f4', cloudLight: '#ffffff', ridge: ['#eb9aa6', '#d9748a'], mist: '#fff1ee',
    water: [[0, '#ffd3cc'], [.35, '#ffc2c0'], [1, '#f7a5ad']], glint: '#ffffff',
    gate: '#8a1236', gateRim: '#ffb3a8', figure: '#3a0c1e', scarf: '#ff3d63', scarfDeep: '#b3133f',
    bark: '#5c2436', petals: ['#ff9db3', '#ff7f9b', '#ffc4d0'], heart: '#b8154a', star: '#ffffff',
    panel: [['#ffffff', .78], ['#ffffff', .46]], panelBase: '#fff3f1', panelBaseOpacity: .3, mistOpacity: 1,
  },
};

// Small deterministic generator, so rebuilding never produces a noisy diff.
function random(seed) {
  let state = seed;
  return () => {
    state = (state * 1664525 + 1013904223) % 4294967296;
    return state / 4294967296;
  };
}

const stops = list => list.map(([offset, color]) => `<stop offset="${offset}" stop-color="${color}"/>`).join('');

const PETAL = 'M0 0C-4.6-2.6-5.6-8.6-1.9-12.4L0-10.6 1.9-12.4C5.6-8.6 4.6-2.6 0 0Z';

function blossom(p, x, y, scale, turn = 0, shade = 0) {
  const petals = [0, 72, 144, 216, 288].map(a => `<path d="${PETAL}" transform="rotate(${a})"/>`).join('');
  return `<g transform="translate(${x} ${y})rotate(${turn})scale(${scale})" fill="${p.petals[shade]}">${petals}<circle r="2" fill="${p.heart}"/></g>`;
}

function petalFall(p, { count, width, height, seed }) {
  const next = random(seed);
  let out = '';
  for (let i = 0; i < count; i++) {
    const x = num(next() * width * 1.15 - width * .2), y = num(next() * height);
    const duration = num(11 + next() * 10), delay = num(-next() * 20), scale = num(.45 + next() * .6);
    out += `<g class="fall" style="animation-duration:${duration}s;animation-delay:${delay}s"><g transform="translate(${x} ${y})"><path class="spin" style="animation-duration:${num(3 + next() * 4)}s;animation-delay:${delay}s" d="${PETAL}" fill="${p.petals[i % 3]}" transform="scale(${scale})rotate(${Math.round(next() * 360)})"/></g></g>`;
  }
  return out;
}

const motion = height => `<style>
.fall{animation:fall linear infinite}.spin{animation:spin ease-in-out infinite alternate}
.scarf{animation:wave 2.6s ease-in-out infinite alternate}.scarf.b{animation-duration:3.3s}
.glint{animation:glint 4s ease-in-out infinite alternate}.star{animation:glint 3s ease-in-out infinite alternate}
.drift{animation:drift 26s ease-in-out infinite alternate}
@keyframes fall{0%{transform:translate(-70px,-${height}px)}100%{transform:translate(190px,${height}px)}}
@keyframes spin{to{transform:rotate(150deg) scale(.55,.8)}}
@keyframes wave{0%{transform:rotate(-4deg) skewY(-3deg)}100%{transform:rotate(5deg) skewY(5deg)}}
@keyframes glint{to{opacity:.25}}
@keyframes drift{to{transform:translateX(26px)}}
@media (prefers-reduced-motion:reduce){*{animation:none!important}}
</style>`;

function torii(p, rim = true) {
  // Origin: centre between the pillars at the waterline.
  const shape = `
<path d="M-104-158C-62-149 62-149 104-158L99-143C60-136-60-136-99-143Z"/>
<path d="M-92-139C-56-133 56-133 92-139L89-128H-89Z"/>
<path d="M-78-104H78V-93H-78Z"/><path d="M-8-129H8V-103H-8Z"/>
<path d="M-60-129H-46L-52 8H-69Z"/><path d="M60-129H46L52 8H69Z"/>
<path d="M-73-2H-48V10H-73ZM48-2H73V10H48Z"/>`;
  return `${rim ? `<g transform="translate(-1.6 -1.4)" fill="${p.gateRim}">${shape}</g>` : ''}<g fill="${p.gate}">${shape}</g>`;
}

function swordsman(p) {
  // Roughly 100 units tall, seen from behind, wind from the left.
  const body = `
<path d="M-9-48L-1-48-3-20-5 0H-13L-11-22Z"/><path d="M1-48H10L12-22 15 0H7L3-22Z"/>
<path d="M-12-78C-6-82 6-82 12-78L15-60 13-46C18-36 25-28 36-23 28-21 24-21 21-22 24-17 27-14 31-12 20-12 12-17 7-26L4-18-1-27-6-17-9-27-15-20C-14-32-13-40-11-47L-14-60Z"/>
<path d="M-12-78C-17-76-19-68-20-60L-23-47-18-45-13-60Z"/><path d="M12-78C17-76 19-69 20-62L23-52 18-49 12-60Z"/>
<path d="M-8-90C-9-97-4-101 1-101 6-101 10-97 9-90 8-84 4-81 0-81-4-81-7-84-8-90Z"/>
<path d="M-8-86L-13-90-9-92-14-99-7-98-8-107 0-102 5-110 7-102 16-106 12-98 21-98 12-92 18-88 10-87C6-83-4-82-8-86Z"/>`;
  const blade = `<path d="M-32-37L23-60 24-57.6-31-34.2Z"/><path d="M20-63.5L25.5-54" stroke="${p.gateRim}" stroke-width="1.8"/><path d="M23-60L35-65.4 36-62.6 24-57.6Z"/>`;
  return `<g transform="translate(-1.5 -.8)" fill="${p.gateRim}" opacity=".9">${body}</g><g fill="${p.figure}">${body}${blade}</g>
<g transform="translate(2 -80)"><path class="scarf b" d="M0-2C16-10 26 4 42-4 54-10 62-8 74-15 68-3 58 2 46 5 30 9 18 3 0 5Z" fill="${p.scarfDeep}"/>
<path class="scarf" d="M-2-2C14-6 22 8 40 5 56 2 66 10 84 7 74 17 60 17 46 14 30 11 16 14-2 5Z" fill="${p.scarf}"/></g>
<path d="M-10-82C-4-78 6-78 11-82L10-75C4-72-5-72-10-75Z" fill="${p.scarf}"/>`;
}

function clouds(p, items) {
  return items.map(([x, y, w, light, opacity]) => {
    const color = light ? p.cloudLight : p.cloud;
    return `<g class="drift" fill="${color}" opacity="${opacity}"><rect x="${x}" y="${y}" width="${w}" height="9" rx="4.5"/><rect x="${x + w * .16}" y="${y - 7}" width="${num(w * .5)}" height="9" rx="4.5"/><rect x="${num(x + w * .34)}" y="${y + 7}" width="${num(w * .52)}" height="7" rx="3.5"/></g>`;
  }).join('');
}

function glints(p, cx, top, rows, spread, seed) {
  const next = random(seed);
  let out = '';
  for (let i = 0; i < rows; i++) {
    const w = (spread * (1 - i / rows * .55)) * (.45 + next() * .55), x = cx - w / 2 + (next() - .5) * 26;
    out += `<rect class="glint" style="animation-delay:${num(-next() * 4)}s" x="${num(x)}" y="${num(top + i * 6.6)}" width="${num(w)}" height="2" rx="1" fill="${p.glint}" opacity="${num(.75 - i / rows * .5)}"/>`;
  }
  return out;
}

const RIDGE_FAR = `M0 236C60 226 96 214 140 196 176 180 214 150 246 138L262 142 276 137C312 154 350 184 396 204 440 222 486 226 540 232 590 226 640 238 700 228 760 218 800 206 840 200V${HORIZON}H0Z`;
const RIDGE_NEAR = `M0 252C70 240 120 250 190 246 270 240 330 252 420 250 480 246 520 256 580 258 660 260 720 246 760 240 800 234 820 238 840 234V${HORIZON}H0Z`;

const PANEL = { x: 36, y: 64, w: 536, h: 192, r: 30 };

export function heroSvg(mode, profile) {
  const t = themes[mode], p = palettes[mode];
  const next = random(11);
  const moon = { x: 640, y: 146, r: 112 };
  const stars = Array.from({ length: 80 }, () => {
    const twinkle = next() > .6;
    return `<circle${twinkle ? ` class="star" style="animation-delay:${num(-next() * 3)}s"` : ''} cx="${num(next() * W)}" cy="${num(next() * next() * 200)}" r="${num(.5 + next() * .9)}" opacity="${num(.35 + next() * .6)}"/>`;
  }).join('');

  let chipX = PANEL.x + 32;
  const chips = profile.builds.map(({ label, icon: name }) => {
    const width = 44 + measure(label, 14.5, 'bold');
    const chip = `<rect x="${num(chipX)}" y="200" width="${num(width)}" height="32" rx="16" fill="${t.glass.fill}" fill-opacity="${mode === 'dark' ? .12 : .7}" stroke="${t.glass.edge}" stroke-opacity="${mode === 'dark' ? .22 : .95}"/>`
      + icon(name, { x: chipX + 12, y: 208, size: 16, color: t.accent }) + text(label, { x: chipX + 34, y: 221.2, size: 14.5, face: 'bold', fill: t.ink });
    chipX += width + 9;
    return chip;
  }).join('');

  // Inside the panel the scenery is redrawn with soft edges: a backdrop blur without a filter.
  const soft = (d, color) => `<path d="${d}" fill="${color}" opacity=".45"/>` + [10, 22, 36].map(w => `<path d="${d}" fill="none" stroke="${color}" stroke-width="${w}" stroke-linejoin="round" opacity=".14"/>`).join('');

  const body = `<defs>
<linearGradient id="sky" x2="0" y2="1">${stops(p.sky)}</linearGradient>
<linearGradient id="moon" x2=".25" y2="1">${stops(p.moon)}</linearGradient>
<radialGradient id="halo"><stop offset=".45" stop-color="${p.halo}" stop-opacity="${p.haloOpacity}"/><stop offset="1" stop-color="${p.halo}" stop-opacity="0"/></radialGradient>
<radialGradient id="softmoon"><stop offset=".55" stop-color="${p.moon[1][1]}" stop-opacity=".95"/><stop offset=".8" stop-color="${p.moon[1][1]}" stop-opacity=".6"/><stop offset="1" stop-color="${p.moon[2][1]}" stop-opacity="0"/></radialGradient>
<linearGradient id="far" x2="0" y2="1"><stop stop-color="${p.ridge[0]}"/><stop offset="1" stop-color="${p.mist}" stop-opacity="${p.mistOpacity}"/></linearGradient>
<linearGradient id="near" x2="0" y2="1"><stop stop-color="${p.ridge[1]}"/><stop offset="1" stop-color="${p.ridge[0]}"/></linearGradient>
<linearGradient id="water" x2="0" y2="1">${stops(p.water)}</linearGradient>
<linearGradient id="panel" x2=".7" y2="1">${p.panel.map(([c, o], i) => `<stop offset="${i}" stop-color="${c}" stop-opacity="${o}"/>`).join('')}</linearGradient>
<linearGradient id="edge" x2="1" y2="1"><stop stop-color="#fff" stop-opacity="${mode === 'dark' ? .75 : 1}"/><stop offset=".5" stop-color="#fff" stop-opacity="${mode === 'dark' ? .12 : .6}"/><stop offset="1" stop-color="${t.accent}" stop-opacity=".7"/></linearGradient>
<linearGradient id="name" x2="1" y2=".25"><stop stop-color="${t.ink}"/><stop offset=".5" stop-color="${t.ink}"/><stop offset="1" stop-color="${t.accent}"/></linearGradient>
<clipPath id="frame"><rect width="${W}" height="${H}" rx="28"/></clipPath>
<clipPath id="glass"><rect x="${PANEL.x}" y="${PANEL.y}" width="${PANEL.w}" height="${PANEL.h}" rx="${PANEL.r}"/></clipPath>
<clipPath id="sea"><rect y="${HORIZON}" width="${W}" height="${H - HORIZON}"/></clipPath>
</defs>${motion(H)}
<g clip-path="url(#frame)">
<rect width="${W}" height="${HORIZON}" fill="url(#sky)"/>
<g fill="${p.star}">${mode === 'dark' ? stars : ''}</g>
<circle cx="${moon.x}" cy="${moon.y}" r="${moon.r * 2.1}" fill="url(#halo)"/>
<circle cx="${moon.x}" cy="${moon.y}" r="${moon.r}" fill="url(#moon)"/>
<g fill="${p.moon[2][1]}" opacity=".16"><circle cx="604" cy="100" r="17"/><circle cx="668" cy="82" r="10"/><circle cx="586" cy="150" r="9"/><circle cx="628" cy="66" r="6"/></g>
<path d="${RIDGE_FAR}" fill="url(#far)"/><path d="${RIDGE_NEAR}" fill="url(#near)"/>
${clouds(p, [[560, 196, 150, false, mode === 'dark' ? .62 : .85], [706, 98, 118, true, mode === 'dark' ? .5 : .9], [742, 176, 130, false, mode === 'dark' ? .5 : .75], [470, 34, 120, true, mode === 'dark' ? .28 : .85]])}
<rect y="${HORIZON}" width="${W}" height="${H - HORIZON}" fill="url(#water)"/>
<g clip-path="url(#sea)">${glints(p, moon.x, HORIZON + 5, 11, 210, 5)}<g transform="translate(702 304)scale(1 -.42)" opacity=".42">${torii(p, false)}</g></g>
<g transform="translate(702 300)">${torii(p)}</g>
<g transform="translate(676 147.5)scale(.72)">${swordsman(p)}</g>
${petalFall(p, { count: 26, width: W, height: H, seed: 29 })}
<g clip-path="url(#glass)">
<rect x="${PANEL.x}" y="${PANEL.y}" width="${PANEL.w}" height="${PANEL.h}" fill="url(#sky)"/>
<circle cx="${moon.x}" cy="${moon.y}" r="${moon.r * 2.2}" fill="url(#halo)" opacity=".8"/>
<circle cx="${moon.x}" cy="${moon.y}" r="${moon.r * 1.22}" fill="url(#softmoon)"/>
${soft(RIDGE_FAR, p.ridge[0])}${soft(RIDGE_NEAR, p.ridge[1])}
<rect x="${PANEL.x}" y="${PANEL.y}" width="${PANEL.w}" height="${PANEL.h}" fill="${p.panelBase}" opacity="${p.panelBaseOpacity}"/>
<rect x="${PANEL.x}" y="${PANEL.y}" width="${PANEL.w}" height="${PANEL.h}" fill="url(#panel)"/>
<path d="M${PANEL.x} ${PANEL.y}H250L130 ${PANEL.y + PANEL.h}H${PANEL.x}Z" fill="#fff" opacity="${mode === 'dark' ? .035 : .22}"/>
</g>
<rect x="${PANEL.x}" y="${PANEL.y}" width="${PANEL.w}" height="${PANEL.h}" rx="${PANEL.r}" fill="none" stroke="url(#edge)" stroke-width="1.5"/>
${text(profile.handle, { x: PANEL.x + 30, y: 136, size: 47, face: 'display', fill: 'url(#name)' })}
${text(profile.tagline, { x: PANEL.x + 32, y: 172, size: 18.5, fill: t.ink, opacity: .86 })}
${chips}
<g stroke="${p.bark}" fill="none" stroke-linecap="round"><path d="M-6 22C40 26 84 40 128 34 160 30 190 40 218 30" stroke-width="6"/><path d="M58 32C78 54 92 60 116 66M128 34C146 20 160 16 180 14M20 25C34 48 40 60 44 84" stroke-width="3.4"/></g>
${[[4, 30, 1.25, 10, 0], [30, 14, 1.1, 40, 1], [44, 84, 1.05, 20, 0], [36, 58, .85, 70, 2], [66, 38, 1.3, 5, 2], [92, 56, .95, 33, 0], [117, 67, 1.1, 60, 1], [112, 32, 1, 12, 0], [138, 28, 1.2, 50, 2], [160, 16, .8, 25, 0], [182, 13, 1, 8, 1], [186, 36, .95, 44, 0], [219, 29, 1.1, 18, 2]].map(b => blossom(p, ...b)).join('')}
</g>`;
  return svg({ width: W, height: H, title: `${profile.handle}: ${profile.tagline}`, desc: 'A swordsman with a crimson scarf stands on a torii gate in front of a huge moon. Cherry blossom petals drift past a glass panel with the name.', body });
}

export function footerSvg(mode, profile) {
  const t = themes[mode], p = palettes[mode], h = 110;
  const body = `<defs>
<linearGradient id="sky" x2="1" y2=".3"><stop stop-color="${p.sky[1][1]}"/><stop offset=".5" stop-color="${p.sky[2][1]}"/><stop offset="1" stop-color="${p.sky[1][1]}"/></linearGradient>
<linearGradient id="moon" x2=".25" y2="1">${stops(p.moon)}</linearGradient>
<radialGradient id="halo"><stop offset=".3" stop-color="${p.halo}" stop-opacity="${p.haloOpacity}"/><stop offset="1" stop-color="${p.halo}" stop-opacity="0"/></radialGradient>
<linearGradient id="edge" x2="1" y2="1"><stop stop-color="#fff" stop-opacity=".6"/><stop offset=".5" stop-color="#fff" stop-opacity=".1"/><stop offset="1" stop-color="${t.accent}" stop-opacity=".7"/></linearGradient>
<clipPath id="frame"><rect x="1" y="1" width="${W - 2}" height="${h - 2}" rx="26"/></clipPath>
</defs>${motion(h)}
<g clip-path="url(#frame)"><rect width="${W}" height="${h}" fill="url(#sky)"/>
<ellipse cx="420" cy="128" rx="250" ry="120" fill="url(#halo)"/><circle cx="420" cy="140" r="92" fill="url(#moon)" opacity="${mode === 'dark' ? .55 : .4}"/>
<path d="M0 92C80 78 150 96 240 88 330 80 380 98 470 92 560 84 640 98 720 86 770 80 810 86 840 82V110H0Z" fill="${p.ridge[1]}" opacity=".75"/>
${petalFall(p, { count: 12, width: W, height: h, seed: 7 })}</g>
${text(profile.closing, { x: 420, y: 60, size: 22, face: 'display', fill: t.ink, anchor: 'middle' })}
<rect x="1" y="1" width="${W - 2}" height="${h - 2}" rx="26" fill="none" stroke="url(#edge)" stroke-width="1.5"/>`;
  return svg({ width: W, height: h, title: profile.closing, desc: 'Cherry blossom petals drifting over a rising moon.', body });
}
