// The guide of Zygor on the strip (M14-F14), read through a stand-in with the fields and calls of Zygor Guide Viewer
// (Forever) 1.6 that the reader uses, answering as its code does. Never compared with it in the game.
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

// Zygor: nine steps. 1 behind and sticky, still to do; 2 behind; 3 for another class; 4 the step it is on, with a goal
// hidden; 5 whose condition does not hold yet (READY); 6, 7, 8 ahead; 9 empty, as Zygor ends a guide. GetText tells how many are left, as Zygor's does.
// CALLS: what the addon asked of it. The arrow points at a ship on the way to step 4.
const ZYGOR = `
  CALLS, READY = {}, false
  local handlers = {}
  local function goal(g)
    g.GetText = function(self, counts, brief, totals, nocolor)
      assert(counts == false and totals == false and nocolor == true)
      return (self.shows:gsub("#", tostring((self.need or 0) - (self.have or 0))))
    end
    g.GetStatus = function(self) return self.status or "incomplete", self.have, self.need end
    return g
  end
  local steps = {
    { goals = { goal{ action = "kill", shows = "|A:zygor:16:16|aKill # Kobold|nVermin", questid = 7, have = 3, need = 10 } }, IsComplete = function() return false end },
    { goals = {
        goal{ action = "talk", shows = "Talk to |cff00ff00Deputy Willem|r", status = "passive", map = 1429, x = 0.4817, y = 0.4294 },
        goal{ action = "accept", shows = "Accept A Threat Within", questid = 783, status = "complete", have = 1, need = 1 } } },
    { goals = { goal{ action = "text", shows = "Druids only" } }, AreRequirementsMet = function() if WRONG then return true end return false, "raceclass mismatch" end },
    { goals = {
        goal{ action = "goto", shows = "Go to Echo Ridge Mine", status = "complete", map = 1429, x = 0.4892, y = 0.416 },
        goal{ action = "accept", shows = "Accept For the Horde", status = "hidden" },
        goal{ action = "get", shows = "Collect # Tough Wolf Meat", questid = 33, have = 2, need = 8, map = 1429, x = 0.476, y = 0.3672 },
        goal{ action = "tip", shows = "?", status = "passive", tooltip = "They are inside the mine." } } },
    { goals = { goal{ action = "turnin", shows = "Turn in Wolves Across the Border", questid = 33 } }, AreRequirementsMet = function() if READY then return true end return false, "condition fail" end },
    { goals = { goal{ action = "home", shows = "Make Goldshire your home" } } },
    { goals = { goal{ action = "buy", shows = "Buy 5 Refreshing Spring Water", have = 0.5, need = 1 } } },
    { goals = { goal{ action = "turnin", shows = "Turn in Kobold Camp Cleanup", questid = 7, map = 1429, x = 0.489, y = 0.416 } } },
    { goals = {} },
  }
  for i, s in ipairs(steps) do s.num = i s.AreRequirementsMet = s.AreRequirementsMet or function() return true end end
  local guide = { title = ${JSON.stringify(ID)}, title_short = "Elwynn Forest (1-13)", steps = steps, fully_parsed = true }
  local other = { title = ${JSON.stringify(OTHER)}, fully_parsed = true, steps = { { num = 1, goals = { goal{ action = "text", shows = "Begin" } } } } }
  local function tab(g) return { guide = g, ActivateGuide = function(_, why) CALLS[#CALLS + 1] = "ActivateGuide " .. g.title .. " " .. why OPEN(g) end } end
  ZygorGuidesViewer = {
    IsForever = true, version = "1.6.37570",
    CurrentGuide = guide, CurrentStepNum = 4, CurrentStep = steps[4], CurrentStickies = { steps[1] },
    Tabs = { Pool = { tab(guide), tab(other), { free = true } } },
    Pointer = {
      ArrowFrame = { waypoint = { type = "route", title = "Ship", m = 1453, x = 0.2, y = 0.5 } },
      DestinationWaypoint = { title = "Echo Ridge Mine", m = 1429, x = 0.476, y = 0.3672, goal = steps[4].goals[3] },
    },
  }
  ZGV = ZygorGuidesViewer
  function ZGV:AddMessageHandler(m, fn) handlers[m] = handlers[m] or {} table.insert(handlers[m], fn) end
  function SEND(m) for _, fn in ipairs(handlers[m] or {}) do fn(ZGV, m) end end
  function ZGV:FocusStep(n, force) CALLS[#CALLS + 1] = "FocusStep " .. n .. " " .. tostring(force) self.CurrentStepNum, self.CurrentStep = n, self.CurrentGuide.steps[n] SEND("ZGV_STEP_CHANGED") end
  function ZGV:SkipStep(fast, hack, force) CALLS[#CALLS + 1] = "SkipStep " .. tostring(fast) .. " " .. tostring(hack) .. " " .. tostring(force) end
  function ZGV:PreviousStep(fast, force) CALLS[#CALLS + 1] = "PreviousStep " .. tostring(fast) .. " " .. tostring(force) end
  function OPEN(g) ZGV.CurrentGuide, ZGV.CurrentStepNum, ZGV.CurrentStep, ZGV.CurrentStickies = g, g and 1, g and g.steps[1], {} SEND("ZGV_GUIDE_LOADED") end
`;

