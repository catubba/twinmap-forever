const { test } = require('node:test');
const assert = require('node:assert');
const path = require('node:path');
const { loadAddon } = require('./client');
const { decodeStrip } = require('./decode');

const DIR = path.join(__dirname, '..', 'TwinmapForever');

// The last whole section of this name, its blocks put back together.
function section(addon, name) {
  const parts = addon.plain().map(decodeStrip).filter((b) => b.section === name);
  const last = parts.at(-1);
  if (!last) return undefined;
  const whole = parts.filter((b) => b.version === last.version);
  return JSON.parse(Array.from({ length: last.total }, (_, i) => whole.find((b) => b.part === i + 1).text).join(''));
}

// A game with a zone (1412) and the one beside it (1413) on a continent (1414). Quest 5 has an area in two pieces, one with
// a hole; 6 a place alone; 7 is ready to hand in; 8 is told on both maps. ASKED counts the points asked about.
const WORLD = `
  GAME.map, ASKED, READY = 1412, 0, true
  CONTEXT, LOADED = GAME.map, GAME.map -- the map named for the areas, and the one they were fetched for
  function QuestMapUpdateAllQuests() LOADED = CONTEXT end
  -- The game's own quest log puts its map back to the character's at every news of a quest: here, at every frame. HELD: how
  -- often it found it changed.
  HELD, OPEN = 0, nil
  local Clock, frame = GetTime, nil
  function GetTime()
    local now = Clock()
    if now ~= frame then
      frame = now
      local want = OPEN or GAME.map
      if CONTEXT ~= want or LOADED ~= want then HELD, CONTEXT, LOADED = HELD + 1, want, want end
    end
    return now
  end
  WorldMapFrame = { IsShown = function() return OPEN ~= nil end } -- OPEN: the map the player looks at
  C_Map.GetMapInfo = function(id) return id == 1414 and { mapID = 1414, mapType = 2, parentMapID = 947 } or { mapID = id, mapType = 3, parentMapID = 1414 } end
  C_Map.GetMapChildrenInfo = function() return { { mapID = 1413 }, { mapID = 1412 } } end
  DONE = { [7] = true }
  C_QuestLog = {
    IsComplete = function(id) return DONE[id] == true end,
    GetMapForQuestPOIs = function() return CONTEXT end,
    SetMapForQuestPOIs = function(map) CONTEXT = map end,
    GetQuestsOnMap = function(map)
      if map == 1412 then return { { questID = 6, x = 0.3829, y = 0.3731 }, { questID = 5, x = 0.45, y = 0.3 }, { questID = 7, x = 0.5, y = 0.5 }, { questID = 8, x = 0.9, y = 0.9 } } end
      return { { questID = 8, x = 0.1, y = 0.9 } }
    end,
  }
  local function round(x, y, cx, cy, r) return (x - cx) ^ 2 + (y - cy) ^ 2 <= r * r end
  local Make = CreateFrame
  function CreateFrame(kind, ...)
    local f = Make(kind, ...)
    if kind == "QuestPOIFrame" then
      function f:SetMapID(map) self.map = map end
      function f:DrawNone() self.quest = nil end
      local born = Clock() -- in the frame it was made it tells of nothing
      assert(select("#", ...) == 0, "under the interface, which the player may hide")
      function f:DrawBlob(quest) self.quest = quest end
      function f:UpdateMouseOverTooltip(x, y)
        if self.quest == 5 then ASKED = ASKED + 1 end
        if READY and Clock() ~= born and LOADED == self.map and CONTEXT == self.map and self.quest == 5 and (round(x, y, 0.45, 0.3, 0.2) and not round(x, y, 0.45, 0.3, 0.05) or round(x, y, 0.8, 0.8, 0.04)) then return 5, 1 end
      end
    end
    return f
  end
`;
function enterWorld(before) {
  const addon = loadAddon(DIR);
  addon.lua(WORLD + (before ?? ''));
  addon.fire('PLAYER_LOGIN');
  addon.fire('PLAYER_ENTERING_WORLD');
  return addon;
}

test("the game's own areas go out traced: the pieces, the hole, and a place alone", () => {
  const addon = enterWorld();
  addon.run(12);
  const told = section(addon, 'questareas').q;
  assert.deepEqual(told.map((q) => q.slice(0, 4)), [[5, 1412, 4500, 3000], [6, 1412, 3829, 3731], [8, 1412, 9000, 9000]], 'not the one ready to hand in; the one on both maps once');
  assert.deepEqual(told.map((q) => q.length - 4), [3, 0, 0]);
  // Every point lies on the edge of one of the three circles.
  for (const ring of told[0].slice(4)) {
    assert.ok(ring.length < 130, `${ring.length} numbers`);
    for (let i = 0; i < ring.length; i += 2) {
      const x = ring[i] / 1e4, y = ring[i + 1] / 1e4;
      const off = Math.min(...[[0.45, 0.3, 0.2], [0.45, 0.3, 0.05], [0.8, 0.8, 0.04]].map(([cx, cy, r]) => Math.abs(Math.hypot(x - cx, y - cy) - r)));
      assert.ok(off < 0.0004, `${x}, ${y} is ${off} off`);
    }
  }
});

