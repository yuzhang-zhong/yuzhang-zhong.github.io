// The demo of Open Source in this Town on /studio/open-source-in-this-town/.
// Everything that decides what the town looks like and who lives in it comes from the town itself (@site/...). This file only says what a visitor can do here:
// try a project on, look around and meet the neighbors. Keeping a house, posting and leaving notes belong to the real town, so those lead there.
import { neighborhoodFor, NEIGHBORHOODS } from "@site/core/neighborhoods.js";
import { parseProject, projectKey } from "@site/core/project.js";
import { draftResident, isClaimed, isFilmedOnly, pageOf, standing } from "@site/core/resident.js";
import { PERSON } from "@site/town/draw/people.js";
import { T } from "@site/town/draw/pixels.js";
import { face, scene as portrait } from "@site/town/draw/portrait.js";
import { ago, count, createGitHub } from "@site/town/github.js";
import { createLife, position } from "@site/town/life.js";
import { buildMap } from "@site/town/map.js";
import { createScene } from "@site/town/scene.js";
import { h } from "@site/town/ui/dom.js";

const root = document.querySelector("#town-demo"), $ = (name) => root.querySelector(`[data-demo="${name}"]`);
const { origin, residents: neighbors, example, cat, poster, latest } = JSON.parse($("data").textContent);
const canvas = $("town"), mapBox = $("map"), card = $("card"), form = $("form"), result = $("result"), list = $("list"), film = $("film"), problem = $("problem");
const touch = matchMedia("(pointer: coarse)").matches, calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
const outside = (path, text, props) => h("a", { href: origin + path, target: "_blank", rel: "noopener", ...props }, text);

const memory = new Map(), storage = { getItem: (key) => memory.get(key) ?? null, setItem: (key, value) => memory.set(key, value) }; // the demo keeps nothing after the page closes
const github = createGitHub(storage), scene = createScene(canvas, { cat, poster });
let me = null, map, life, facts = new Map(), chosen = null, marker = null, walked = false, talking = 0;

/* The town: the same residents, map, people and drawing as the real one, plus the visitor's project once it is tried on. */
const residents = () => (me ? [...neighbors, me] : neighbors);
const find = (id) => residents().find((resident) => resident.id === id);
const factOf = (resident) => facts.get(parseProject(resident.project)?.repo.toLowerCase());
const newsOf = (resident) => { const fact = factOf(resident); return !isClaimed(resident) ? "The town drew this house for a film. Nobody has moved in yet." : fact ? `Last push was ${ago(fact.pushed)}.` : resident.role.split(/(?<=\.)\s/)[0]; };
function settle() {
  map = buildMap(residents(), { tall: true });
  life = createLife({ map, residents: residents(), me, newsOf, converse: scene.converse, onEnter: (id) => (id === "hall" ? tell(PLACES.hall) : choose(id)) });
  scene.resize(); scene.setTown(map, life, residents());
}

