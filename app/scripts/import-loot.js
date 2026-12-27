// Brings what each boss of a dungeon or a raid drops into the app (src/shared/boss-loot.ts), from Polestar's Codex
// (Polestar_Codex, GPL-3.0-only, "The Polestar authors", https://github.com/fitzforge/polestar): the items it lists for
// the boss, each with the letters of the sources Polestar has for it and, where there is one, its chance.
// What only QuestieDB says stays out (its letter alone): its authors ask that it is not passed on, and the app reads it
// from the player's own copy. So does what no source is told for.
// The bosses of the two raids Forever added, and The Seven of Blackrock Depths, which the Codex lacks, are from One for All
// (OneForAll, GPL-3.0-or-later, by Smoergi), whose loot is of the tables of wowtbc.gg: no chances there.
//   node scripts/import-loot.js "<game>\_forever_\Interface\AddOns\Polestar_Codex" "<game>\_forever_\Interface\AddOns\OneForAll"
// Run it again when either ships new loot, and commit the result.
const fs = require('fs'), path = require('path');

const [from, all] = process.argv.slice(2);
if (!from || !fs.existsSync(path.join(from, 'Dungeons1.lua')) || !all || !fs.existsSync(path.join(all, 'Data', 'Dungeons', 'HyjalSummit.lua'))) {
  console.error('Give the folder of Polestar_Codex, the one with Dungeons1.lua in it, and the folder of OneForAll.');
  process.exit(1);
}
const files = (name) => fs.readdirSync(from).filter((f) => new RegExp(`^${name}\\d+\\.lua$`).test(f)).map((f) => fs.readFileSync(path.join(from, f), 'utf8'));
const versionOf = (toc) => /^## Version:\s*(\S+)/m.exec(fs.readFileSync(toc, 'utf8'))?.[1] ?? 'unknown';
const version = versionOf(path.join(from, 'Polestar_Codex.toc')), allVersion = versionOf(path.join(all, 'OneForAll.toc'));

// An item's record is a line, its fields parted by semicolons; d<npc>,<chance>,<instance>,<sources> is one who drops it.
// Letters (Polestar's Lookup/Codex.lua, FROM): q QuestieDB, w web pages, p pfQuest, l Polestar's own recordings.
const drops = new Map();
for (const text of files('Items'))
  for (const line of text.split('\\n')) {
    const item = /^(\d+)\\t/.exec(line)?.[1];
    if (item) for (const m of line.matchAll(/;d(\d+),([\d.]*),[^,;]*,([a-z]*)/g)) drops.set(`${m[1]} ${item}`, { chance: Number(m[2]) || 0, sources: m[3] });
  }

