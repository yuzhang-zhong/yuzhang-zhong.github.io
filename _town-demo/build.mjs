// Makes the town demo from the town itself, so the two never drift apart.
//
//   cd _town-demo && npm install
//   npm run build -- <folder with a checkout of the town> [saved answers of the town, where this computer cannot reach it: /api/town, with /api/play in it as "play"]
//
// The town's own code draws the town, its brand file sets fonts and colors, and its list says who lives there. After the town changes, run this again and commit
// what it wrote: assets/town-demo/ and _data/town_demo.json. Neither is edited by hand. What visitors can do in the demo is in demo.js and demo.css, the words
// around it are in _pages/open-source-in-this-town.html.
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { copyFileSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { rollup } from "rollup";
import { minify } from "terser";

const here = dirname(fileURLToPath(import.meta.url)), town = resolve(process.argv[2] ?? "../../opensource-in-this-town"), out = join(here, "../assets/town-demo"), PUBLIC = "/assets/town-demo";
if (!existsSync(join(town, "site/town/scene.js"))) { console.error(`No town in ${town}. Give the folder of its checkout.`); process.exit(1); }
const read = (...parts) => readFileSync(join(...parts), "utf8"), json = (...parts) => JSON.parse(read(...parts));
const { withNewcomers, pageOf, isClaimed } = await import(pathToFileURL(join(town, "site/core/resident.js")));
const { kinOf, standing } = await import(pathToFileURL(join(town, "site/core/garden.js")));
const { factsFrom } = await import(pathToFileURL(join(town, "site/core/project.js")));

/* Who lives there: the first residents, and everyone who moved in since, as the town tells any visitor */
const { origin } = json(town, "sites/global.json"), content = json(town, "content/town.json"), founders = json(town, "content/residents.json");
const ask = (path) => fetch(origin + path).then((response) => response.json());
const { residents: moved, facts, play } = process.argv[3] ? json(resolve(process.argv[3])) : { ...(await ask("/api/town")), play: await ask("/api/play") };
// Whoever says it in Chinese and then in English is quoted in English, like the rest of this site.
const english = (role) => role.replace(/^.*[\p{Script=Han}。，、！？]\s*(?=\p{Script=Latin})/u, "");
// What stands on the plot beside a house on the day of this build, as the town draws it: kind, stage and language.
const grown = (id) => standing({ days: play[id]?.days, release: facts[id]?.release, language: facts[id]?.language }, id).map(({ stage, language }) => `${kinOf(id)}/${stage}/${language ?? ""}`);
const keep = ({ id, name, project, neighborhood, street, lot, role, house, look, maker, founder, first, episode }) => ({ id, name, project, neighborhood, street, lot, role: english(role), house, look, maker: maker && { name: maker.name }, founder, first, plants: grown(id), episode: episode?.video && { title: episode.title, status: episode.status, duration: episode.duration, poster: episode.poster, video: episode.video } });
const everyone = withNewcomers(founders, moved), latest = everyone.find((resident) => resident.id === content.latest_episode).episode;

rmSync(out, { recursive: true, force: true }); mkdirSync(join(out, "fonts"), { recursive: true });

/* Code. The page is in English, so the town's tables of Chinese words stay out of it: every line is said as it is. */
const WORDS = join(town, "site/words/");
const bundle = await rollup({ input: join(here, "demo.js"), plugins: [{ name: "town", resolveId: (id) => (id.startsWith("@site/") ? join(town, "site", id.slice(6)) : null), load: (id) => (id.startsWith(WORDS) ? "export const ZH = new Proxy({}, { get: (_, line) => line }), TOLD = {};" : null) }] });
const { output: [{ code }] } = await bundle.generate({ format: "es" });
const script = (await minify(code, { module: true, ecma: 2022, format: { comments: false } })).code;
writeFileSync(join(out, "demo.js"), script);

/* Look: the brand's fonts and colors, with every font it names */
const style = `${read(town, "site/brand.css")}\n${read(here, "demo.css")}`.replace(/\/\*[\s\S]*?\*\//g, "").replace(/url\("\/fonts\/([^"]+)"\)/g, (_, font) => { copyFileSync(join(town, "site/static/fonts", font), join(out, "fonts", font)); return `url("fonts/${font}")`; }).replace(/\s*\n\s*/g, "\n").trim();
writeFileSync(join(out, "demo.css"), `${style}\n`);
for (const license of ["atkinson-mono-OFL.txt", "atkinson-next-OFL.txt", "source-serif-OFL.txt"]) copyFileSync(join(town, "site/static/fonts", license), join(out, "fonts", license));

/* What the page needs to know */
const picture = (from, to) => { copyFileSync(join(town, from), join(out, to)); return `${PUBLIC}/${to}`; };
const icon = picture("site/static/favicon.svg", "icon.svg"), poster = picture(join("content/media", latest.poster), "now-showing.jpg");
const map = { origin, poster, latest: { title: latest.title, status: latest.status, duration: latest.duration, poster: latest.poster, video: latest.video }, example: factsFrom(json(here, "example.json")), residents: everyone.map(keep) };
// for readers without scripts, such as search engines: the same neighbors as plain links
const links = everyone.map((resident) => ({ name: resident.name, role: english(resident.role), url: origin + pageOf(resident), claimed: isClaimed(resident) }));
const data = { town: execFileSync("git", ["-C", town, "rev-parse", "--short", "HEAD"], { encoding: "utf8" }).trim(), version: createHash("sha256").update(script + style + JSON.stringify(map)).digest("hex").slice(0, 10), origin, icon, links, map };
writeFileSync(join(here, "../_data/town_demo.json"), `${JSON.stringify(data, null, 1)}\n`);
console.log(`Town ${data.town}: ${everyone.length} houses, script ${Math.round(script.length / 1024)} KB, version ${data.version}`);
