// The route of TwinmapAPI.v1 (me:Route, me:RouteNext, me:AdvanceRoute): an addon publishes the stops Twinmap walks, so
// Next stop and the map fill. The app keeps a route the player made: that check is in app/src/shared/addon-route.test.ts.
const { test } = require('node:test');
const assert = require('node:assert');
const { load } = require('./api-world');

const STOPS = `{
  stops = {
    { map = 1429, x = 0.421, y = 0.659, title = "Goldshire" },
    { place = { map = 1429, x = 0.482, y = 0.420 }, title = "Northshire" },
  },
}`;

const sections = (addon, seconds = 8) => (addon.run(seconds), addon.app.look().sections);

test('Has and version tell the route, and a route goes to the app as places in percent of the map', async () => {
  const addon = await load(`ok, why = me:Route(${STOPS})`);
  assert.equal(addon.lua('return tostring(api.Has("route"))'), 'true');
  assert.equal(addon.lua('return tostring(api.version)'), '3');
  assert.equal(addon.lua('return tostring(ok)'), 'true');
  const s = sections(addon);
  assert.deepEqual(s.addonroute, {
    all: [{ id: 'A', stops: [{ map: 1429, x: 42.1, y: 65.9, title: 'Goldshire' }, { map: 1429, x: 48.2, y: 42, title: 'Northshire' }], next: 1 }],
  });
  assert.match(addon.report(), /route: 2 stops, next 1/);
});

test('next, advance and clear are published; a bad route is refused and nothing raises', async () => {
  const addon = await load(`me:Route(${STOPS})`);
  sections(addon);
  addon.lua('me:RouteNext(2)');
  assert.deepEqual(sections(addon).addonroute.all, [{ id: 'A', next: 2 }]);
  addon.lua('me:AdvanceRoute()');
  assert.deepEqual(sections(addon).addonroute.all, [{ id: 'A', advance: true }]);
  addon.lua('me:ClearRoute()');
  assert.deepEqual(sections(addon).addonroute.all, [{ id: 'A', none: true }]);

  for (const [code, why] of [
    ['me:Route("x")', /table of stops/],
    ['me:Route({})', /stops is a list/],
    ['me:Route({ stops = {} })', /at least one stop/],
    ['me:Route({ stops = { { map = 1429, x = 0.4, y = 0.6 } } })', /stop 1/],
    ['me:Route({ stops = { { map = 1429, x = 1.4, y = 0.6, title = "Far" } } })', /stop 1/],
    ['me:Route({ stops = { { map = 1429, x = 0.4, y = 0.6, title = "Here" } }, next = 0 })', /counted from 1/],
    ['me:RouteNext(0)', /counted from 1/],
    ['me:RouteNext()', /counted from 1/],
  ]) {
    const said = addon.said(code);
    assert.equal(said.ok, false, code);
    assert.match(said.why, why, code);
  }
});

test('two addons each keep their own word, and one turned off is not sent', async () => {
  const addon = await load(`me:Route(${STOPS})`, {
    before: `local other = api.Register("B") other:Route({ stops = { { map = 1411, x = 0.5, y = 0.5, title = "Crossroads" } } })`,
  });
  const all = sections(addon).addonroute.all;
  assert.deepEqual(all.map((r) => r.id).sort(), ['A', 'B']);
  addon.lua('(...).receivers.ext({ open = {}, off = { "A" } })');
  assert.deepEqual(sections(addon).addonroute.all.map((r) => r.id), ['B']);
});
