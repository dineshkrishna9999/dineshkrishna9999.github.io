// Draws the village as one SVG. The art comes from the sky on the GitHub profile (sky/art.py there).
// Colours are CSS classes, so day and night change without a redraw.

const DESKTOP = {
  baseWidth: 1200, baseHeight: 800, minHeight: 800, maxHeight: 980,
  sun: { x: 0.452, y: 226, scale: 0.72 }, news: { x: 0.737, y: 218 }, cloudScale: 1,
  // Each slot is a part of the width, and a height above the ground.
  slots: [[0.108, 388], [0.36, 388], [0.612, 388], [0.89, 388], [0.234, 478], [0.486, 478], [0.745, 462]],
  farHill: "M0 590Q150 500 330 566T640 556T930 540T1200 572V800H0z",
  nearHill: "M0 660Q110 590 232 598T520 676Q780 640 1200 668V800H0z",
  field: "M0 706Q300 676 620 700T1200 696V800H0z", fieldTop: 694,
  developer: { x: 0.193, y: 600, scale: 1.25 }, house: { x: 0.775, y: 704, scale: 1 },
  palms: [[0.908, 706, 1], [0.953, 714, 0.78], [0.05, 668, 0.8]], maxLamps: 100,
};
const PHONE = {
  baseWidth: 540, baseHeight: 850, minHeight: 1285, maxHeight: 1340,
  sun: { x: 0.86, y: 236, scale: 0.6 }, news: { x: 0.5, y: 372 }, cloudScale: 1.08,
  slots: [[0.245, 172], [0.755, 172], [0.245, 310], [0.755, 310], [0.245, 448], [0.755, 448], [0.245, 586]],
  farHill: "M0 640Q90 590 190 622T400 610T540 626V850H0z",
  nearHill: "M0 700Q50 668 104 672T270 736Q400 720 540 736V850H0z",
  field: "M0 764Q140 744 290 760T540 756V850H0z", fieldTop: 754,
  developer: { x: 0.17, y: 676, scale: 1.1 }, house: { x: 0.704, y: 772, scale: 0.95 },
  palms: [[0.94, 768, 0.85], [0.044, 724, 0.62]], maxLamps: 40,
};
const PHONE_MAX_WIDTH = 700;
const MONSOON_MONTHS = [5, 6, 7, 8];
const LUNAR_MONTH_DAYS = 29.530588853;
const KNOWN_NEW_MOON = Date.UTC(2000, 0, 6, 18, 14);
const DAY_MS = 86_400_000;

const range = (count) => Array.from({ length: count }, (_, i) => i);

