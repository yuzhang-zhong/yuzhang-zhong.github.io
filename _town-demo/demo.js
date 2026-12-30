// The demo of Open Source in this Town on /studio/open-source-in-this-town/.
// What the town looks like, who lives in it and how people move comes from the town itself (@site/...). This file only says what a visitor can do here:
// see the house of a project, look around, meet the neighbors and play a little. Keeping a house, writing and signing in belong to the real town, so those lead there.
import { pageOf as placeOf } from "@site/core/buildings.js";
import { neighborhoodFor } from "@site/core/neighborhoods.js";
import { factsFrom, parseOwner, parseProject, projectKey, whose } from "@site/core/project.js";
import { draftResident, isClaimed, pageOf, rank, standing } from "@site/core/resident.js";
import { skyAt, skyNow } from "@site/core/sky.js";
import { onTheSquare } from "@site/town/arrival.js";
import { createCritters } from "@site/town/critters.js";
import { PERSON } from "@site/town/draw/people.js";
import { T } from "@site/town/draw/pixels.js";
import { face, scene as portrait, VIEWS } from "@site/town/draw/portrait.js";
import { createLife, pass, position } from "@site/town/life.js";
import { buildMap, HOUSE_H, HOUSE_W } from "@site/town/map.js";
import { moveAround } from "@site/town/move-around.js";
import { createBall } from "@site/town/play/ball.js";
import { createDucks } from "@site/town/play/ducks.js";
import { createFireworks } from "@site/town/play/fireworks.js";
import { createFountain } from "@site/town/play/fountain.js";
import { createMoves, JOY } from "@site/town/play/moves.js";
import { createScene } from "@site/town/scene.js";
import { h, shut } from "@site/ui/dom.js";
import { askGitHub } from "@site/ui/github.js";

const root = document.querySelector("#town-demo"), $ = (name) => root.querySelector(`[data-demo="${name}"]`);
const { origin, residents: neighbors, example, poster, latest } = JSON.parse($("data").textContent);
const canvas = $("town"), card = $("card"), form = $("form"), field = form.elements.project, problem = $("problem"), list = $("list"), film = $("film");
const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches, narrow = () => canvas.clientWidth < 700; // the same question as in demo.css: there the card lies along the lower edge
const outside = (path, text, props) => h("a", { href: origin + path, target: "_blank", rel: "noopener", ...props }, text);
const button = (text, onclick) => h("button", { type: "button", class: "td-link", onclick }, text);

/* The town, drawn like the real one, by the clock of whoever looks. ?hour=12 shows it at that hour. */
const hour = Number.parseFloat(new URLSearchParams(location.search).get("hour")), critters = createCritters();
const scene = createScene(canvas, { poster, critters, sky: hour >= 0 && hour < 24 ? () => skyAt("", hour, [0.25, 0]) : skyNow });
const feel = (name, x, y) => { scene.burst(name, x, y); if (name === "splash") scene.jolt(); }, near = (w) => Math.hypot(w.x - life.player.x, w.y - life.player.y);
const cheer = (reach) => { scene.jolt(); for (const w of life.people) if (near(w) < reach) { w.waving = 1.4; moves.play(w, 1, JOY); } };
const moves = createMoves({ calm }), play = moves.play, ducks = createDucks({ feel, calm }), fountain = createFountain({ feel, play, calm });
const ball = createBall({ play, feel, shake: (x, y) => scene.shake(x, y), onGoal: () => cheer(24) });
const fireworks = createFireworks({ feel, calm, top: () => scene.view().y * T, burst: () => cheer(24) });
const games = [moves, ball, fireworks, fountain, ducks];

const chance = Math.random(); // where on the square somebody arrives
const WORKS = new Set(["fountain", "fire", "screen", "board", "seat", "lamp", "mailbox", "plot"]); // what can be used here. The rest of the things only stand there
let me = null, map, life, chosen = null, marker = null, walked = false, talking = 0;
const residents = () => (me ? [...neighbors, me] : neighbors), find = (id) => residents().find((resident) => resident.id === id);

