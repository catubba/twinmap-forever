-- Where the game's own map puts the quests still to do: for each, the place of its icon and the outline of its blue
-- area, where it has one. The game draws an area for an addon and never tells its outline, but it answers which quest's
-- area a point is in: its own map asks that for the tooltip. So the area is drawn on an unseen frame of ours, asked at
-- many points and traced. Nothing of the game's own map is touched.
-- Sent as numbers: { q = { { quest, map, x, y, { x, y, x, y... }, ... } } }, a list for each ring of the outline (an area
-- may be in pieces, and have holes), all places in hundredths of a percent of the map. A quest with no list has no area.
local _, ns = ...

local Try, Num = ns.Try, ns.Num
local floor, min, max = math.floor, math.min, math.max

local ACROSS, DOWN = 128, 86 -- the points asked first, as a grid over the map
local HALVINGS = 6           -- then the edge between two of them, halved so many times: far finer than the grid
local SLACK = 0.0008         -- a point of the outline this near the line without it (a part of the map) is left out
local BUDGET = 2             -- milliseconds of this a frame
local TRIES, LATER = 4, 60   -- an area not there yet is looked for at each of so many builds, then every so many seconds
local CONTINENT, ZONE = 2, 3 -- Enum.UIMapType

local function Stopwatch() return Num(Try(debugprofilestop)) or 0 end
local since = 0

-- The game has the areas of one map at a time, for everybody: that of C_QuestLog.SetMapForQuestPOIs, and only once
-- QuestMapUpdateAllQuests has fetched them, which it does at once. With its map closed, its quest log goes back to the map
-- the character is on at every news of a quest. So a trace takes the map at the start of each frame's share and gives it
-- back at the end, and nothing else ever sees it changed.
local tracing -- the trace under way: { quest, map, sure: a point of the area, broken: the game stopped telling of it }
local unseen  -- the frame the game draws the areas on, never shown to the player
local before  -- the map to give back
local function MapOpen() return WorldMapFrame and Try(WorldMapFrame.IsShown, WorldMapFrame) and true or false end
local function MapNow() return Num(Try(C_QuestLog.GetMapForQuestPOIs)) end
local function Fetch(map)
  Try(C_QuestLog.SetMapForQuestPOIs, map)
  Try(QuestMapUpdateAllQuests)
end
-- Takes the map, if it may: not from a player looking at another one.
local function Take(map)
  before = nil
  local now = MapNow()
  if not now or now == map then return true end
  if MapOpen() or not (C_QuestLog.SetMapForQuestPOIs and QuestMapUpdateAllQuests) then return false end
  before = now
  Fetch(map)
  return MapNow() == map
end
local function Give()
  if before then Fetch(before) end
  before = nil
end
local function Begin()
  local t = tracing
  if t.broken then return end
  if not Take(t.map) then t.broken = true return end
  unseen:SetMapID(t.map)
  unseen:DrawNone()
  unseen:DrawBlob(t.quest, true)
  if t.sure and Num((unseen:UpdateMouseOverTooltip(t.sure[1], t.sure[2]))) ~= t.quest then t.broken = true end
end

-- Called often: stops for this frame when it has had its share. Never under a pcall, which a coroutine cannot yield across.
local function Rest()
  if Stopwatch() - since >= BUDGET then
    if tracing then Give() end
    coroutine.yield()
    if tracing then Begin() end
    since = Stopwatch()
  end
end

