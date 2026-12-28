// The guide of Zygor on the strip (M14-F14), read through a stand-in with the fields and calls that the addons already
// working with it use (AzerothWaypoint, Shortest Path Forever, MelloUI). Never compared with the real Zygor by us.
const { test } = require('node:test');
const assert = require('node:assert');
const path = require('node:path');
const { loadAddon } = require('./client');
const { decodeStrip } = require('./decode');

const DIR = path.join(__dirname, '..', 'TwinmapForever');

function enterWorld(before) {
  const addon = loadAddon(DIR);
  addon.lua(before ?? '');
  addon.fire('PLAYER_LOGIN');
  addon.fire('PLAYER_ENTERING_WORLD');
  return addon;
}
function section(addon, name) {
  const parts = addon.plain().map(decodeStrip).filter((b) => b && b.section === name);
  const last = parts.at(-1);
  if (!last) return undefined;
  const whole = parts.filter((b) => b.version === last.version);
  return JSON.parse(Array.from({ length: last.total }, (_, i) => whole.find((b) => b.part === i + 1).text).join(''));
}
const command = (addon, value) => addon.lua(`local ns = ...; ns.receivers.guidecmd(${value})`);
const calls = (addon) => addon.lua('return table.concat(CALLS, ",")');

const ID = 'LEVELING\\Alliance\\Elwynn Forest (1-13)';
const OTHER = 'LEVELING\\Alliance\\Westfall (13-20)';

// Zygor: seven steps. 1 behind and sticky, still to do; 2 behind; 3 for another class; 4 the step it is on, with a goal for
// another side and one hidden; 5, 6, 7 ahead. CALLS: what the addon asked of it. The arrow points at a ship on the way to step 4.
const ZYGOR = `
  CALLS = {}
  local handlers = {}
  local function goal(g)
    g.GetText = function(self) return self.shows end
    g.GetStatus = function(self) return self.status or "incomplete" end
    return g
  end
  local steps = {
    { is_sticky = true, goals = { goal{ action = "kill", shows = "|A:zygor:16:16|aKill |cffffaaaaKobold|n|cffffaaaaVermin|r (3/10)", questid = 7 } }, IsComplete = function() return false end },
    { goals = {
        goal{ action = "talk", shows = "Talk to |cff00ff00Deputy Willem|r", status = "passive", map = 1429, x = 0.4817, y = 0.4294 },
        goal{ action = "accept", shows = "Accept A Threat Within", questid = 783, status = "complete" } } },
    { goals = { goal{ action = "text", shows = "Druids only" } }, AreRequirementsMet = function() return false end },
    { goals = {
        goal{ action = "goto", shows = "Go to Echo Ridge Mine", status = "complete", map = 1429, x = 0.4892, y = 0.416 },
        goal{ action = "accept", shows = "Accept For the Horde", IsVisible = function() return false end },
        goal{ action = "script", shows = "Hidden", status = "hidden" },
        goal{ action = "get", shows = "Collect 8 Tough Wolf Meat (2/8)", questid = 33, map = 1429, x = 0.476, y = 0.3672 },
        goal{ action = "tip", shows = "?", tooltip = "They are inside the mine." } } },
    { goals = { goal{ action = "home", shows = "Make Goldshire your home" } } },
    { goals = { goal{ action = "buy", shows = "Buy 5 Refreshing Spring Water" } } },
    { goals = { goal{ action = "turnin", shows = "Turn in Kobold Camp Cleanup", questid = 7, map = 1429, x = 0.489, y = 0.416 } } },
  }
  for i, s in ipairs(steps) do s.num = i end
  local guide = { title = ${JSON.stringify(ID)}, title_short = "Elwynn Forest (1-13)", steps = steps, fully_parsed = true }
  local other = { title = ${JSON.stringify(OTHER)}, fully_parsed = true, steps = { { num = 1, goals = { goal{ action = "text", shows = "Begin" } } } } }
  local function tab(g) return { guide = g, ActivateGuide = function(_, why) CALLS[#CALLS + 1] = "ActivateGuide " .. g.title .. " " .. why OPEN(g) end } end
  local shown = true
  ZygorGuidesViewer = {
    IsForever = true,
    CurrentGuide = guide, CurrentStepNum = 4, CurrentStep = steps[4], CurrentStickies = { steps[1] },
    Tabs = { Pool = { tab(guide), tab(other), { free = true } } },
    Pointer = {
      ArrowFrame = { waypoint = { type = "route", title = "Ship", m = 1453, x = 0.2, y = 0.5 }, IsShown = function() return shown end },
      DestinationWaypoint = { title = "Echo Ridge Mine", m = 1429, x = 0.476, y = 0.3672, goal = steps[4].goals[4] },
    },
  }
  ZGV = ZygorGuidesViewer
  function ZGV:AddMessageHandler(m, fn) handlers[m] = handlers[m] or {} table.insert(handlers[m], fn) end
  function SEND(m) for _, fn in ipairs(handlers[m] or {}) do fn(m) end end
  function ZGV:FocusStep(n) CALLS[#CALLS + 1] = "FocusStep " .. n self.CurrentStepNum, self.CurrentStep = n, self.CurrentGuide.steps[n] SEND("ZGV_STEP_CHANGED") end
  function ZGV:SkipStep(fast, noskip, user) CALLS[#CALLS + 1] = "SkipStep " .. tostring(user) end
  function ZGV:PreviousStep(fast, user) CALLS[#CALLS + 1] = "PreviousStep " .. tostring(user) end
  function OPEN(g) ZGV.CurrentGuide, ZGV.CurrentStepNum, ZGV.CurrentStickies = g, g and 1, {} SEND("ZGV_GUIDE_LOADED") end
  function ARROW(on) shown = on end
`;

