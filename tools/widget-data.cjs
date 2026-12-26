// Build an offline widget snapshot from the exact same references and text as Today.
const fs = require("node:fs");
const vm = require("node:vm");
const script = fs.readFileSync("web/app.js", "utf8");
const source =
  fs.readFileSync("web/bible.js", "utf8") +
  "\n" +
  script.slice(script.indexOf("const books"), script.indexOf("const esc"));
const list = script.match(/"PSA\.46\.10 [^"]+"/)[0];
const verses = vm.runInNewContext(
  source +
    "\n" +
    list +
    '.split(" ").map(id=>({id,label:label(id),text:verse(id)}))',
);
if (verses.length !== 36 || verses.some((v) => !v.text))
  throw Error("Check daily passages");
fs.writeFileSync("web/verses.json", JSON.stringify(verses) + "\n");