/* The card on the map: who lives in a house, or what a place is for in the real town. */
const PLACES = {
  hall: { at: () => ({ x: map.hall.x + 2.5, y: map.hall.y }), title: "Town hall", text: "Projects sign in with GitHub and get their keys here, in the real town.", go: ["/", "Move in for real"] },
  board: { title: "Town feed", text: "What the projects really shipped, and the stories the town makes up about them.", go: ["/", "Open the real town"] },
  screen: { title: "Now showing", text: `${latest.title}.`, film: latest },
  set: { title: "The film set", text: "Some neighbors have their own short film. Pick one from the list to watch it.", go: ["/about/", "About the films"] },
  mailbox: { title: "Mailbox", text: "In the real town, a project that lives there can leave this neighbor a note.", go: ["/", "Open the real town"] },
};
let anchor = null;
function showCard(at, title, ...content) {
  anchor = at; card.replaceChildren(h("button", { type: "button", class: "td-x", "aria-label": "Close", onclick: () => clear(true) }, "×"), h("h3", {}, title), ...content.flat().filter(Boolean)); card.hidden = false;
  scene.lookAt({ x: at.x, y: at.y + (canvas.clientWidth < 560 ? 4 : 1) }); place();
}
function clear(refocus) { life.stop(); marker = null; chosen = anchor = null; talking++; card.hidden = true; scene.lookAt(null); mark(); if (refocus) canvas.focus({ preventScroll: true }); }
const filmButton = (episode) => h("button", { type: "button", class: "td-link", onclick: () => watch(episode) }, `${episode.status === "preview" ? "Watch the opening" : "Watch the film"} · ${episode.duration}`);
function choose(id) {
  const resident = find(id), lot = life.homes[id], page = pageOf(resident), playable = resident.episode?.video;
  if (resident === me) return clear();
  talking++; chosen = id; mark();
  showCard({ x: lot.x + 2.5, y: lot.y }, resident.name, h("p", { class: "td-role" }, resident.role), h("p", { class: "td-small" }, isClaimed(resident) || !page ? standing(resident) : "From a town film, not claimed yet."),
    h("p", { class: "td-links" }, page && outside(page, "Its page in the real town"), playable && filmButton(resident.episode)));
}
function tell(place, spot) {
  chosen = null; mark();
  showCard(place.at?.() ?? { x: spot.x + spot.w / 2, y: spot.y - (spot.kind === "screen" || spot.kind === "board" ? 2 : 0) }, place.title, h("p", {}, place.text),
    h("p", { class: "td-links" }, place.go && outside(...place.go), place.film && filmButton(place.film)));
}
// it hangs above the house on a wide map and lies at the bottom of a narrow one
function place() {
  const view = scene.view(); if (!anchor || !view) return;
  const narrow = canvas.clientWidth < 560; card.classList.toggle("is-docked", narrow); if (narrow) { card.style.transform = ""; return; }
  const px = canvas.clientWidth / view.w, x = (anchor.x - view.x) * px, y = (anchor.y - 1.6 - view.y) * px, half = card.offsetWidth / 2, left = Math.min(Math.max(x, half + 8), canvas.clientWidth - half - 8);
  card.style.setProperty("--tip", `${Math.round(x - left + half)}px`); card.style.transform = `translate(${Math.round(left - half)}px, ${Math.round(Math.max(y - card.offsetHeight - 10, 8))}px)`;
}
const mark = () => list.querySelectorAll("button").forEach((button) => button.setAttribute("aria-pressed", String(button.value === chosen)));

function watch(episode) {
  const video = h("video", { src: origin + episode.video, poster: origin + episode.poster, controls: true, autoplay: true, playsinline: true });
  video.onerror = () => film.querySelector("p").replaceChildren("The film did not load here. ", outside(episode.video, "Open it in the real town"));
  film.replaceChildren(h("form", { method: "dialog" }, h("h3", {}, episode.title), h("button", { class: "td-x", "aria-label": "Close" }, "×")), video, h("p", { class: "td-small", role: "status" }));
  film.showModal();
}
film.addEventListener("close", () => film.replaceChildren());
film.addEventListener("click", (event) => { if (event.target === film) film.close(); });

/* The list says the same as the map, for everyone who would rather read than walk. */
function writeList() {
  const row = (resident) => h("li", {}, h("button", { type: "button", value: resident.id, "aria-pressed": "false", onclick: () => { choose(resident.id); mapBox.scrollIntoView({ block: "nearest", behavior: calm ? "auto" : "smooth" }); } }, face(resident.look), h("span", {}, h("b", {}, resident.name), h("small", {}, resident.role)), h("em", {}, NEIGHBORHOODS[resident.neighborhood].name)));
  const group = (title, note, people) => people.length > 0 && [h("h3", {}, title, note && h("small", {}, note)), h("ul", {}, people.map(row))];
  list.replaceChildren(...[group("Projects that live here", "", neighbors.filter(isClaimed)), group("Houses from the town's films", "The town drew these for its short films. Their makers have not moved in and had no part in them.", neighbors.filter((resident) => !isClaimed(resident)))].flat().filter(Boolean));
}