test("Zygor's guide goes out whole, without the steps and goals of others, numbered as Zygor does", () => {
  const addon = enterWorld(ZYGOR);
  addon.run(12);
  assert.deepEqual(section(addon, 'guide'), {
    src: 'Zygor', id: ID, title: 'Elwynn Forest (1-13)', group: 'LEVELING / Alliance', cmds: ['prev', 'next', 'goto', 'guide'],
    steps: [
      { n: 1, title: 'Kill Kobold Vermin', lines: [{ k: 'kill', t: 'Kill Kobold Vermin', q: 7, c: [3, 10] }] },
      { n: 2, title: 'Talk to Deputy Willem', lines: [{ k: 'accept', t: 'Accept A Threat Within', q: 783, d: 1 }], at: { m: 1429, x: 48.17, y: 42.94 } },
      { n: 4, title: 'Go to Echo Ridge Mine', lines: [{ k: 'collect', t: 'Collect 8 Tough Wolf Meat', q: 33, c: [2, 8] }, { k: 'note', t: 'They are inside the mine.' }], at: { m: 1429, x: 47.6, y: 36.72 } },
      { n: 5, title: 'Make Goldshire your home', lines: [] },
      { n: 6, title: 'Buy 5 Refreshing Spring Water', lines: [] },
      { n: 7, title: 'Turn in Kobold Camp Cleanup', lines: [], at: { m: 1429, x: 48.9, y: 41.6 } },
    ],
  });
  // The sticky step behind is still to do; the arrow on a ship gives where the way ends.
  assert.deepEqual(section(addon, 'guidelive'), {
    id: ID, cur: 4, st: 'ndcnnn', ln: [[4, [0, 2, 8], [0]], [5], [6], [7]],
    target: { m: 1429, x: 47.6, y: 36.72, label: 'Echo Ridge Mine', k: 'collect', q: 33 },
  });
  assert.deepEqual(section(addon, 'guides').list, [
    { id: ID, title: 'Elwynn Forest (1-13)', group: 'LEVELING / Alliance' },
    { id: OTHER, title: 'Westfall (13-20)', group: 'LEVELING / Alliance' },
  ]);
});

test('the step that moves goes out, by its message and also without one; a hidden arrow is no target', () => {
  const addon = enterWorld(ZYGOR);
  addon.run(12);
  addon.lua('ARROW(false) ZGV:FocusStep(5)');
  addon.run(2);
  let live = section(addon, 'guidelive');
  assert.equal(live.cur, 5);
  assert.equal(live.st, 'nddcnn');
  assert.equal(live.target, undefined);
  addon.lua('ZGV.CurrentStepNum = 7');
  addon.run(2);
  live = section(addon, 'guidelive');
  assert.equal(live.cur, 7);
});