export function escapeHtml(text) {
  return String(text).replace(/[&<>"']/g, (char) => `&#${char.charCodeAt(0)};`);
}

/** The sky and the fields stretch to the shape of the screen, so nothing is cropped. */
export function measure(viewWidth, viewHeight) {
  const layout = viewWidth <= PHONE_MAX_WIDTH ? PHONE : DESKTOP;
  const unit = layout === PHONE ? viewWidth / layout.baseWidth : Math.min(viewWidth / layout.baseWidth, viewHeight / layout.baseHeight);
  return { layout, unit, width: viewWidth / unit, height: Math.min(Math.max(viewHeight / unit, layout.minHeight), layout.maxHeight) };
}

function cloudShape([x, y, width, height], puffs, dashed) {
  // Stroked shapes, then the same shapes without a stroke, so only the outer outline stays.
  const shapes = `<rect x="${x}" y="${y}" width="${width}" height="${height}" rx="${height / 2}"/>`
    + puffs.map(([cx, cy, r]) => `<circle cx="${cx}" cy="${cy}" r="${r}"/>`).join("");
  return `<g class="cloud edge"${dashed ? ' stroke-dasharray="7 7"' : ""}>${shapes}</g><g class="cloud">${shapes}</g>`;
}

function fittedSize(text, size, maxWidth) {
  const estimate = size * [...text].reduce((sum, char) => sum + (/[iIjltf.,:;'’|! ]/.test(char) ? 0.31 : /[MW@mw]/.test(char) ? 0.92 : /[A-Z]/.test(char) ? 0.7 : 0.55), 0);
  return Math.min(size, (size * maxWidth) / estimate).toFixed(1);
}

function smallCloud(face, x, y, scale, index) {
  return `<g transform="translate(${x} ${y})"><g class="hit" role="button" tabindex="0" data-open="${face.open}" aria-label="${escapeHtml(`${face.subtitle}: ${face.title}`)}">
    <g class="float" style="animation-delay:-${index * 1.7}s"><g transform="scale(${scale})" text-anchor="middle">
    ${cloudShape([-112, -24, 224, 64], [[-54, -26, 34], [4, -42, 44], [60, -24, 30]], face.dashed)}
    <text class="strong" y="-10" font-size="${fittedSize(face.title, 19, 166)}">${escapeHtml(face.title)}</text>
    <text class="soft" y="14" font-size="16.5">${escapeHtml(face.subtitle)}</text></g></g></g></g>`;
}

function wrap(text, width, maxLines) {
  const lines = [""];
  for (const word of text.split(/\s+/)) {
    if (lines.at(-1) && `${lines.at(-1)} ${word}`.length > width) lines.push("");
    lines[lines.length - 1] = `${lines.at(-1)} ${word}`.trim();
  }
  if (lines.length > maxLines) return [...lines.slice(0, maxLines - 1), `${lines[maxLines - 1]}…`];
  return lines;
}

function newsCloud(edition, x, y) {
  let lines = wrap(edition.headline, 29, 99);
  let size = 27;
  if (lines.length <= 3) {
    // The narrowest wrap with the same number of lines avoids a lonely last word.
    const count = lines.length;
    lines = range(18).map((i) => wrap(edition.headline, 12 + i, 99)).find((option) => option.length === count);
  } else {
    lines = wrap(edition.headline, 36, 3);
    size = 22;
  }
  size = Math.min(...lines.map((line) => fittedSize(line, size, 400)));
  const first = -13 - 15.5 * (lines.length - 1);
  return `<g transform="translate(${x} ${y})"><a class="hit" href="${escapeHtml(edition.link)}" aria-label="${escapeHtml(`Today's paper: ${edition.headline}`)}"><g class="float slow">
    ${cloudShape([-240, -52, 480, 124], [[-150, -48, 66], [-44, -96, 90], [76, -84, 82], [166, -36, 54]])}
    <g text-anchor="middle"><text class="soft telugu" lang="te" y="-108" font-size="26">మేఘసందేశం</text>
    <text class="soft caps" y="-79" font-size="14">FROM MY DAILY PAPER</text>
    ${lines.map((line, i) => `<text class="ink display" y="${first + 31 * i}" font-size="${size}">${escapeHtml(line)}</text>`).join("")}
    <text class="soft" y="48" font-size="15">${escapeHtml(edition.date)}</text></g></g></a></g>`;
}

/** The moon in its real phase. */
function moon(now) {
  const phase = (((now - KNOWN_NEW_MOON) / DAY_MS / LUNAR_MONTH_DAYS) % 1 + 1) % 1;
  const waning = phase > 0.5;
  const growth = waning ? 1 - phase : phase;
  const edge = Math.abs(Math.cos(2 * Math.PI * growth)) * 60;
  return `<circle r="98" fill="#fff3c9" opacity=".08"/><circle r="60" fill="#2a3365" stroke="#8ba3e6" stroke-width="1.5"/>
    <path transform="scale(${waning ? -1 : 1} 1)" d="M0-60A60 60 0 0 1 0 60A${edge.toFixed(1)} 60 0 0 ${growth > 0.25 ? 1 : 0} 0-60z" fill="#fff0c2"/>`;
}

function skyLight(layout, width, now) {
  const rays = range(18).map((i) => `<path d="M0-78v-22" transform="rotate(${i * 20})"/>`).join("");
  return `<g transform="translate(${layout.sun.x * width} ${layout.sun.y}) scale(${layout.sun.scale})"><g class="hit" role="button" tabindex="0" data-open="sky" aria-label="Change between day and night">
    <circle r="100" fill="transparent"/><g class="day-only"><circle r="62" fill="#ffc95c"/><g class="spin" stroke="#f2a93b" stroke-width="4" stroke-linecap="round">${rays}</g></g>
    <g class="night-only">${moon(now)}</g></g></g>`;
}

function stars(width, height) {
  // The R2 sequence spreads points evenly, so no random numbers are needed.
  return `<g class="night-only" fill="#fff">${range(150).map((i) => {
    const x = ((i * 0.7548776662) % 1) * width, y = ((i * 0.569840291) % 1) * (height - 260);
    return `<circle class="twinkle" style="animation-delay:-${i % 7}s" cx="${x.toFixed()}" cy="${y.toFixed()}" r="${(1 + (i % 3) * 0.6).toFixed(1)}"/>`;
  }).join("")}</g>`;
}

function rain(width, height) {
  // The cloud in Meghaduta sets out with the monsoon.
  return `<g class="rain-lines">${range(Math.round(width / 14)).map((i) =>
    `<path class="rain" style="--fall:${height + 260}px;animation-delay:-${((i * 37) % 20) / 10}s" d="M${(i * 211) % (width + 280)} ${-40 - ((i * 71) % 200)}l-7 26"/>`).join("")}</g>`;
}

function palm(x, y, scale) {
  const fronds = [[66, 14], [54, 42], [-66, 14], [-54, 42], [34, -26], [-34, -26]].map(([dx, dy]) =>
    `<path d="M0 0q${dx / 2} ${dy - 26} ${dx} ${dy}q${-dx / 2} ${-12 - dy / 3} ${-dx} ${-dy}z"/>`).join("");
  return `<g class="shade rim" transform="translate(${x} ${y}) scale(${scale})"><path d="M-6 0q10-80-4-158h9q14 78 9 158z"/><g transform="translate(-4 -158)"><g class="sway">${fronds}</g></g></g>`;
}

function laptopPuffs(x, { y, scale }) {
  const puffs = range(3).map((i) => `<g class="rise" style="animation-delay:-${i * 2}s"><circle cx="50" cy="-44" r="9"/><circle cx="61" cy="-48" r="11"/><circle cx="73" cy="-43" r="8"/></g>`).join("");
  return `<g class="cloud thin" transform="translate(${x} ${y}) scale(${scale})">${puffs}</g>`;
}

function developer(x, { y, scale }) {
  return `<g transform="translate(${x} ${y}) scale(${scale})"><g class="hit" role="button" tabindex="0" data-open="about" aria-label="About Dinesh">
    <rect x="-34" y="-78" width="92" height="92" fill="transparent"/><g class="grow"><g class="shade rim">
    <path d="M-15 0q-7-44 15-45q17 2 17 25l17 7-3 7-24-6-1 12z"/><circle cy="-58" r="12"/><path d="M-22 3q2-15 24-13l32 4q9 4 3 10l-54 2z"/></g>
    <path d="M34-8l12-24" stroke="#8fd6ff" stroke-width="4" stroke-linecap="round"/><path class="line" d="M14-7h21" stroke-width="4" stroke-linecap="round"/></g></g></g>`;
}

function house(x, { y, scale }) {
  const tiles = range(11).map((i) => `<path d="M${-106 + 22 * i} 0l${28 - 6 * i} -62"/>`).join("");
  const family = [-56, -4].map((at) => `<g transform="translate(${at} -9)"><circle cy="-19" r="9"/><path d="M-16 0q2-14 16-14t16 14z"/></g>`).join("");
  return `<g transform="translate(${x} ${y}) scale(${scale})"><g class="hit" role="button" tabindex="0" data-open="tv" aria-label="Talk to the TV in Telugu">
    <path class="shade-line" d="M70-150v-54M52-200h36M57-190h26" stroke-width="3"/><rect class="wall" x="-108" y="-94" width="216" height="94"/>
    <path class="roof" d="M-134-92l44-66h180l44 66z"/><g class="tiles" transform="translate(0 -94)">${tiles}</g>
    <rect class="room" x="-92" y="-80" width="124" height="80"/><rect class="screen" x="-78" y="-72" width="96" height="50" rx="3"/><path d="M-37-60l20 11-20 11z" fill="#fff"/>
    <g class="shade">${family}</g><rect class="door" x="54" y="-68" width="36" height="68"/>
    <g transform="translate(-172 -160)"><g class="grow"><path class="cloud outline" d="M56 20l44 40-12-42z"/><rect class="cloud outline" x="-92" y="-25" width="190" height="50" rx="25"/>
    <path class="cloud" d="M58 17l30 7-4-13z"/><text class="ink telugu" lang="te" x="3" y="9" font-size="25" text-anchor="middle">OG మూవీ పెట్టు</text></g></g></g></g>`;
}

const FLOWER = `<g class="day-only"><path d="M0 0v-14" stroke="#3f7a35" stroke-width="2.5"/><circle cy="-18" r="7.5" fill="#f58a1f"/><circle cy="-18" r="7.5" fill="none" stroke="#ffc23d" stroke-width="3" stroke-dasharray="3 2.2"/><circle cy="-18" r="2.6" fill="#b9501a"/></g>`;
const LAMP = `<g class="night-only"><circle class="twinkle" cy="-9" r="21" fill="url(#glow)"/><path d="M0-21q7 8 0 14q-7-6 0-14z" fill="#ffd36b"/><path d="M-11-7h22q-2 9-11 9t-11-9z" fill="#c8693f"/></g>`;

/** Each project has a lamp. Each visitor has a lamp that opens. */
function lamps(layout, width, visitors, projectCount) {
  const top = layout.fieldTop + 34, bottom = layout.baseHeight - 16;
  const lights = [...Array(projectCount).fill(null), ...visitors].slice(0, layout.maxLamps);
  return lights.map((visitor, index) => {
    const i = index + 1;
    const x = 34 + ((0.5 + i * 0.7548776662) % 1) * (width - 68), y = top + ((0.5 + i * 0.569840291) % 1) * (bottom - top);
    return { y, svg: `<g transform="translate(${x.toFixed()} ${y.toFixed()}) scale(${(0.9 + (0.7 * (y - top)) / (bottom - top)).toFixed(2)})">${visitor
      ? `<g class="hit visitor" role="button" tabindex="0" data-open="visitor" data-visitor="${visitors.indexOf(visitor)}" aria-label="${escapeHtml(`Lamp from ${visitor.login}: ${visitor.text}`)}"><circle cy="-10" r="22" fill="transparent"/>${FLOWER}${LAMP}<text class="name" y="-38" text-anchor="middle" font-size="14">@${escapeHtml(visitor.login)}</text></g>`
      : FLOWER + LAMP}</g>` };
  }).sort((a, b) => a.y - b.y).map((light) => light.svg).join("");
}

export function drawScene({ size, faces, edition, visitors, projectCount, now }) {
  const { layout, width, height } = size;
  const drop = height - layout.baseHeight;
  const stretch = width / layout.baseWidth;
  const isPhone = layout === PHONE;
  // On a phone the clouds hang below the news cloud. On a desktop they keep their distance from the hills.
  const cloudTop = isPhone ? layout.news.y : drop / 2;
  const rows = range(16).map((i) => {
    const far = width * (0.15 + (0.7 * i) / 15), near = width * (-0.6 + (2.2 * i) / 15);
    return `<path d="M${near.toFixed()} ${layout.baseHeight}Q${((far * 2 + near) / 3).toFixed()} ${layout.fieldTop + 34} ${far.toFixed()} ${layout.fieldTop + 4}"/>`;
  }).join("");
  const clouds = faces.slice(0, layout.slots.length).map((face, i) =>
    smallCloud(face, layout.slots[i][0] * width, cloudTop + layout.slots[i][1], layout.cloudScale, i)).join("");
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="100%" height="100%" role="group" aria-label="The village">
    <defs><radialGradient id="glow"><stop stop-color="#ffc861" stop-opacity=".75"/><stop offset="1" stop-color="#ffc861" stop-opacity="0"/></radialGradient></defs>
    ${stars(width, height)}${skyLight(layout, width, now)}${MONSOON_MONTHS.includes(now.getMonth()) ? rain(width, height) : ""}
    <g transform="translate(0 ${drop})"><g transform="scale(${stretch} 1)"><path class="far-hill" d="${layout.farHill}"/><path class="near-hill" d="${layout.nearHill}"/></g>
    ${layout.palms.map(([x, y, scale]) => palm(x * width, y, scale)).join("")}
    ${laptopPuffs(layout.developer.x * width, layout.developer)}</g>
    ${newsCloud(edition, layout.news.x * width, layout.news.y)}${clouds}
    <g transform="translate(0 ${drop})">${developer(layout.developer.x * width, layout.developer)}${house(layout.house.x * width, layout.house)}
    <path class="field" transform="scale(${stretch} 1)" d="${layout.field}"/><g class="furrows">${rows}</g>${lamps(layout, width, visitors, projectCount)}</g></svg>`;
}
