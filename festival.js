// Sankranti in the village: kites to cut, a muggu in front of the house and a Bhogi fire at night.

// Bhogi to Mukkanuma, in the visitor's own calendar. The dates move by a day between years and countries.
const FIRST_DAY = 13, LAST_DAY = 17;
// A link that ends with this shows the festival on any day.
export const FESTIVAL_HASH = "#sankranti";
export const GREETING = `<span lang="te">సంక్రాంతి శుభాకాంక్షలు!</span> Touch a kite to cut it.`;
const KITE_RETURNS_MS = 5000;
const PHONE_BASE_WIDTH = 540;

// x is a part of the width. A string starts on the ground and ends at the kite.
const DESKTOP = {
  kites: [
    { from: [0.36, 634], to: [0.237, 280], scale: 1, colours: ["#e5383b", "#ffd166"] },
    { from: [0.56, 640], to: [0.612, 468], scale: 0.85, colours: ["#7b2cbf", "#ff9f1c"] },
    { from: [0.86, 580], to: [0.968, 130], scale: 1.05, colours: ["#2a9d5c", "#fff3b0"] },
    { from: [0.02, 590], to: [0.043, 256], scale: 0.8, colours: ["#ff6b9d", "#3a86ff"] },
    { from: [0.42, 606], to: [0.487, 338], scale: 0.7, colours: ["#ff7b00", "#2ec4b6"] },
  ],
  children: [[0.36, 660], [0.56, 666]], muggu: [0.757, 750, 1], fire: [0.6, 742, 1],
};
const PHONE = {
  kites: [
    { from: [0.4, 686], to: [0.6, 500], scale: 1, colours: ["#e5383b", "#ffd166"] },
    { from: [0.62, 650], to: [0.79, 476], scale: 0.85, colours: ["#7b2cbf", "#ff9f1c"] },
    { from: [0.99, 640], to: [0.93, 540], scale: 0.75, colours: ["#2a9d5c", "#fff3b0"] },
    // This one flies from behind the news cloud, so the first screen of a phone has a kite too.
    { from: [0.3, -63], to: [0.095, -211], scale: 0.75, colours: ["#ff6b9d", "#3a86ff"] },
  ],
  children: [[0.4, 712]], muggu: [0.68, 812, 0.95], fire: [0.31, 808, 1],
};
const range = (count) => Array.from({ length: count }, (_, i) => i);

export function isSankranti(now, hash) {
  return hash === FESTIVAL_HASH || (now.getMonth() === 0 && now.getDate() >= FIRST_DAY && now.getDate() <= LAST_DAY);
}

function kite({ from, to, scale, colours: [left, right] }, width, fromDrop, toDrop, index) {
  const x = from[0] * width, y = from[1] + fromDrop;
  const dx = to[0] * width - x, dy = to[1] + toDrop - y;
  const tail = range(3).map((i) => `<path d="M${i % 2 ? 3 : -3} ${40 + 11 * i}l-7-4v8zl7-4v8z" fill="${i % 2 ? left : right}"/>`).join("");
  // The string and the kite swing together around the hand that holds them.
  return `<g transform="translate(${x} ${y})"><g class="kite" role="button" tabindex="0" aria-label="Cut kite ${index + 1}"><g class="swing" style="animation-delay:-${index * 1.9}s">
    <path class="string" d="M0 0Q${dx * 0.75} ${dy * 0.3} ${dx} ${dy}"/>
    <g transform="translate(${dx} ${dy}) scale(${scale})"><circle r="34" fill="transparent"/><g class="kite-body" transform-origin="0 0"><g transform="rotate(${dx < 0 ? -14 : 14})">
    <path d="M0 26q8 14 0 40" fill="none" stroke="${left}" stroke-width="1.5"/>${tail}
    <path d="M0-30L-23 0 0 28z" fill="${left}"/><path d="M0-30L23 0 0 28z" fill="${right}"/><path d="M0 18l-9 13h18z" fill="${left}"/>
    <path d="M0-30V28M-23 0Q0-17 23 0" fill="none" stroke="#12204a" stroke-width="1.3" opacity=".6"/></g></g></g></g></g></g>`;
}

