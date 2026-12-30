// All calls on the live API: node test/live.mjs <file with a task key> <file with a data key>
import { readFileSync } from "node:fs";
import { Automatio } from "../dist/index.js";
const [tasks, data] = process.argv.slice(2).map((path) => new Automatio({ apiKey: readFileSync(path, "utf8").trim() }));
console.log("me", Object.keys(await data.me()));
console.log("search", (await data.search({ query: "heat pumps", country: "de" })).slice(0, 2));
console.log("read", await data.readPage("https://example.com"));
console.log("shot", await data.screenshot({ url: "https://example.com", device: "mobile" }));
console.log("task", await tasks.runTask({ goal: "Reply with the word ok. Use no tools." }));
