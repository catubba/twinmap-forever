const { test } = require('node:test');
const assert = require('node:assert');
const path = require('node:path');
const { loadAddon } = require('./client');
const { decodeStrip } = require('./decode');

function enterWorld(before) {
  const addon = loadAddon(path.join(__dirname, '..', 'TwinmapForever'));
  if (before) addon.lua(before);
  addon.fire('PLAYER_LOGIN');
  addon.fire('PLAYER_ENTERING_WORLD');
  return addon;
}
const blocks = (addon, section) => addon.plain().map(decodeStrip).filter((b) => b.section === section).map((b) => JSON.parse(b.text));
const last = (addon) => { const { swim, taxi, mount, ride, form } = blocks(addon, 'pos').at(-1); return { swim, taxi, mount, ride, form }; };
const NONE = { swim: undefined, taxi: undefined, mount: undefined, ride: undefined, form: undefined };

test('on foot nothing is added; in the water and on a flight it is said', () => {
  const addon = enterWorld();
  addon.run(10);
  assert.deepEqual(last(addon), NONE);
  addon.lua('GAME.swim = true');
  addon.run(2);
  assert.deepEqual(last(addon), { ...NONE, swim: true });
  addon.lua('GAME.swim, GAME.taxi = false, true');
  addon.run(2);
  assert.deepEqual(last(addon), { ...NONE, taxi: true });
});

test('a mount is told by its look, in a fight too, and the journal is not read again and again', () => {
  const addon = enterWorld('GAME.mounts = { [6] = 2404, [17] = 2346 }');
  addon.run(10);
  assert.equal(addon.lua('return tostring(JOURNAL)'), '0');
  addon.lua('GAME.mount, GAME.riding, GAME.combat = true, 17, true');
  addon.run(4);
  assert.deepEqual(last(addon), { ...NONE, mount: true, ride: 2346 });
  assert.equal(addon.lua('return tostring(JOURNAL)'), '2');
  // from one mount to another without getting off
  addon.lua('GAME.riding = 6');
  addon.fire('PLAYER_MOUNT_DISPLAY_CHANGED');
  addon.run(2);
  assert.equal(last(addon).ride, 2404);
  addon.lua('GAME.mount, GAME.riding = false, nil');
  addon.run(2);
  assert.deepEqual(last(addon), NONE);
});

test('a mount the game does not tell is a mount and no more', () => {
  const addon = enterWorld('GAME.mounts = { [6] = 2404 }; GAME.mount = true');
  addon.run(10);
  assert.deepEqual(last(addon), { ...NONE, mount: true });
  addon.lua('C_MountJournal = nil');
  addon.run(2);
  assert.deepEqual(last(addon), { ...NONE, mount: true });
});

test('a form is told at once, then with what the game shows of it; a stance has nothing to show', () => {
  const addon = enterWorld('GAME.form = 17; GAME.body = { 0, 119940 }');
  addon.run(10);
  assert.deepEqual(last(addon), NONE);
  addon.lua('GAME.form, GAME.body = 1, { 0, 123682 }');
  addon.run(4);
  assert.deepEqual(blocks(addon, 'pos').slice(-2).map((p) => p.form), [[1], [1, 0, 123682]]);
  addon.lua('GAME.form = nil');
  addon.run(2);
  assert.deepEqual(last(addon), NONE);
  // a model that never tells: the number alone, and no more waiting
  addon.lua('GAME.form, GAME.body = 5, nil');
  addon.run(6);
  assert.deepEqual(last(addon).form, [5, 0, 0]);
});

const sheet = (addon) => Object.assign({}, ...blocks(addon, 'sheet').map((s) => s.p));
const WEARING = 'GAME.name, GAME.surname, GAME.level = "Anna", "Example", 20; GAME.worn = { [1] = { 7050 }, [15] = { 273825 }, [16] = { 15109 } }';

test('what is worn goes as the wardrobe shows it, beside the item it is of, and again when it changes', () => {
  const addon = enterWorld(`${WEARING}; GAME.seen = { [1] = 158758, [16] = 162032, [19] = 5 }`);
  addon.run(20);
  const p = sheet(addon);
  assert.ok(p.gear, 'the gear went out');
  assert.deepEqual(p.shown, [[1, 7050, 158758], [16, 15109, 162032]]);
  assert.equal(addon.lua('return tostring(DRESSED)'), '1');
  addon.lua('GAME.seen[1] = 77344');
  addon.fire('UNIT_MODEL_CHANGED', 'target');
  addon.run(6);
  assert.equal(addon.lua('return tostring(DRESSED)'), '1');
  addon.fire('UNIT_MODEL_CHANGED', 'player');
  addon.run(10);
  assert.deepEqual(sheet(addon).shown[0], [1, 7050, 77344]);
});

test('a game that does not tell how it looks sends no such piece, and is not asked for ever', () => {
  const addon = enterWorld(WEARING);
  addon.run(40);
  assert.ok(!('shown' in sheet(addon)));
  assert.equal(addon.lua('return tostring(DRESSED)'), '3');
});