test("Zygor's guide goes out whole, without the steps and goals of others, numbered as Zygor does", () => {
  const addon = enterWorld(ZYGOR);
  addon.run(12);
  assert.deepEqual(section(addon, 'guide'), {
    src: 'Zygor', v: '1.6.37570', id: ID, title: 'Elwynn Forest (1-13)', group: 'LEVELING / Alliance', cmds: ['prev', 'next', 'goto', 'guide'],
    steps: [
      { n: 1, title: 'Kill 10 Kobold Vermin', lines: [{ k: 'kill', t: 'Kill 10 Kobold Vermin', q: 7, c: [3, 10] }] },
      { n: 2, title: 'Talk to Deputy Willem', lines: [{ k: 'accept', t: 'Accept A Threat Within', q: 783, d: 1 }], at: { m: 1429, x: 48.17, y: 42.94 } },
      { n: 4, title: 'Go to Echo Ridge Mine', lines: [{ k: 'collect', t: 'Collect 8 Tough Wolf Meat', q: 33, c: [2, 8] }, { k: 'note', t: 'They are inside the mine.' }], at: { m: 1429, x: 47.6, y: 36.72 } },
      { n: 5, title: 'Turn in Wolves Across the Border', lines: [] },
      { n: 6, title: 'Make Goldshire your home', lines: [] },
      { n: 7, title: 'Buy 5 Refreshing Spring Water', lines: [] },
      { n: 8, title: 'Turn in Kobold Camp Cleanup', lines: [], at: { m: 1429, x: 48.9, y: 41.6 } },
    ],
  });
  // The sticky step behind is still to do; 5 is not for now; the arrow on a ship gives where the way ends.
  assert.deepEqual(section(addon, 'guidelive'), {
    id: ID, cur: 4, st: 'ndcxnnn', ln: [[4, [0, 2, 8], [0]], [6], [7], [8]],
    target: { m: 1429, x: 47.6, y: 36.72, label: 'Echo Ridge Mine', k: 'collect', q: 33 },
  });
  assert.deepEqual(section(addon, 'guides').list, [
    { id: ID, title: 'Elwynn Forest (1-13)', group: 'LEVELING / Alliance' },
    { id: OTHER, title: 'Westfall (13-20)', group: 'LEVELING / Alliance' },
  ]);
});

test('the step that moves and the counts go out, by a message and also without one; no place of the arrow is no target', () => {
  const addon = enterWorld(ZYGOR);
  addon.run(12);
  addon.lua('READY = true ZGV.CurrentStep.goals[3].have = 7 SEND("ZGV_GOAL_PROGRESS")');
  addon.run(2);
  let live = section(addon, 'guidelive');
  assert.equal(live.st, 'ndcnnnn', 'the condition of 5 holds now');
  assert.deepEqual(live.ln[0], [4, [0, 7, 8], [0]]);
  addon.lua('ZGV.Pointer.ArrowFrame.waypoint = nil ZGV:FocusStep(5, true)');
  addon.run(2);
  live = section(addon, 'guidelive');
  assert.equal(live.cur, 5);
  assert.equal(live.st, 'nddcnnn');
  assert.equal(live.target, undefined);
  addon.lua('ZGV.CurrentStepNum = 8');
  addon.run(2);
  assert.equal(section(addon, 'guidelive').cur, 8);
});