function settle() {
  map = buildMap(residents()); for (const spot of map.spots) if (!WORKS.has(spot.kind)) spot.act = null;
  const now = { map, residents: residents(), me, start: onTheSquare(map, chance), calm: calm() };
  if (life) life.settle({ ...now, arrives: Boolean(me) }); else life = createLife({ ...now, onEnter: enter, kept: (person) => fireworks.guest() === person });
  for (const game of [ball, fountain]) game.settle(map, life); fireworks.settle(life);
  scene.setTown(map, life, residents(), undefined, { keep: true, land: Boolean(me) }); scene.resize();
  scene.put(map.spots.filter(({ kind }) => kind === "patch").flatMap(({ resident, x, y }) => (find(resident).plants ?? []).map((v, i) => ({ key: `${resident} ${i}`, kind: "crop", v, tx: x + i, ty: y, oy: 1, lies: false }))));
}

/* The card: beside the map's right edge where there is room, along its lower edge where there is none. The view of the town makes way for it. */
function show(id, look, ...content) {
  talking++; life.stop(); marker = null; chosen = id; mark();
  card.replaceChildren(shut(() => { close(); canvas.focus({ preventScroll: true }); }), ...content.flat().filter(Boolean)); card.hidden = false; card.scrollTop = 0; makeRoom();
  scene.mark({ picked: id }); scene.aim({ focus: look });
}
function close() { talking++; if (card.hidden) return; card.hidden = true; chosen = null; mark(); makeRoom(); scene.mark({ picked: null }); scene.aim(); }
const makeRoom = () => { const [w, h] = card.hidden ? [0, 0] : [card.offsetWidth + 12, card.offsetHeight + 12]; if (narrow()) scene.setRoom(0, h); else scene.setRoom(w, 0); };
const mark = () => { for (const one of list.querySelectorAll("button")) one.setAttribute("aria-pressed", String(one.value === chosen)); };
const middleOf = ({ x, y, w = HOUSE_W }) => ({ x: x + w / 2, y: y + HOUSE_H / 2 });
const about = (resident) => [h("div", { class: "td-cover" }, portrait(resident, null, VIEWS.house)), h("h2", { tabindex: -1 }, resident.name), whose(resident) && h("p", { class: "td-repo" }, whose(resident))];

function choose(id) {
  const resident = find(id); if (resident === me) return introduce();
  const { episode } = resident;
  show(id, middleOf(life.homes[id]), about(resident), rank(resident) && h("p", { class: "td-rank" }, rank(resident)), h("p", {}, resident.role), !isClaimed(resident) && h("p", { class: "td-small" }, standing(resident)),
    h("p", { class: "td-actions" }, outside(pageOf(resident), "Visit in the real town", { class: "td-btn" }), episode && button(episode.status === "preview" ? "Watch the opening" : "Watch its film", () => watch(episode))));
}
const PLACES = {
  hall: { title: "Town hall", text: "Sign in with GitHub and your project moves in.", go: ["/move-in/", "Move in for real"] },
  court: { title: "Court", text: "Can't decide? Ask here, and people take sides.", go: [placeOf("court"), "Open the court"] },
  clinic: { title: "Clinic", text: "Every README in town gets a check-up once a week.", go: [placeOf("clinic"), "Open the clinic"] },
  board: { title: "Town feed", text: "What the projects have been up to.", go: ["/updates/", "Read the updates"] },
};
const tell = (id, look) => { const { title, text, go } = PLACES[id]; show(id, look, h("h2", {}, title), h("p", {}, text), h("p", { class: "td-actions" }, outside(...go, { class: "td-btn" }))); };
// through a door, or by a press on the house
function enter(id) { if (id === "hall") return tell(id, middleOf(map.hall)); const place = map.publics.find((one) => one.id === id); return place ? tell(id, middleOf(place)) : choose(id); }

function watch(episode) {
  const video = h("video", { src: origin + episode.video, poster: origin + episode.poster, controls: true, autoplay: true, playsinline: true }), note = h("p", { class: "td-small", role: "status" });
  video.onerror = () => note.replaceChildren("The film did not load. ", outside(episode.video, "Open it in the real town"));
  film.replaceChildren(h("form", { method: "dialog" }, h("h2", {}, episode.title), shut(() => film.close())), video, note); film.showModal();
}
film.addEventListener("close", () => film.replaceChildren());
film.addEventListener("click", (event) => { if (event.target === film) film.close(); });