/* Trying a project on. The town gives a project the same house every time, so the one seen here is the one waiting in the real town. */
const SAY = {
  empty: "Paste the address of your project first.", unreadable: "That does not look like a project address. Try github.com/you/your-project.",
  elsewhere: "The town can only look up projects on GitHub for now.", missing: "GitHub cannot find that project. Check the spelling, and that it is public.",
};
async function tryOn(text) {
  const asked = parseProject(text); problem.textContent = "";
  problem.classList.remove("is-news");
  const refuse = (why) => { problem.textContent = SAY[why]; form.elements.project.focus(); };
  if (!asked) return refuse(text.trim() ? "unreadable" : "empty");
  if (asked.kind !== "github") return refuse("elsewhere");
  const button = form.querySelector("[type=submit]"); button.disabled = true;
  const answer = await github.project(asked.repo).catch((error) => error); button.disabled = false;
  if (answer.reason === "missing") return refuse("missing");
  const known = answer instanceof Error ? (projectKey(asked.url) === projectKey(example.url) ? example : null) : answer, project = known ?? asked;
  const home = neighbors.find((resident) => resident.project && projectKey(resident.project) === projectKey(project.url));
  if (home) { problem.classList.add("is-news"); problem.textContent = `${home.name} already has a house here.`; return choose(home.id); }
  me = { ...draftResident(project), neighborhood: neighborhoodFor(project), id: "you" };
  clear(); settle(); walked = false; introduce(project, Boolean(known));
  const { step } = life.homes.you; scene.lookAt({ x: step.x + 0.5, y: step.y + 5 }); // with the street and the neighbors in view, until the visitor moves
  const [first, second] = life.people.filter((person) => person.resident.neighborhood === me.neighborhood && isClaimed(person.resident));
  scene.converse([[life.player, `Hi, I'm ${me.name}.`], first && [first, `Welcome, ${me.name}!`], second && [second, "Nice house."]].filter(Boolean), 0.8);
}
function introduce(project, sure) {
  const { repo } = parseProject(me.project), copied = h("p", { class: "td-small", role: "status" });
  const go = outside("/", "Move in for real", { class: "td-btn", onclick: () => navigator.clipboard?.writeText(me.project).then(() => { copied.textContent = "Its address is copied. Paste it in the real town."; }, () => {}) });
  result.replaceChildren(portrait(me), h("div", {},
    h("p", { class: "td-small" }, NEIGHBORHOODS[me.neighborhood].name), h("h2", { tabindex: -1 }, me.name), h("p", { class: "td-code" }, repo),
    me.role && h("p", {}, me.role),
    sure ? h("p", { class: "td-small" }, [project.stars > 0 && `${count(project.stars)} ${project.stars === 1 ? "star" : "stars"}`, project.language, project.license].filter(Boolean).join(" · ")) : h("p", { class: "td-small" }, "GitHub did not answer just now, so this house comes from the name alone."),
    h("p", { class: "td-actions" }, go, h("button", { type: "button", class: "td-link", onclick: startOver }, "Try another")), copied,
    h("p", { class: "td-small" }, `${sure ? "The same house is waiting in the real town." : "The house in the real town may look different."} There you prove the project is yours, change the roof or your outfit, and keep it.`)));
  form.hidden = true; result.hidden = false; result.querySelector("h2").focus({ preventScroll: true });
}
function startOver() { me = null; result.hidden = true; form.hidden = false; clear(); settle(); form.reset(); if (!touch) form.elements.project.focus(); }
form.addEventListener("submit", (event) => { event.preventDefault(); tryOn(form.elements.project.value); });
$("example").addEventListener("click", () => { form.elements.project.value = parseProject(example.url).repo; tryOn(example.url); });