-- The outline of the points for which inside(x, y) holds, x and y 0 to 1, as closed rings of { x, y }: marching squares,
-- each crossing of the edge then found by halving.
function ns.Outline(inside)
  local function X(i) return (i - 0.5) / ACROSS end
  local function Y(j) return (j - 0.5) / DOWN end
  local function At(x, y) return x >= 0 and x <= 1 and y >= 0 and y <= 1 and inside(x, y) end

  -- A row and a column of outside all round, so that every ring closes.
  local grid = {}
  for j = 0, DOWN + 1 do
    local row = {}
    for i = 0, ACROSS + 1 do
      row[i] = i >= 1 and i <= ACROSS and j >= 1 and j <= DOWN and At(X(i), Y(j)) or false
      Rest()
    end
    grid[j] = row
  end

  local points, links = {}, {}
  -- Where the edge crosses the line of the grid from (i, j) to the right ("h") or down ("v").
  local function Crossing(way, i, j)
    local id = way .. i .. ":" .. j
    if not points[id] then
      local ax, ay = X(i), Y(j)
      local bx, by = way == "h" and X(i + 1) or ax, way == "v" and Y(j + 1) or ay
      if not grid[j][i] then ax, ay, bx, by = bx, by, ax, ay end -- a inside, b outside
      for _ = 1, HALVINGS do
        local mx, my = (ax + bx) / 2, (ay + by) / 2
        if At(mx, my) then ax, ay = mx, my else bx, by = mx, my end
        Rest()
      end
      points[id] = { max(0, min(1, (ax + bx) / 2)), max(0, min(1, (ay + by) / 2)) }
      links[id] = {}
    end
    return id
  end
  local function Join(a, b)
    links[a][#links[a] + 1] = b
    links[b][#links[b] + 1] = a
  end
  for j = 0, DOWN do
    for i = 0, ACROSS do
      local tl, tr, bl, br = grid[j][i], grid[j][i + 1], grid[j + 1][i], grid[j + 1][i + 1]
      local cut = {}
      if tl ~= tr then cut[#cut + 1] = Crossing("h", i, j) end
      if tl ~= bl then cut[#cut + 1] = Crossing("v", i, j) end
      if tr ~= br then cut[#cut + 1] = Crossing("v", i + 1, j) end
      if bl ~= br then cut[#cut + 1] = Crossing("h", i, j + 1) end
      if #cut == 2 then
        Join(cut[1], cut[2])
      elseif #cut == 4 then
        -- Two corners across from each other: the middle tells whether they are one piece here.
        if At((X(i) + X(i + 1)) / 2, (Y(j) + Y(j + 1)) / 2) == tl then
          Join(cut[1], cut[3])
          Join(cut[2], cut[4])
        else
          Join(cut[1], cut[2])
          Join(cut[3], cut[4])
        end
      end
    end
    Rest()
  end

  local rings, used = {}, {}
  for start in pairs(points) do
    local ring, at = {}, not used[start] and start or nil
    while at do
      used[at] = true
      ring[#ring + 1] = points[at]
      local a, b = links[at][1], links[at][2]
      at = a and not used[a] and a or b and not used[b] and b or nil
    end
    if #ring >= 3 then rings[#rings + 1] = ring end
  end
  return rings
end

-- The same ring with fewer points, none of those left out further than SLACK from it (Douglas and Peucker).
local function Thin(ring)
  local open, half, best = {}, 2, -1
  for i, p in ipairs(ring) do
    open[i] = p
    local d = (p[1] - ring[1][1]) ^ 2 + (p[2] - ring[1][2]) ^ 2
    if d > best then half, best = i, d end
  end
  open[#open + 1] = ring[1]
  local keep, spans = { [1] = true, [half] = true }, { { 1, half }, { half, #open } }
  while #spans > 0 do
    local span = table.remove(spans)
    local a, b = open[span[1]], open[span[2]]
    local dx, dy = b[1] - a[1], b[2] - a[2]
    local long, far, worst = (dx * dx + dy * dy) ^ 0.5, nil, SLACK
    for k = span[1] + 1, span[2] - 1 do
      local px, py = open[k][1] - a[1], open[k][2] - a[2]
      local d = long > 0 and math.abs(dx * py - dy * px) / long or (px * px + py * py) ^ 0.5
      if d > worst then far, worst = k, d end
    end
    if far then
      keep[far] = true
      spans[#spans + 1] = { span[1], far }
      spans[#spans + 1] = { far, span[2] }
    end
  end
  local out = {}
  for i, p in ipairs(ring) do if keep[i] then out[#out + 1] = p end end
  return #out >= 3 and out or ring
end

local function Hundredths(v) return floor(v * 10000 + 0.5) end

-- The rings of a quest's area on a map. nil: the game stopped telling of it before the end, and nothing is known.
local function Trace(quest, map)
  if unseen == nil then
    -- Of no parent: under UIParent it would tell of no area while the player, or an addon, has the interface hidden.
    unseen = Try(CreateFrame, "QuestPOIFrame") or false
    if unseen then
      unseen:SetSize(750, 500)
      unseen:SetPoint("CENTER")
      unseen:SetAlpha(0)
      unseen:EnableMouse(false)
      unseen:SetFillTexture("Interface\\WorldMap\\UI-QuestBlob-Inside")
      unseen:SetBorderTexture("Interface\\WorldMap\\UI-QuestBlob-Outside")
      coroutine.yield() -- in the frame it was made it tells of nothing
    end
  end
  if not (unseen and unseen.UpdateMouseOverTooltip and unseen.DrawBlob) then return {} end
  local trace = { quest = quest, map = map }
  tracing = trace
  Begin()
  if trace.broken then tracing = nil return nil end -- the player looks at another map: later
  local rings = ns.Outline(function(x, y)
    if trace.broken or Num((unseen:UpdateMouseOverTooltip(x, y))) ~= quest then return false end
    trace.sure = trace.sure or { x, y }
    return true
  end)
  -- Still there at the end: else what was asked last may be missing.
  if trace.sure and not trace.broken and Num((unseen:UpdateMouseOverTooltip(trace.sure[1], trace.sure[2]))) ~= quest then trace.broken = true end
  Give()
  tracing = nil
  if trace.broken then return nil end
  local out = {}
  for _, ring in ipairs(rings) do
    local flat = {}
    for _, p in ipairs(Thin(ring)) do
      flat[#flat + 1] = Hundredths(p[1])
      flat[#flat + 1] = Hundredths(p[2])
    end
    out[#out + 1] = flat
  end
  -- The rings come in no order: the same area always makes the same text.
  table.sort(out, function(a, b) return a[1] < b[1] or a[1] == b[1] and a[2] < b[2] end)
  return out
end

-- The maps to look at: the character's own first, then the other zones of its continent. nil where it has none (a dungeon).
local zonesOf = {}
local function Maps()
  local here = Num(Try(C_Map and C_Map.GetBestMapForUnit, "player"))
  local at, first, seen = here, {}, {}
  for _ = 1, 6 do
    local info = at and Try(C_Map.GetMapInfo, at)
    if type(info) ~= "table" then return nil end
    if info.mapType == CONTINENT then
      if not zonesOf[at] then
        local ids = {}
        for _, zone in ipairs(Try(C_Map.GetMapChildrenInfo, at, ZONE, true) or {}) do ids[#ids + 1] = Num(zone.mapID) end
        table.sort(ids)
        zonesOf[at] = ids
      end
      for _, id in ipairs(first) do seen[id] = true end
      for _, id in ipairs(zonesOf[at]) do if not seen[id] then first[#first + 1] = id end end
      return first
    end
    first[#first + 1] = at
    at = Num(info.parentMapID)
  end
end

-- What has been done of the quest: with it changed, the game may draw another area.
local function Stage(quest)
  local done = {}
  for i, objective in ipairs(Try(C_QuestLog.GetQuestObjectives, quest) or {}) do
    done[i] = type(objective) == "table" and objective.finished and "1" or "0"
  end
  return table.concat(done)
end

local traced = {} -- quest -> { map, stage, tries, rings, at: when it was last looked for }

-- The game has news of where its quests are: those with no area yet are looked for again.
local news = CreateFrame("Frame")
Try(news.RegisterEvent, news, "QUEST_POI_UPDATE") -- not in every client: one the game does not know is an error
news:SetScript("OnEvent", function()
  for _, known in pairs(traced) do known.tries = min(known.tries, TRIES - 1) end
end)

local function BuildAreas()
  if not (C_QuestLog and C_QuestLog.GetQuestsOnMap) then return end
  local maps = Maps()
  if not maps then return end -- what was told last still holds
  since = Stopwatch()
  if tracing then Give() tracing = nil end -- a build cut short by an error left it
  -- A quest may be told on several maps, its own and those beside it that reach over it: there its area is cut off at the
  -- edge. Its own map has it, or else the one where it is furthest from the edge.
  local quests, seen, own = {}, {}, {}
  for _, map in ipairs(maps) do
    for _, q in ipairs(Try(C_QuestLog.GetQuestsOnMap, map) or {}) do
      local id, x, y = Num(q.questID), Num(q.x), Num(q.y)
      if id and x and y and x >= 0 and x <= 1 and y >= 0 and y <= 1 and not q.isQuestStart and not Try(C_QuestLog.IsComplete, id) then
        if own[id] == nil then own[id] = Num(Try(GetQuestUiMapID, id)) or false end
        local fit = own[id] == map and 1 or min(x, 1 - x, y, 1 - y)
        local row = seen[id]
        if not row then
          row = {}
          seen[id] = row
          quests[#quests + 1] = row
        end
        if not row[1] or fit > row.fit then row[1], row[2], row[3], row[4], row.fit = id, map, Hundredths(x), Hundredths(y), fit end
      end
    end
    Rest()
  end
  for _, row in ipairs(quests) do row.fit = nil end
  for _, row in ipairs(quests) do
    local id, map, stage = row[1], row[2], Stage(row[1])
    local known = traced[id]
    if not (known and known.map == map and known.stage == stage) then
      known = { map = map, stage = stage, tries = 0, rings = {} }
      traced[id] = known
    end
    if #known.rings == 0 and (known.tries < TRIES or GetTime() >= known.at + LATER) then
      local rings = Trace(id, map)
      -- One cut short does not count: it is begun again at the next build.
      if rings then known.tries, known.at, known.rings = known.tries + 1, GetTime(), rings end
    end
    for _, ring in ipairs(known.rings) do row[#row + 1] = ring end
  end
  for id in pairs(traced) do if not seen[id] then traced[id] = nil end end
  table.sort(quests, function(a, b) return a[1] < b[1] end)
  return { q = quests }
end

ns.sections[#ns.sections + 1] = { name = "questareas", period = 5, build = BuildAreas, spread = true }