/* The list under the map says the same, for everyone who would rather read than walk. */
function writeList() {
  const bring = (id) => { choose(id); const { top, bottom } = canvas.getBoundingClientRect(); if (top < 70 || bottom > innerHeight) $("map").scrollIntoView({ block: "start", behavior: calm() ? "auto" : "smooth" }); };
  const row = (one) => h("li", {}, h("button", { type: "button", value: one.id, "aria-pressed": "false", onclick: () => bring(one.id) }, face(one.look), h("span", {}, h("b", {}, one.name), h("small", {}, one.role))));
  const group = (title, people) => people.length > 0 && [h("h2", {}, title), h("ul", {}, people.map(row))];
  list.replaceChildren(...[group("Who lives here", neighbors.filter(isClaimed)), group("Waiting for their makers", neighbors.filter((one) => !isClaimed(one)))].flat().filter(Boolean));
}

/* The house of a project. The town draws the same one for a project every time, so the one seen here is the one waiting in the real town. */
let known = null, turn = 0; // known: what GitHub said about the project, null when it said nothing
const MANY = 12; // projects to choose from under one name
async function look(text) {
  const mine = ++turn, project = parseProject(text), owner = project ? null : parseOwner(text); problem.textContent = "";
  const refuse = (why) => { problem.textContent = why; field.focus({ preventScroll: true }); };
  if (!project && !owner) return refuse("Not a GitHub name or a project's address. Try github.com/you/your-project.");
  if (project && project.kind !== "github") return refuse("Only projects on GitHub for now.");
  if (project && atHome(project.url)) return;
  problem.textContent = "Asking GitHub…"; const { found, problem: silent } = await askGitHub(project ? `/repos/${project.repo}` : `/users/${owner}/repos?type=owner&sort=pushed&per_page=100`); if (mine !== turn) return; problem.textContent = "";
  if (project) {
    if (silent === "missing") return refuse("GitHub cannot find that project. Check the spelling, and that it is public.");
    return build(found ? factsFrom(found) : projectKey(project.url) === projectKey(example.url) ? example : null, project);
  }
  if (silent) return refuse(silent === "missing" ? `GitHub knows nobody called ${owner}. Check the spelling.` : "GitHub does not answer right now. Paste the project's address instead.");
  const own = found.filter((repo) => !repo.fork && !repo.archived).slice(0, MANY).map(factsFrom); if (own.length === 1) return build(own[0]);
  if (!own.length) return refuse(`GitHub shows no active public project of ${owner}'s own. Paste an address instead.`);
  show(null, { x: life.player.x, y: life.player.y }, h("h2", { tabindex: -1 }, "Which one?"), h("ul", { class: "td-own" }, own.map((one) => h("li", {}, h("button", { type: "button", onclick: () => build(one) }, h("b", {}, one.name), one.description && h("small", {}, one.description)))))); arrive();
}
// A project that lives here already has a house. GitHub may also answer with a new name for a moved one, so this is asked twice.
const atHome = (url) => { const home = neighbors.find((one) => projectKey(one.project) === projectKey(url)); if (home) { choose(home.id); arrive(); } return Boolean(home); };
function build(facts, project = facts) {
  if (facts && atHome(facts.url)) return;
  known = facts; me = { ...draftResident(facts ?? project), neighborhood: neighborhoodFor(facts ?? project), id: "you" }; walked = true; settle(); introduce(); arrive();
  const [first, second] = life.people.filter((w) => isClaimed(w.resident) && near(w) < 30).sort((a, b) => near(a) - near(b));
  if (first) scene.say(first, `Welcome, ${me.name}!`, 1); if (second) scene.say(second, "Nice house.", 2.6);
}
function introduce() {
  show(me.id, middleOf(life.homes[me.id]), about(me), me.role && h("p", {}, me.role), !known && h("p", { class: "td-small" }, "GitHub is busy, so this house goes by the name alone."),
    h("p", { class: "td-actions" }, outside(`/move-in/?project=${encodeURIComponent(parseProject(me.project).repo)}`, "Move in for real", { class: "td-btn is-gold" })), h("p", { class: "td-small" }, "The first 100 projects get a number."));
}
// whoever asked sees the answer: the map comes into view on a phone, where the form stands above it
const arrive = () => { card.querySelector("h2").focus({ preventScroll: true }); $("map").scrollIntoView({ block: "nearest", behavior: calm() ? "auto" : "smooth" }); };
form.addEventListener("submit", (event) => { event.preventDefault(); look(field.value); });
$("example").addEventListener("click", () => { field.value = parseProject(example.url).repo; look(field.value); });

