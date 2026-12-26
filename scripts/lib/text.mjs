import { readFileSync } from 'node:fs';
import { num, xml } from './theme.mjs';

const read = name => JSON.parse(readFileSync(new URL('../data/' + name, import.meta.url), 'utf8'));
const fonts = read('glyphs.json');
const icons = read('icons.json');

const supported = (value, font) => [...value].every(char => font.glyphs[char]);

export function measure(value, size, face = 'body') {
  const font = fonts[face];
  let width = 0, previous = '';
  for (const char of String(value)) {
    width += (font.glyphs[char]?.[0] ?? 1000) + (font.kern[previous + char] ?? 0);
    previous = char;
  }
  return width * size / 1000;
}

// Text is drawn as outlines: SVGs shown through <img> cannot load web fonts,
// and outlines keep the layout identical on every device.
export function text(value, { x, y, size, face = 'body', fill, anchor = 'start', opacity }) {
  value = String(value);
  const font = fonts[face];
  const extra = opacity === undefined ? '' : ` opacity="${opacity}"`;
  if (!supported(value, font)) {
    return `<text x="${num(x)}" y="${num(y)}" fill="${fill}" font-size="${size}" font-weight="${face === 'body' ? 500 : 700}" text-anchor="${anchor}" font-family="system-ui, -apple-system, Segoe UI, sans-serif"${extra}>${xml(value)}</text>`;
  }
  const start = x - measure(value, size, face) * ({ start: 0, middle: .5, end: 1 }[anchor]);
  let pen = 0, previous = '', d = '';
  for (const char of value) {
    pen += font.kern[previous + char] ?? 0;
    const [advance, outline] = font.glyphs[char];
    if (outline) d += `M${pen} 0${outline}`;
    pen += advance;
    previous = char;
  }
  return `<path fill="${fill}"${extra} transform="translate(${num(start)} ${num(y)})scale(${num(size / 10) / 100})" d="${d}"/>`;
}

export function wrap(value, { size, width, face = 'body', lines = 3 }) {
  const result = [];
  let line = '';
  for (const word of String(value).split(/\s+/).filter(Boolean)) {
    const next = line ? line + ' ' + word : word;
    if (line && measure(next, size, face) > width) { result.push(line); line = word; }
    else line = next;
  }
  if (line) result.push(line);
  const clip = row => {
    while (row && measure(row + '…', size, face) > width) row = row.slice(0, -1);
    return row.replace(/[\s,.;:]+$/, '') + '…';
  };
  const kept = result.slice(0, lines).map(row => measure(row, size, face) > width ? clip(row) : row);
  if (result.length > lines) kept[lines - 1] = clip(kept[lines - 1].replace(/…$/, ''));
  return kept;
}

export function icon(name, { x, y, size, color }) {
  const place = `transform="translate(${num(x)} ${num(y)})scale(${num(size / 24 * 100) / 100})"`;
  if (icons.brand[name]) return `<path ${place} fill="${color}" d="${icons.brand[name]}"/>`;
  if (icons.line[name]) return `<g ${place} fill="none" stroke="${color}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${icons.line[name]}</g>`;
  throw new Error('Unknown icon: ' + name);
}