const dungeons = files('Dungeons').join('\n');
// A key of one word is written bare: deadmines={...}, ["dire-maul"]={...}.
const KEY = '^(?:\\["([\\w-]+)"\\]|(\\w+))=';
const maps = new Map([...dungeons.matchAll(new RegExp(KEY + '\\{name="[^\\n]*?",map=(\\d+),', 'gm'))].map((m) => [m[1] ?? m[2], Number(m[3])]));
const pages = new Map([...dungeons.matchAll(new RegExp(KEY + '"([^\\n]*)', 'gm'))].map((m) => [m[1] ?? m[2], m[3].replace(/\\(.)/g, '$1')]));
const out = new Map(), left = { questie: 0, unknown: 0 };
let kept = 0, chances = 0;
// Each dungeon's page is a text of its own, with the bosses in the order of the game.
for (const [key, map] of maps) {
  const page = pages.get(key) ?? '';
  for (const m of page.matchAll(/\{order=\d+,name="((?:[^"\\]|\\.)*)",npc=(\d+)((?:(?!\{order=\d+,name=).)*?)loot=\{([\d,]+)\}/g)) {
    const items = [];
    for (const item of m[4].split(',')) {
      const drop = drops.get(`${m[2]} ${item}`), others = drop?.sources.replace('q', '');
      if (!others) { left[drop ? 'questie' : 'unknown']++; continue; }
      kept++;
      if (drop.chance) chances++;
      items.push(drop.chance ? [Number(item), drop.chance] : Number(item));
    }
    if (items.length) (out.get(map) ?? out.set(map, []).get(map)).push([m[1].replace(/\\(.)/g, '$1'), Number(m[2]), items]);
  }
}
// One for All's bosses: [file, map, the one boss taken]. The skulls have the names of the fights where One for All has the
// creature's; two of its bosses have no creature's number.
const SKULLS = {
  'Deepscar Matriarch': 'Chillhowl', 'Ravus and Darlissa': 'Torment of the Sayaad', 'Sonya Darkhallow': 'The Fallen Warden',
  Bandalar: 'Bandalar, Summit Guardian', 'Sylvestris Dusksong': 'Hippogryph Rider', 'Kathris the Haunted': 'The Haunted', 'Elder Minderel': 'Restoring the Polar God',
  'Anara Chillwind': 'Priestess of the Eclipse', 'Tracker Stillwind': 'Wild Hunt Tracker',
};
const NPCS = { Umbrinoth: 259913, 'Time-Lost Battalion': 263564 };
for (const [file, map, only] of [['HyjalSummit', 2981], ['BarrowDeeps', 3052], ['BlackrockDepths', 230, 'The Seven']]) {
  const text = fs.readFileSync(path.join(all, 'Data', 'Dungeons', `${file}.lua`), 'utf8').replace(/\r\n/g, '\n');
  for (const boss of text.slice(text.indexOf('\n    bosses = {')).split(/\n {8}\{\n/).slice(1)) {
    const name = /^ {12}name = "([^"]+)"/m.exec(boss)?.[1], loot = /\n {12}loot = \{\n([\s\S]*?)\n {12}\}/.exec(boss)?.[1];
    if (!name || !loot || (only && name !== only)) continue;
    const npc = NPCS[name] ?? Number(/npcID = (\d+)/.exec(boss)?.[1]), items = [...loot.matchAll(/^ {16}\{(\d+),/gm)].map((m) => Number(m[1]));
    const bosses = out.get(map) ?? out.set(map, []).get(map);
    if (!npc || !items.length || bosses.some(([had]) => had === (SKULLS[name] ?? name))) throw new Error(`${name}: no number, no items, or in the Codex by now`);
    bosses.push([SKULLS[name] ?? name, npc, items]);
    kept += items.length;
  }
}
const rows = [...out].sort((a, b) => a[0] - b[0]).map(([map, bosses]) => `  ${map}: [\n${bosses.map(([name, npc, items]) => `    [${JSON.stringify(name)}, ${npc}, ${JSON.stringify(items)}],`).join('\n')}\n  ],`);
fs.writeFileSync(path.join(__dirname, '..', 'src', 'shared', 'boss-loot.ts'), `// What each boss of a dungeon or a raid drops: by the number of the map, each boss with its name, its NPC and its items, an item with
// its chance in percent where one is known. From Polestar's Codex ${version} (GPL-3.0-only, https://github.com/fitzforge/polestar),
// whose facts here are of pfQuest (MIT), of public web pages and of Polestar's own recordings; the bosses of Hyjal Summit and The Barrow
// Deeps, and The Seven, from One for All ${allVersion} by Smoergi (GPL-3.0-or-later), after wowtbc.gg. Generated by scripts/import-loot.js.
export const BOSS_LOOT: Record<number, [name: string, npc: number, items: (number | [item: number, chance: number])[]][]> = {
${rows.join('\n')}
}
`);
console.log(`${[...out.values()].flat().length} bosses on ${out.size} maps, ${kept} items, ${chances} with a chance; left out: ${left.questie} only QuestieDB has, ${left.unknown} with no source told`);