/* Walking, talking and using things */
const talk = (person) => { const mine = ++talking; life.lookAt(person, life.player); person.wait = 5; scene.say(person, isClaimed(person.resident) ? person.resident.role.split(/(?<=\.)\s/)[0] : standing(person.resident), 0, 3.4); setTimeout(() => mine === talking && choose(person.resident.id), 1500); };
const useSpot = (spot) => ({
  fountain() { const [x, y] = position(life.player); if (fountain.toss(x + 8, y)) life.player.waving = 0.6; }, fire() { if (fireworks.start(spot.x, spot.y)) life.player.waving = 1.2; }, screen: () => watch(latest), board: () => tell("board", { x: spot.x + 1.5, y: spot.y }),
  seat() { if (life.player.seat) life.rise(); else life.sit(spot); }, lamp() { spot.power.off = !spot.power.off; }, mailbox: () => choose(spot.resident), plot() { close(); field.focus(); },
})[spot.kind]();
const use = (one) => ({ door: () => enter(one.id), spot: () => useSpot(one.spot), person: () => talk(one.person) })[one.type]();
const usable = () => { const one = life.nearby(); return one && one.type === "door" && one.id === chosen ? null : one; };
let touch = matchMedia("(pointer: coarse)").matches; addEventListener("pointerdown", (event) => { touch = event.pointerType === "touch"; }, true);
function prompt() {
  const [x, y] = position(life.player), under = { x: x + T / 2, y: y + 1.4 * T }, one = usable(); if (!walked && !one) return { key: "Press", act: "the ground to walk", ...under };
  if (!one || touch || !card.hidden || fountain.busy() || ball.playing()) return null;
  return { key: "Space", act: one.type === "person" ? "Talk" : one.type === "door" ? (find(one.id) ? "Visit" : "Go in") : life.player.seat ? "Stand up" : one.spot.act, who: one.person, ...under };
}
// What lies under a press, and what it does. Houses open where they are, everything else is walked to.
function targetAt(event) {
  const [wx, wy] = scene.toWorld(event), tx = Math.floor(wx / T), ty = Math.floor(wy / T), within = (one, w = one.w) => tx >= one.x && tx < one.x + w && ty >= one.y - 1 && ty < one.y + HOUSE_H;
  if (scene.near()) { const person = life.people.find((w) => { const [x, y] = position(w); return !w.off && Math.abs(wx - x - 8) < 11 && wy > y - PERSON.above && wy < y + 18; }); if (person) return () => life.walkToPerson(person, talk); }
  const house = life.insideHouse(tx, ty)?.resident ?? (within(map.hall, HOUSE_W) ? "hall" : map.publics.find((one) => within(one))?.id); if (house) return () => enter(house);
  const at = ({ base, x, image }) => [Math.floor((x + image.width / 2) / T), Math.round((base - 15) / T)], spotOf = (thing) => { const [x, y] = at(thing); return map.spots.find((s) => s.act && x >= s.x && x < s.x + s.w && y >= s.y && y < s.y + s.h); };
  const thing = scene.thingAt(wx, wy, spotOf), spot = thing && spotOf(thing); if (spot) return () => (spot.kind === "plot" ? useSpot(spot) : life.walkToSpot(spot, useSpot));
  const duck = ducks.at(map.props, wx, wy, T); if (duck) return () => life.walkTo((x, y) => Math.hypot(x - duck.tx, y - duck.ty) < 5, () => { life.lookAt(life.player, { x: duck.tx, y: duck.ty }); const [x, y] = position(life.player); if (ducks.feed(duck, x + 8, y, T)) life.player.waving = 0.8; });
  return null;
}
// The page keeps its own scrolling: the wheel zooms the map only with Ctrl held, or by a pinch, and a finger moves it sideways.
canvas.addEventListener("wheel", (event) => { if (!event.ctrlKey && !event.metaKey) event.stopImmediatePropagation(); });
moveAround(canvas, scene, {
  start() { canvas.focus({ preventScroll: true }); }, hover(event) { if (scene.view()) canvas.style.cursor = targetAt(event) ? "pointer" : "grab"; },
  click(event) { const act = targetAt(event); close(); if (act) act(); else { const [x, y] = scene.toWorld(event); life.walkToTile(Math.floor(x / T), Math.floor(y / T)); marker = life.player.path.at(-1) ?? null; } if (card.hidden) scene.follow(); },
});
canvas.style.touchAction = "pan-y";

