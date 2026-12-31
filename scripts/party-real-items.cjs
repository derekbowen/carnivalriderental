// Local only: puts the real party rental items (private build output of scripts/party-items.ts) where the development
// server looks for its made-up ones. See scripts/party-privacy-crawl.ts.
const fs = require("node:fs");
globalThis.__partyItems = new Map(JSON.parse(fs.readFileSync("imports/party-rentals/out/store.json", "utf8")).map((e) => [e.key, e.value]));
