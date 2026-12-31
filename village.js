import { drawScene, measure } from "./scene.js";
import { openTv } from "./tv.js";
import { addSankranti, FESTIVAL_HASH, GREETING, isSankranti } from "./festival.js";

// The daily workflow on the GitHub profile writes these files.
const DATA = "https://raw.githubusercontent.com/dineshkrishna9999/dineshkrishna9999/main/sky";
const PAPER = "https://dineshkrishna9999.github.io/meghasandesam/";
const MESSAGE_TEXT = {
  shipped: "I shipped something",
  fixed: "I fixed a bug",
  learning: "I am learning",
  chai: "Chai break",
  hello: "Hello from afar",
};
// A link that ends with this opens the TV, so people can share the talk itself.
const TV_HASH = "#tv";
const GITHUB_LOGIN = /^[a-z\d](?:[a-z\d-]{0,38})(?:\[bot\])?$/i;

const root = document.documentElement;
const scene = document.getElementById("scene");
const hint = document.querySelector(".hint");
const panel = document.getElementById("panel");
const panelBody = document.getElementById("panel-body");
const articles = [...document.querySelectorAll("#projects ~ .cards article")];
const faces = [
  ...articles.filter((article) => article.dataset.cloud).map((article) => ({
    open: article.id, title: article.dataset.cloud, subtitle: article.querySelector("h3").textContent,
  })),
  { open: "send-a-cloud", title: "Your cloud here", subtitle: "send one", dashed: true },
];

let edition = { headline: "Read today's developer news", date: "New every morning", link: PAPER };
let visitors = [];
let stopPanel = () => {};
let drawnFor = "";

function draw({ force = false } = {}) {
  // A phone hides its address bar on scroll and changes only the height. That must not redraw the scene.
  const size = measure(scene.clientWidth, innerHeight);
  const key = `${Math.round(size.width)} ${scene.clientWidth}`;
  if (!force && key === drawnFor) return;
  drawnFor = key;
  root.style.setProperty("--unit", `${size.unit}px`);
  scene.style.height = `${size.height * size.unit}px`;
  const now = new Date();
  scene.innerHTML = drawScene({ size, faces, edition, visitors, projectCount: articles.length, now });
  if (isSankranti(now, location.hash)) {
    addSankranti(scene.firstElementChild, size);
    hint.innerHTML = GREETING;
  }
}

function showVisitor({ login, text }) {
  const heading = document.createElement("h2");
  heading.textContent = `@${login}`;
  const message = document.createElement("p");
  message.textContent = `"${text}". This cloud lit a lamp in the village.`;
  const links = document.createElement("p");
  links.className = "links";
  const profile = document.createElement("a");
  profile.href = `https://github.com/${encodeURIComponent(login)}`;
  profile.textContent = "See their GitHub";
  const send = document.createElement("button");
  send.type = "button";
  send.dataset.open = "send-a-cloud";
  send.textContent = "Light your own lamp";
  links.append(profile, send);
  panelBody.replaceChildren(heading, message, links);
}

function open(target) {
  const name = target.dataset.open;
  if (name === "sky") {
    root.dataset.sky = root.dataset.sky === "day" ? "night" : "day";
    return;
  }
  stopPanel();
  stopPanel = () => {};
  panel.classList.toggle("wide", name === "tv");
  if (name === "tv") {
    stopPanel = openTv(panelBody);
  } else if (name === "visitor") {
    showVisitor(visitors[Number(target.dataset.visitor)]);
  } else {
    const copy = document.getElementById(name).cloneNode(true);
    copy.removeAttribute("id");
    panelBody.replaceChildren(copy);
  }
  if (!panel.open) panel.showModal();
  panel.scrollTop = 0;
}

document.addEventListener("click", (event) => {
  const target = event.target.closest("[data-open]");
  if (target) open(target);
  else if (event.target === panel) panel.close();
});

scene.addEventListener("keydown", (event) => {
  const target = event.target.closest("g[data-open]");
  if (!target || (event.key !== "Enter" && event.key !== " ")) return;
  event.preventDefault();
  open(target);
});

panel.addEventListener("close", () => {
  stopPanel();
  stopPanel = () => {};
  panelBody.replaceChildren();
  if (location.hash === TV_HASH) history.replaceState(null, "", location.pathname);
});

function openFromLink() {
  if (location.hash === TV_HASH) open(scene.querySelector('[data-open="tv"]'));
}

async function load(file) {
  const response = await fetch(`${DATA}/${file}`);
  if (!response.ok) throw new Error(`${file}: ${response.status}`);
  return response.json();
}

async function loadNews() {
  const news = await load("edition.json");
  if (news.headline && news.link?.startsWith(PAPER)) edition = news;
}

async function loadVisitors() {
  const clouds = await load("clouds.json");
  visitors = clouds
    .filter(({ login, message }) => GITHUB_LOGIN.test(login) && Object.hasOwn(MESSAGE_TEXT, message))
    .map(({ login, message }) => ({ login, text: MESSAGE_TEXT[message] }));
}

draw();
openFromLink();
addEventListener("resize", () => draw());
addEventListener("hashchange", () => {
  if (location.hash === FESTIVAL_HASH) draw({ force: true });
  openFromLink();
});
// The village works without this data, so a failure only leaves out today's headline or the visitors.
Promise.allSettled([loadNews(), loadVisitors()]).then((results) => {
  results.filter((result) => result.status === "rejected").forEach((result) => console.warn(result.reason));
  const focused = document.activeElement?.closest?.("#scene [data-open]")?.dataset.open;
  draw({ force: true });
  if (focused) scene.querySelector(`[data-open="${focused}"]`)?.focus();
});