const KEYS = { ArrowUp: "up", KeyW: "up", ArrowDown: "down", KeyS: "down", ArrowLeft: "left", KeyA: "left", ArrowRight: "right", KeyD: "right" }, held = [];
let running = false, tapped = null; // tapped: a key that was pressed and has not moved anybody yet, however short the press was
// keys walk only while the map has the focus, so everywhere else the arrow keys go on scrolling the page
canvas.addEventListener("keydown", (event) => {
  running = event.shiftKey; if (event.ctrlKey || event.metaKey || event.altKey) return; const dir = KEYS[event.code];
  if (dir) { event.preventDefault(); close(); scene.follow(); if (!held.includes(dir)) { held.push(dir); tapped = dir; } }
  else if ((event.code === "Space" || event.code === "Enter") && !event.repeat) { event.preventDefault(); const one = usable(); if (one && card.hidden) use(one); }
  else if (event.key === "+" || event.key === "=") scene.zoomBy(1); else if (event.key === "-") scene.zoomBy(-1);
});
canvas.addEventListener("keyup", (event) => { running = event.shiftKey; const i = held.indexOf(KEYS[event.code]); if (i >= 0) held.splice(i, 1); });
canvas.addEventListener("blur", () => { held.length = 0; tapped = null; });
root.addEventListener("keydown", (event) => { if (event.key !== "Escape" || film.open || card.hidden) return; const back = card.contains(document.activeElement); close(); if (back) canvas.focus({ preventScroll: true }); });
$("in").addEventListener("click", () => scene.zoomBy(1)); $("out").addEventListener("click", () => scene.zoomBy(-1));

/* The town stands still while nobody can see it. */
let seen = true, last = performance.now();
new IntersectionObserver(([entry]) => { seen = entry.isIntersecting; }).observe(canvas);
new ResizeObserver(() => { scene.resize(); makeRoom(); }).observe(canvas);
function step(part) {
  const { player } = life, { x, y } = player; life.update(part, held.at(-1) ?? tapped, running); if (player.t >= 1 || player.x !== x || player.y !== y) tapped = null;
  for (const game of games) game.update(part); const { night, rain } = scene.sky();
  if (!calm()) critters.update(part, { map, player, view: scene.view(), people: [position(player)], day: !night && rain < 0.4 });
}
function tick(now) {
  requestAnimationFrame(tick); const dt = Math.min(0.5, (now - last) / 1000); last = now; if (!seen) return;
  if (life.player.t < 1) walked = true;
  const dark = scene.sky().lamps > 0.3; for (const spot of map.spots) if (spot.kind === "lamp") spot.act = dark ? (spot.power.off ? "Lamp on" : "Lamp off") : null;
  pass(dt, step); if (marker && !life.player.path.length && life.player.t >= 1) marker = null;
  scene.draw(dt, { near: prompt(), me, marker, still: calm(), loose: [...ball.loose(), ...fountain.loose()], lamps: fireworks.lamps(), aloft: fireworks.draw, over: (tools) => { ducks.draw(tools); ball.over(tools); } });
}
settle(); writeList(); root.classList.add("is-ready"); requestAnimationFrame(tick);
