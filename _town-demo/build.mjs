// Makes the town demo from the town itself, so the two never drift apart.
//
//   cd _town-demo && npm install
//   npm run build -- <folder with a checkout of the town> [saved copy of the town's /api/town answer, where this computer cannot reach it]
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
const { withNewcomers, isFilmedOnly, pageOf, isClaimed } = await import(pathToFileURL(join(town, "site/core/resident.js")));
const { factsFrom } = await import(pathToFileURL(join(town, "site/core/project.js")));
const { NEIGHBORHOODS } = await import(pathToFileURL(join(town, "site/core/neighborhoods.js")));

/* Who lives there: the first residents, and everyone who moved in since, as the town tells any visitor */
const { origin } = json(town, "sites/global.json"), content = json(town, "content/town.json"), founders = json(town, "content/residents.json");
const { residents: moved } = process.argv[3] ? json(resolve(process.argv[3])) : await fetch(`${origin}/api/town`).then((response) => response.json());
const keep = ({ id, name, project, neighborhood, role, house, look, keys, maker, episode }) => ({ id, name, project, neighborhood, role, house, look, keys, maker: maker && { name: maker.name }, episode: episode?.video && { title: episode.title, status: episode.status, duration: episode.duration, poster: episode.poster, video: episode.video } });
const everyone = withNewcomers(founders, moved), latest = everyone.find((resident) => resident.id === content.latest_episode).episode;

rmSync(out, { recursive: true, force: true }); mkdirSync(join(out, "fonts"), { recursive: true });

/* Code */
const bundle = await rollup({ input: join(here, "demo.js"), plugins: [{ name: "town", resolveId: (id) => (id.startsWith("@site/") ? join(town, "site", id.slice(6)) : null) }] });
const { output: [{ code }] } = await bundle.generate({ format: "es" });
const script = (await minify(code, { module: true, ecma: 2022, format: { comments: false } })).code;
writeFileSync(join(out, "demo.js"), script);

/* Look: the brand's fonts and colors, with every font it names */
const style = `${read(town, "site/brand.css")}\n${read(here, "demo.css")}`.replace(/\/\*[\s\S]*?\*\//g, "").replace(/url\("\/fonts\/([^"]+)"\)/g, (_, font) => { copyFileSync(join(town, "site/static/fonts", font), join(out, "fonts", font)); return `url("fonts/${font}")`; }).replace(/\s*\n\s*/g, "\n").trim();
writeFileSync(join(out, "demo.css"), `${style}\n`);
for (const license of ["atkinson-mono-OFL.txt", "atkinson-next-OFL.txt", "source-serif-OFL.txt"]) copyFileSync(join(town, "site/static/fonts", license), join(out, "fonts", license));

/* What the page needs to know */
const media = (from, to) => { copyFileSync(join(town, "content/media", from), join(out, to)); return `${PUBLIC}/${to}`; };
const pictures = { ...(content.cat && { cat: media(content.cat, "cat.png") }), poster: media(latest.poster, "now-showing.jpg"), icon: media("/assets/house.svg", "house.svg") };
const map = { origin, ...pictures, latest: { title: latest.title, status: latest.status, duration: latest.duration, poster: latest.poster, video: latest.video }, example: factsFrom(json(here, "example.json")), residents: everyone.map(keep) };
// for readers without scripts, such as search engines: the same neighbors as plain links
const links = everyone.filter((resident) => !isFilmedOnly(resident)).map((resident) => ({ name: resident.name, role: resident.role, street: NEIGHBORHOODS[resident.neighborhood].name, url: origin + pageOf(resident), claimed: isClaimed(resident) }));
const data = { town: execFileSync("git", ["-C", town, "rev-parse", "--short", "HEAD"], { encoding: "utf8" }).trim(), version: createHash("sha256").update(script + style + JSON.stringify(map)).digest("hex").slice(0, 10), origin, icon: pictures.icon, links, map };
writeFileSync(join(here, "../_data/town_demo.json"), `${JSON.stringify(data, null, 1)}\n`);
console.log(`Town ${data.town}: ${everyone.length} houses, script ${Math.round(script.length / 1024)} KB, version ${data.version}`);
