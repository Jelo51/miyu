/* Régénère js/icons.js à partir de Lucide (https://lucide.dev, licence ISC).
   Pour ajouter une icône : ajoute son nom (tel qu'affiché sur lucide.dev) à la liste,
   puis dans ce dossier :  npm install lucide && node tools/build-icons.cjs        */
const fs = require("fs"), path = require("path");
const { icons } = require("lucide");
const LIST = `
sparkles graduation-cap luggage type gift camera message-circle-heart brain croissant layout-grid
mail party-popper heart star ferris-wheel scale crown puzzle moon map-pin mic utensils circle-help
hourglass search clapperboard arrow-left-right calendar-days compass image calendar-heart lightbulb
headphones key-round ticket lock pencil wrench arrow-right arrow-left arrow-up-right download send
check x play pause delete corner-down-left snowflake tree-pine wine shirt sunrise smile popcorn dices
palette sofa chef-hat mic-vocal moon-star messages-square coffee footprints clock cookie music plane
sun umbrella book-open flower image-plus house
volume-2 volume-x smartphone bell bell-ring share square-plus ellipsis-vertical grid-3x3 list-music
flame thermometer layout-dashboard activity eye-off refresh-cw
`.trim().split(/\s+/);
const pascal = (s) => s.split("-").map((w) => w[0].toUpperCase() + w.slice(1)).join("");
const out = {};
for (const name of LIST) {
  const node = icons[pascal(name)];
  if (!node) throw new Error("Icône introuvable : " + name);
  const children = node[2] || node; // [tag, attrs][]
  out[name] = children.map(([tag, attrs]) => [tag, Object.fromEntries(Object.entries(attrs).filter(([k]) => k !== "key"))]);
}
const js = `/* Icônes Lucide (https://lucide.dev, licence ISC). Fichier généré par tools/build-icons.cjs */\nwindow.CAL_ICONS = ${JSON.stringify(out)};\n`;
fs.writeFileSync(path.join(__dirname, "..", "js", "icons.js"), js);
console.log(Object.keys(out).length + " icônes écrites dans js/icons.js");