test("the commands of the app reach Zygor, called as its own buttons do", () => {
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
  assert.equal(calls(addon), 'PreviousStep false true,SkipStep false false true,FocusStep 6 true');
  command(addon, `{ t = 7, c = "guide", to = ${JSON.stringify(OTHER)} }`);
  addon.run(12);
  assert.equal(calls(addon).split(',').at(-1), `ActivateGuide ${OTHER} tabs`);
  assert.equal(section(addon, 'guide').title, 'Westfall (13-20)');
});

test('a Zygor without a field the reader uses: the app is told which, and no guide', () => {
  const addon = enterWorld(ZYGOR + 'ZGV.CurrentStepNum = nil; ZGV.CurrentGuide.steps[1].goals[1].GetStatus = nil');
  addon.run(12);
  assert.deepEqual(section(addon, 'guide'), { src: 'Zygor', v: '1.6.37570', unread: ['CurrentStepNum', 'CurrentGuide.steps[].goals[].GetStatus'] });
  assert.equal(section(addon, 'guidelive'), undefined);
});

test('Zygor with no guide open: none; without Zygor nothing at all', () => {
  let addon = enterWorld(ZYGOR + 'OPEN(nil)');
  addon.run(12);
  assert.deepEqual(section(addon, 'guide'), { src: 'Zygor', v: '1.6.37570', none: true });
  addon = enterWorld();
  addon.run(12);
  assert.equal(section(addon, 'guide'), undefined);
});

test('a guide Zygor has not read whole, or whose step it has not chosen yet, is no guide; it goes out once it has', () => {
  const addon = enterWorld(ZYGOR + 'WHOLE = ZGV.CurrentGuide.steps; ZGV.CurrentGuide.fully_parsed = nil; ZGV.CurrentGuide.steps = nil');
  addon.run(12);
  assert.deepEqual(section(addon, 'guide'), { src: 'Zygor', v: '1.6.37570', none: true });
  addon.lua('ZGV.CurrentGuide.steps = WHOLE; ZGV.CurrentGuide.fully_parsed = true; ZGV.CurrentStep, ZGV.CurrentStepNum = nil, nil; SEND("ZGV_GUIDE_LOADED")');
  addon.run(12);
  assert.deepEqual(section(addon, 'guide'), { src: 'Zygor', v: '1.6.37570', none: true });
  addon.lua('ZGV:FocusStep(1, true)');
  addon.run(12);
  assert.equal(section(addon, 'guide').steps.length, 7);
});

test('the step it is on goes out though not for this character, and all of them when the player asks Zygor for them', () => {
  const all = [1, 2, 3, 4, 5, 6, 7, 8];
  let addon = enterWorld(ZYGOR);
  addon.run(12);
  addon.lua('ZGV:FocusStep(3, true)');
  addon.run(12);
  assert.deepEqual(section(addon, 'guide').steps.map((s) => s.n), all);
  assert.equal(section(addon, 'guidelive').cur, 3);
  assert.equal(section(addon, 'guidelive').st, 'ndcnxnnn');
  addon = enterWorld(ZYGOR + 'WRONG = true');
  addon.run(12);
  assert.deepEqual(section(addon, 'guide').steps.map((s) => s.n), all);
});

test('calls of Zygor that fail break nothing', () => {
  const addon = enterWorld(ZYGOR + 'ZGV.CurrentGuide.steps[4].goals[3].GetText = function() error("no") end; ZGV.CurrentGuide.steps[6].AreRequirementsMet = function() error("no") end; ZGV.Pointer = nil; ZGV.Tabs = nil');
  addon.run(12);
  const guide = section(addon, 'guide');
  assert.deepEqual(guide.cmds, ['prev', 'next', 'goto']);
  assert.deepEqual(guide.steps[2].lines, [{ k: 'note', t: 'They are inside the mine.' }]);
  assert.equal(guide.steps.length, 7);
  assert.equal(section(addon, 'guidelive').target, undefined);
});