test('an area is traced once, and one the game has not got yet is looked for again', () => {
  const addon = enterWorld('READY = false');
  addon.run(4);
  addon.lua('READY = true');
  addon.run(25);
  assert.equal(section(addon, 'questareas').q[0].length, 7);
  addon.lua('ASKED = 0');
  addon.run(15);
  addon.lua('assert(ASKED == 0, "asked " .. ASKED .. " more")');
});

test('an area that comes long after is found: a minute later, or as soon as the game has news', () => {
  const late = enterWorld('READY = false');
  late.run(40);
  assert.equal(section(late, 'questareas').q[0].length, 4);
  late.lua('READY = true');
  late.run(75);
  assert.equal(section(late, 'questareas').q[0].length, 7);
  const told = enterWorld('READY = false');
  told.run(40);
  told.lua('READY = true');
  told.fire('QUEST_POI_UPDATE');
  told.run(12);
  assert.equal(section(told, 'questareas').q[0].length, 7);
});

// The character on the zone beside: quest 5 is on 1412.
const AWAY = `
  GAME.map, CONTEXT, LOADED = 1413, 1413, 1413
  -- Time goes by as points are asked about, so that a trace takes many frames.
  local spent = 0
  function debugprofilestop() spent = spent + 0.01 return spent end
`;
test('a quest of another zone: its area is fetched and traced whole, and the game never finds its map changed', () => {
  const addon = enterWorld(AWAY);
  addon.run(40);
  const row = section(addon, 'questareas').q.find((q) => q[0] === 5);
  assert.equal(row[1], 1412);
  assert.equal(row.length, 7);
  addon.lua('assert(HELD == 0, "left changed " .. HELD .. " times")');
});
test('a quest told on a map beside its own too is traced on its own, where its area is not cut off', () => {
  // The character on 1413, which reaches over a part of 1412: the quest is told on both, by the edge of 1413.
  const both = AWAY + `
    C_QuestLog.GetQuestsOnMap = function(map) return { { questID = 5, x = 0.45, y = map == 1412 and 0.3 or 0.95 } } end
  `;
  for (const own of ['function GetQuestUiMapID() return 1412 end', 'function GetQuestUiMapID() return 0 end']) { // 0: the game does not say
    const addon = enterWorld(both + own);
    addon.run(20);
    const row = section(addon, 'questareas').q[0];
    assert.deepEqual(row.slice(0, 4), [5, 1412, 4500, 3000]);
    assert.equal(row.length, 7);
  }
  const edge = enterWorld(both + 'function GetQuestUiMapID() return 1413 end');
  edge.run(20);
  assert.equal(section(edge, 'questareas').q[0][1], 1413, 'its own map, though nearer the edge');
});
test('a trace the game stops answering is not kept: no half of an area goes out', () => {
  // The player looks at the zone of the quest, and turns to another map while it is traced.
  const addon = enterWorld(AWAY + 'OPEN, CONTEXT, LOADED = 1412, 1412, 1412 LIMIT = 6000');
  addon.lua('local Blob = CreateFrame function CreateFrame(kind, ...) local f = Blob(kind, ...) if kind == "QuestPOIFrame" then local Asked = f.UpdateMouseOverTooltip function f:UpdateMouseOverTooltip(x, y) LIMIT = LIMIT - 1 if LIMIT == 0 then OPEN = 1413 end return Asked(self, x, y) end end return f end');
  for (let i = 0; i < 12; i++) {
    addon.run(3);
    const row = section(addon, 'questareas')?.q.find((q) => q[0] === 5);
    assert.ok(!row || row.length === 4 || row.length === 7, `${row?.length - 4} rings`);
  }
  addon.lua('OPEN = nil');
  addon.run(30);
  assert.equal(section(addon, 'questareas').q.find((q) => q[0] === 5).length, 7);
});

test('a game without quests on its map, and a dungeon, send no areas', () => {
  const addon = enterWorld('C_QuestLog.GetQuestsOnMap = nil');
  addon.run(8);
  assert.equal(section(addon, 'questareas'), undefined);
  const inside = enterWorld('C_Map.GetMapInfo = function(id) return { mapID = id, mapType = 4, parentMapID = 0 } end');
  inside.run(8);
  assert.equal(section(inside, 'questareas'), undefined);
});