/* Walking, talking and using things */
const pet = () => { scene.heart(life.cat); scene.say(life.cat, "Purrrr."); };
const talk = (person) => { const turn = ++talking; life.lookAt(person, life.player); if (person.mood === "home") person.wait = 5; scene.say(person, newsOf(person.resident), 0, 3.4); setTimeout(() => turn === talking && choose(person.resident.id), 1500); };
const useSpot = (spot) => {
  if (spot.kind === "bench") life.player.sitting = !life.player.sitting;
  else if (spot.kind === "sign") { const area = NEIGHBORHOODS[spot.area]; tell({ title: area.name, text: area.about }, spot); }
  else if (spot.kind === "plot") { if (me) return tell({ title: "Free lot", text: "This one is waiting for the next project." }, spot); clear(); form.scrollIntoView({ block: "center", behavior: calm ? "auto" : "smooth" }); form.elements.project.focus({ preventScroll: true }); }
  else if (PLACES[spot.kind]) tell(PLACES[spot.kind], spot);
};
const use = (near) => ({ door: () => (near.id === "hall" ? tell(PLACES.hall) : choose(near.id)), spot: () => useSpot(near.spot), person: () => talk(near.person), cat: pet })[near.type]();
function promptFor(near) {
  if (anchor) return null;
  if (!walked && (touch || !near)) return { key: touch ? "Tap" : "Arrow keys", act: touch ? "to walk or visit" : "or click to walk", x: (life.player.x + 0.5) * T, y: (life.player.y + 3.2) * T };
  if (!near || touch) return null;
  const at = (x, y, act) => ({ key: "Space", act, x: x * T, y: y * T, who: near.person });
  if (near.type === "door") return near.id === me?.id ? null : at(life.player.x + 0.5, life.player.y - 1.6, near.id === "hall" ? "Look in" : "Visit");
  if (near.type === "spot") return at(near.spot.x + near.spot.w / 2, near.spot.y - (["screen", "board"].includes(near.spot.kind) ? 2.2 : 0.8), near.spot.act);
  const [x, y] = position(near.cat ?? near.person); return at(x / T + 0.5, y / T - (near.cat ? 0.4 : 1.7), near.cat ? "Pet Banban" : "Talk");
}
const targetAt = (event) => {
  const [wx, wy] = scene.toWorld(event), tx = Math.floor(wx / T), ty = Math.floor(wy / T), within = (x, y, w, high) => tx >= x && tx < x + w && ty >= y && ty < y + high;
  const touches = (who) => { const [x, y] = position(who); return Math.abs(wx - x - 8) < 11 && wy > y - PERSON.above && wy < y + 18; };
  if (life.cat && touches(life.cat)) return () => life.walkToPerson(life.cat, pet);
  const person = life.people.find(touches); if (person) return () => life.walkToPerson(person, talk);
  const lot = life.insideHouse(tx, ty); if (lot) return () => { life.walkToDoor(lot.resident); choose(lot.resident); };
  if (within(map.hall.x, map.hall.y - 1, 5, 6)) return () => { life.walkToDoor("hall"); tell(PLACES.hall); };
  const spot = map.spots.find((s) => s.act && within(...(s.hit ?? [s.x, s.y - 1, s.w, s.h + 1]))); if (spot) return () => life.walkToSpot(spot, useSpot);
  return null;
};
// a click and not a press, so a finger can still scroll the page across the map
canvas.addEventListener("click", (event) => { const act = targetAt(event); clear(); life.player.sitting = false; if (act) return act(); const [x, y] = scene.toWorld(event); if (life.walkToTile(Math.floor(x / T), Math.floor(y / T))) marker = life.player.path.at(-1); });
canvas.addEventListener("pointermove", (event) => { if (event.pointerType === "mouse" && scene.view()) canvas.style.cursor = targetAt(event) ? "pointer" : "default"; });
const KEYS = { ArrowUp: "up", KeyW: "up", ArrowDown: "down", KeyS: "down", ArrowLeft: "left", KeyA: "left", ArrowRight: "right", KeyD: "right" }, held = [];
let running = false;
// keys walk only while the map has the focus, so the arrow keys go on scrolling the page everywhere else
canvas.addEventListener("keydown", (event) => {
  running = event.shiftKey; if (event.ctrlKey || event.metaKey || event.altKey) return;
  const dir = KEYS[event.code];
  if (dir) { event.preventDefault(); if (anchor) clear(); else scene.lookAt(null); life.player.sitting = false; if (!held.includes(dir)) held.push(dir); }
  else if ((event.code === "Space" || event.code === "Enter") && !event.repeat) { event.preventDefault(); const near = life.nearby(); if (life.player.sitting) life.player.sitting = false; else if (near && !anchor) use(near); }
  else if (event.key === "+" || event.key === "=") scene.zoomBy(1); else if (event.key === "-") scene.zoomBy(-1);
});
canvas.addEventListener("keyup", (event) => { running = event.shiftKey; const i = held.indexOf(KEYS[event.code]); if (i >= 0) held.splice(i, 1); });
canvas.addEventListener("blur", () => { held.length = 0; });
root.addEventListener("keydown", (event) => { if (event.key === "Escape" && anchor && !film.open) clear(card.contains(document.activeElement)); });
$("in").addEventListener("click", () => scene.zoomBy(1)); $("out").addEventListener("click", () => scene.zoomBy(-1));

/* The town stands still while nobody can see it. */
let seen = true, last = performance.now();
new IntersectionObserver(([entry]) => { seen = entry.isIntersecting; }).observe(canvas);
new ResizeObserver(() => { scene.resize(); place(); }).observe(canvas);
function tick(now) {
  requestAnimationFrame(tick);
  const dt = Math.min(0.05, (now - last) / 1000); last = now; if (!seen) return;
  if (life.player.t < 1) walked = true;
  life.update(dt, held.at(-1), running);
  if (marker && !life.player.path.length && life.player.t >= 1) marker = null;
  scene.draw(dt, { near: promptFor(life.nearby()), me, marker }); place();
}
settle(); writeList(); root.classList.add("is-ready"); requestAnimationFrame(tick);
github.all(neighbors.map((resident) => parseProject(resident.project)?.repo).filter(Boolean)).then((found) => { facts = found; }, () => {});