function child([x, y], width, drop) {
  return `<g class="shade rim" transform="translate(${x * width} ${y + drop})"><circle cy="-31" r="6.5"/><path d="M-6-24h11l3 14h-4l1 11h-4l-1-9-2 9h-4l1-11h-3z"/><path d="M3-23l-3-9 3-1 5 11z"/></g>`;
}

/** Eight petals on the ground, so the drawing is flattened. */
function muggu([x, y, scale], width) {
  const petal = "M0-10Q17-30 0-56Q-17-30 0-10z";
  const petals = range(8).map((i) => `<path d="${petal}" transform="rotate(${45 * i})" fill="${i % 2 ? "#ff5d8f" : "#ffd23f"}"/>`).join("");
  const loops = range(8).map((i) => `<path d="M-22-58Q0-88 22-58" transform="rotate(${45 * i + 22.5})" fill="none"/>`).join("");
  const dots = range(8).map((i) => `<circle cy="-84" r="3.5" fill="#fff" stroke="none" transform="rotate(${45 * i})"/>`).join("");
  return `<g class="muggu" transform="translate(${x * width} ${y}) scale(${scale} ${scale * 0.36})" stroke="#fff" stroke-width="4">${loops}${petals}<circle r="11" fill="#3ddc97"/>${dots}</g>`;
}

function bhogiFire([x, y, scale], width) {
  const flames = [["#ff6b1a", 1, 0], ["#ffa62b", 0.7, 0.4], ["#ffe08a", 0.4, 0.8]].map(([colour, size, delay]) =>
    `<g transform="scale(${size})"><path class="flame" style="animation-delay:-${delay}s" fill="${colour}" d="M0 0C-34-2-28-34-12-48C-12-36-6-34-4-40C-6-60 4-74 10-84C10-62 32-44 26-20C24-6 14 0 0 0z"/></g>`).join("");
  const sparks = range(5).map((i) => `<circle class="spark" style="animation-delay:-${i * 0.6}s" cx="${-14 + 7 * i}" cy="-50" r="2" fill="#ffd36b"/>`).join("");
  return `<g transform="translate(${x * width} ${y}) scale(${scale})"><g class="night-only"><circle class="twinkle" cy="-24" r="100" fill="url(#glow)"/>${flames}${sparks}</g>
    <g stroke="#5b3a21" stroke-width="8" stroke-linecap="round"><path d="M-28 2L22-10M28 2L-22-10M-20 4h40"/></g></g>`;
}

function cut(kiteElement) {
  if (kiteElement.classList.contains("cut")) return;
  kiteElement.classList.add("cut");
  setTimeout(() => kiteElement.classList.remove("cut"), KITE_RETURNS_MS);
}

/** Adds the festival to a scene that is already drawn. */
export function addSankranti(svg, { layout, width, height }) {
  const isPhone = layout.baseWidth === PHONE_BASE_WIDTH;
  const festival = isPhone ? PHONE : DESKTOP;
  const drop = height - layout.baseHeight;
  const kiteDrop = isPhone ? drop : drop / 2;
  // Behind the clouds, in front of the hills.
  svg.querySelector(".far-hill").closest("svg > g").insertAdjacentHTML("afterend",
    `<g>${festival.kites.map((item, i) => kite(item, width, drop, kiteDrop, i)).join("")}${festival.children.map((item) => child(item, width, drop)).join("")}</g>`);
  svg.querySelector(".furrows").insertAdjacentHTML("afterend", muggu(festival.muggu, width) + bhogiFire(festival.fire, width));

  svg.addEventListener("click", (event) => {
    const target = event.target.closest(".kite");
    if (target) cut(target);
  });
  svg.addEventListener("keydown", (event) => {
    const target = event.target.closest(".kite");
    if (!target || (event.key !== "Enter" && event.key !== " ")) return;
    event.preventDefault();
    cut(target);
  });
}