test('the commands of the app reach Zygor, as its own buttons ask', () => {
  const addon = enterWorld(ZYGOR);
  addon.run(12);
  const id = JSON.stringify(ID);
  command(addon, `{ t = 1, c = "prev", g = ${id} }`);
  command(addon, `{ t = 2, c = "next", g = ${id} }`);
  command(addon, `{ t = 3, c = "goto", g = ${id}, n = 6 }`);
  command(addon, `{ t = 4, c = "goto", g = ${id}, n = 3 }`); // for another class: nothing
  command(addon, `{ t = 5, c = "skip", g = ${id} }`); // its Next is the same
  command(addon, '{ t = 6, c = "guide", to = "No such guide" }');
  addon.run(0.1);
  assert.equal(calls(addon), 'PreviousStep true,SkipStep true,FocusStep 6');
  command(addon, `{ t = 7, c = "guide", to = ${JSON.stringify(OTHER)} }`);
  addon.run(12);
  assert.equal(calls(addon).split(',').at(-1), `ActivateGuide ${OTHER} twinmap`);
  assert.equal(section(addon, 'guide').title, 'Westfall (13-20)');
});

test('a Zygor without a field the reader uses: the app is told which, and no guide', () => {
  const addon = enterWorld(ZYGOR + 'ZGV.CurrentStepNum = nil; ZGV.CurrentGuide.steps[1].goals[1].GetText = nil');
  addon.run(12);
  assert.deepEqual(section(addon, 'guide'), { src: 'Zygor', unread: ['CurrentStepNum', 'CurrentGuide.steps[].goals[].GetText'] });
  assert.equal(section(addon, 'guidelive'), undefined);
});

test('Zygor with no guide open: none; without Zygor nothing at all', () => {
  let addon = enterWorld(ZYGOR + 'OPEN(nil)');
  addon.run(12);
  assert.deepEqual(section(addon, 'guide'), { src: 'Zygor', none: true });
  addon = enterWorld();
  addon.run(12);
  assert.equal(section(addon, 'guide'), undefined);
});

test('a guide Zygor has not read whole yet is no guide, and goes out once it has', () => {
  const addon = enterWorld(ZYGOR + 'WHOLE = ZGV.CurrentGuide.steps; ZGV.CurrentGuide.fully_parsed = nil; ZGV.CurrentGuide.steps = { {}, {} }');
  addon.run(12);
  assert.deepEqual(section(addon, 'guide'), { src: 'Zygor', none: true });
  addon.lua('ZGV.CurrentGuide.steps = WHOLE; ZGV.CurrentGuide.fully_parsed = true');
  addon.run(12);
  assert.equal(section(addon, 'guide').steps.length, 6);
});

test('the step it is on goes out though not for this character, and all of them when the player asks Zygor for them', () => {
  let addon = enterWorld(ZYGOR + 'ZGV.CurrentStepNum = 3');
  addon.run(12);
  assert.deepEqual(section(addon, 'guide').steps.map((s) => s.n), [1, 2, 3, 4, 5, 6, 7]);
  assert.equal(section(addon, 'guidelive').st, 'ndcnnnn');
  // And when it moves there later: the guide goes again with that step.
  addon = enterWorld(ZYGOR);
  addon.run(12);
  addon.lua('ZGV:FocusStep(3)');
  addon.run(12);
  assert.deepEqual(section(addon, 'guide').steps.map((s) => s.n), [1, 2, 3, 4, 5, 6, 7]);
  assert.equal(section(addon, 'guidelive').cur, 3);
  assert.equal(section(addon, 'guidelive').st, 'ndcnnnn');
  addon = enterWorld(ZYGOR + 'ZGV.db = { profile = { showwrongsteps = true } }');
  addon.run(12);
  assert.deepEqual(section(addon, 'guide').steps.map((s) => s.n), [1, 2, 3, 4, 5, 6, 7]);
});

test('calls of Zygor that fail break nothing', () => {
  const addon = enterWorld(ZYGOR + 'ZGV.CurrentGuide.steps[4].goals[4].GetText = function() error("no") end; ZGV.Pointer = nil; ZGV.Tabs = nil');
  addon.run(12);
  const guide = section(addon, 'guide');
  assert.deepEqual(guide.cmds, ['prev', 'next', 'goto']);
  assert.deepEqual(guide.steps[2].lines, [{ k: 'note', t: 'They are inside the mine.' }]);
  assert.equal(section(addon, 'guidelive').target, undefined);
});
