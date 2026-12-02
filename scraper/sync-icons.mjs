import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const ICONS_DIR = path.join(ROOT, 'assets', 'icons');
const SPRITE_PATH = path.join(ROOT, 'assets', 'icons-sprite.svg');
const ICONS_JS_PATH = path.join(ROOT, 'js', 'icons.js');

const ICON_NAMES = [
  'megaphone', 'globe', 'cpu', 'film-strip', 'code', 'chart-bar',
  'briefcase', 'globe-hemisphere-west', 'magnifying-glass',
  'facebook-logo', 'instagram-logo', 'linkedin-logo', 'buildings',
  'storefront', 'file-text', 'map-pin', 'clock', 'graduation-cap',
  'seal-check', 'lightning', 'star', 'check-circle', 'bookmark-simple',
  'sliders-horizontal', 'clipboard-text', 'arrows-clockwise',
  'paper-plane-tilt', 'envelope-simple', 'arrow-square-out', 'copy',
  'x', 'funnel', 'cube', 'calendar-blank', 'plus', 'arrow-right',
  'check', 'sparkle', 'caret-down'
];

await fs.mkdir(ICONS_DIR, { recursive: true });

for (const name of ICON_NAMES) {
  const target = path.join(ICONS_DIR, `${name}.svg`);
  try {
    const st = await fs.stat(target);
    if (st.size > 100) continue;
  } catch {
    // needs download
  }

  const url = `https://raw.githubusercontent.com/phosphor-icons/core/main/assets/duotone/${name}-duotone.svg`;
  const res = await fetch(url, { signal: AbortSignal.timeout(15000) });
  if (!res.ok) throw new Error(`Failed ${name}: HTTP ${res.status}`);
  const svg = await res.text();
  await fs.writeFile(target, svg, 'utf8');
  console.log(`  + ${name}.svg`);
}

let symbols = '';
const iconMap = {};
for (const name of ICON_NAMES) {
  const raw = await fs.readFile(path.join(ICONS_DIR, `${name}.svg`), 'utf8');
  const inner = raw
    .replace(/^[\s\S]*?<svg[^>]*>/i, '')
    .replace(/<\/svg>\s*$/i, '')
    .trim();
  symbols += `  <symbol id="ph-${name}" viewBox="0 0 256 256" fill="currentColor">${inner}</symbol>\n`;
  iconMap[name] = inner;
}

const sprite = `<svg xmlns="http://www.w3.org/2000/svg" style="display:none">\n${symbols}</svg>\n`;
await fs.writeFile(SPRITE_PATH, sprite, 'utf8');

const iconsJs = `/**
 * Door Waar — Icônes vectorielles officielles Phosphor Duotone
 * Généré automatiquement depuis les fichiers officiels assets/icons/*.svg.
 * Rendu SVG inline pour une compatibilité 100% fiable avec innerHTML sur tous les navigateurs.
 */

const ICON_PATHS = ${JSON.stringify(iconMap, null, 2)};

export function iconSvg(name, className = 'icon', size = 20) {
  const safeName = String(name || 'briefcase').replace(/[^a-z0-9-]/gi, '');
  const inner = ICON_PATHS[safeName] || ICON_PATHS.briefcase || '';
  return \`<svg class="\${className}" width="\${size}" height="\${size}" viewBox="0 0 256 256" fill="currentColor" aria-hidden="true" focusable="false">\${inner}</svg>\`;
}
`;
await fs.writeFile(ICONS_JS_PATH, iconsJs, 'utf8');
console.log(`SUCCESS: ${ICON_NAMES.length} official Phosphor Duotone SVGs + icons-sprite.svg + js/icons.js ready!`);
