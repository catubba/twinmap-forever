-- The guide of Zygor (all rights reserved: only read live, nothing of it copied), through the global table it keeps,
-- ZygorGuidesViewer or ZGV: CurrentGuide (title, title_short, steps), CurrentStepNum, the goals of a step (action, questid,
-- map and x, y from 0 to 1, GetText, GetStatus), CurrentStickies, Pointer.ArrowFrame.waypoint, Tabs.Pool, its messages, and
-- the calls SkipStep, PreviousStep, FocusStep. None of us has Zygor: the names are those that addons already working with it
-- use (AzerothWaypoint, Shortest Path Forever, and MelloUI, whose author checked them on Zygor Guide Viewer (Forever) 1.6),
-- so every field is checked first. Never hook its calls: it starts inside a coroutine that yields in SetGuide, and nothing
-- yields through hooksecurefunc. It moves to the next step by itself only while its window shows.
local _, ns = ...

local Try, Num = ns.Try, ns.Num
local Text = ns.GuideText

local function Table(v) return type(v) == "table" and v or nil end
local function Z() return Table(ZygorGuidesViewer) or Table(ZGV) end

-- What each action of a goal is called in the app; any other is a note.
local KINDS = { accept = "accept", turnin = "turnin", kill = "kill", get = "collect", collect = "collect", ["goto"] = "go",
  fly = "go", fpath = "go", ride = "go", talk = "talk", use = "use", useany = "use", click = "use", clicknpc = "use", cast = "use",
  buy = "vendor", vendor = "vendor", sell = "vendor", trainer = "train", learn = "train", home = "hearth", hearth = "hearth" }

-- The guide open. Zygor reads a guide's text bit by bit after opening it (fully_parsed): until it has, its steps have no
-- goals, and there is no guide yet.
local function Ready(g) return g.fully_parsed or (Table(g.steps) and type(g.steps[1]) == "table" and Table(g.steps[1].goals)) end
local function Guide()
  local g = Table(Z().CurrentGuide)
  return g and Ready(g) and type(g.title) == "string" and Table(g.steps) and #g.steps > 0 and g or nil
end

-- "LEVELING\\Alliance\\Elwynn Forest (1-13)": the last part is the guide, those before it its group.
local function Title(g) return Text(g.title_short) or Text(g.title:match("([^\\]+)$")) or g.title end
local function Group(g)
  local path = g.title:match("^(.+)\\[^\\]*$")
  return path and Text((path:gsub("\\+", " / "))) or nil
end

-- The goals the window shows of a step: not those of another class or side, nor those Zygor hides.
local function Goals(step)
  local out = {}
  for _, goal in ipairs(Table(step.goals) or {}) do
    if type(goal) == "table" and not (goal.IsVisible and Try(goal.IsVisible, goal) == false) then
      local status = goal.GetStatus and Try(goal.GetStatus, goal) or goal.status
      if status ~= "hidden" then out[#out + 1] = { goal = goal, done = status == "complete" or nil } end
    end
  end
  return out
end

-- A step's lines as its window writes them. A count at the end ("Kobold Vermin (3/10)") leaves the text and goes to progress.
local function Lines(step)
  local out = {}
  for _, held in ipairs(Goals(step)) do
    local goal = held.goal
    local text = goal.GetText and Text(Try(goal.GetText, goal, true, false, nil, true))
    if not text or text == "?" then text = Text(goal.tooltip) end
    if text then
      local name, have, need = text:match("^(.-):?%s*%(?(%d+)/(%d+)%)?$")
      local line = { kind = KINDS[goal.action] or "note", text = Text(name) or text, quest = Num(goal.questid), done = held.done }
      have, need = tonumber(have), tonumber(need)
      if need and need > 1 then line.progress = { have, need } end
      out[#out + 1] = line
    end
  end
  return out
end

-- A step's title, its first line, and its other lines; a first line with a count stays a line too, to follow it.
local function Read(step, i)
  local lines = Lines(step)
  local first = lines[1]
  if first and not first.progress then table.remove(lines, 1) end
  return first and first.text or ("#" .. i), lines
end

local function Unit(v) v = Num(v) return v and v >= 0 and v <= 1 and v or nil end
local function Place(at)
  local m, x, y = Num(at.map) or Num(at.m), Unit(at.x), Unit(at.y)
  if m and x and y then return { map = m, x = x, y = y } end
end

-- Where a step goes: its first place not reached yet, else its first.
local function At(step)
  local first
  for _, held in ipairs(Goals(step)) do
    local p = Place(held.goal)
    if p and not held.done then return p end
    first = first or p
  end
  return first
end

-- The steps for this character, by Zygor's number: its window passes over those of another class or side, unless the
-- player asked for them (showwrongsteps). The one it is on is there in any case.
local function Shown(g)
  local out, on = {}, Num(Z().CurrentStepNum)
  local db = Table(Z().db)
  local all = db and Table(db.profile) and db.profile.showwrongsteps == true
  for i, s in ipairs(g.steps) do
    if type(s) == "table" and (all or i == on or not (s.AreRequirementsMet and Try(s.AreRequirementsMet, s) == false)) then out[#out + 1] = i end
  end
  return out
end

local given = {} -- the steps of the guide as last given: what is told of them later goes by their place here
local function Given(i)
  for _, had in ipairs(given) do if had == i then return true end end
  return false
end

-- The sticky steps shown with the one it is on, by their number.
local function Stickies()
  local out = {}
  for _, s in ipairs(Table(Z().CurrentStickies) or {}) do
    local i = type(s) == "table" and Num(s.num)
    if i and not (s.IsComplete and Try(s.IsComplete, s) == true) then out[i] = true end
  end
  return out
end

-- Where its arrow points; on the way through a flight or a ship, where the way ends.
local function Target()
  local pointer = Table(Z().Pointer)
  local arrow = pointer and Table(pointer.ArrowFrame)
  local w = arrow and Table(arrow.waypoint)
  if not w or (arrow.IsShown and not Try(arrow.IsShown, arrow)) then return nil end
  if w.type == "route" then w = Table(pointer.DestinationWaypoint) or w end
  local p = Place(w)
  if not p then return nil end
  local goal = Table(w.goal)
  p.label = Text(w.GetArrowTitle and Try(w.GetArrowTitle, w)) or Text(w.arrowtitle) or Text(w.title)
  p.kind, p.quest = goal and KINDS[goal.action] or "go", goal and Num(goal.questid)
  return p
end

-- The guides open in its tabs.
local function Tabs()
  local tabs = Table(Z().Tabs)
  local out = {}
  for _, tab in ipairs(tabs and Table(tabs.Pool) or {}) do
    if type(tab) == "table" and Table(tab.guide) and type(tab.guide.title) == "string" and tab.ActivateGuide then out[#out + 1] = tab end
  end
  return out
end

ns.GuideSource({
  name = "Zygor",
  present = function() return Z() ~= nil end,
  version = function()
    local get = C_AddOns and C_AddOns.GetAddOnMetadata or GetAddOnMetadata
    for _, folder in ipairs({ "ZygorGuidesViewerForever", "ZygorGuidesViewer", "ZygorGuidesViewerClassic" }) do
      local v = Text(Try(get, folder, "Version"))
      if v then return v end
    end
  end,
  missing = function()
    local out = {}
    -- With no guide open, or one not read yet, there is nothing to look at: none, not a Zygor that changed.
    local g = Table(Z().CurrentGuide)
    if not g or not Ready(g) then return out end
    if type(g.title) ~= "string" then out[#out + 1] = "CurrentGuide.title" end
    if not Table(g.steps) then out[#out + 1] = "CurrentGuide.steps" end
    if not Num(Z().CurrentStepNum) then out[#out + 1] = "CurrentStepNum" end
    local s = Table(g.steps) and g.steps[1]
    if s ~= nil and not (type(s) == "table" and Table(s.goals)) then out[#out + 1] = "CurrentGuide.steps[].goals" end
    local goal = type(s) == "table" and Table(s.goals) and s.goals[1]
    if goal and type(goal.GetText) ~= "function" then out[#out + 1] = "CurrentGuide.steps[].goals[].GetText" end
    return out
  end,
  watch = function(changed)
    local z = Z()
    local function guide() changed("guide") end
    local function live() changed("live") end
    if type(z.AddMessageHandler) == "function" then
      for _, m in ipairs({ "GUIDE_CHANGED", "ZGV_GUIDE_LOADED", "ZGV_INITIAL_GUIDE_LOADED" }) do Try(z.AddMessageHandler, z, m, guide) end
      for _, m in ipairs({ "ZGV_STEP_CHANGED", "ZGV_GOAL_PROGRESS", "ZGV_GOAL_COMPLETED", "ZGV_GOAL_UNCOMPLETED" }) do Try(z.AddMessageHandler, z, m, live) end
    end
    -- Whatever its messages say, the guide open and the step on are looked at twice a second.
    local open, count, cur, at = nil, nil, nil, 0
    CreateFrame("Frame"):SetScript("OnUpdate", function()
      local now = GetTime()
      if now < at then return end
      at = now + 0.5
      local g = Try(Guide)
      local n, c = g and #g.steps, Z().CurrentStepNum
      if g ~= open or n ~= count or (g and c ~= cur and not Given(c)) then guide() end
      if c ~= cur then live() end
      open, count, cur = g, n, c
    end)
  end,
  guide = function()
    local g = Guide()
    if not g then return nil end
    given = Shown(g)
    return { id = g.title, title = Title(g), group = Group(g), steps = given }
  end,
  step = function(i)
    local s = Guide().steps[i]
    local title, lines = Read(s, i)
    return { n = i, title = title, lines = lines, place = At(s) }
  end,
  live = function()
    local g = Guide()
    if not g then return nil end
    local on, sticky = Num(Z().CurrentStepNum), Stickies()
    local st, ln, ahead = {}, {}, 0
    for k, i in ipairs(given) do
      local state = i == on and "current" or (sticky[i] or not on or i > on) and "next" or "done"
      st[k] = state
      -- The current step and the three after it still to do: their lines as they stand.
      if state == "current" or (on and i > on and ahead < 3) then
        if state == "next" then ahead = ahead + 1 end
        local _, lines = Read(g.steps[i], i)
        local now = {}
        for j, l in ipairs(lines) do now[j] = { done = l.done, progress = l.progress } end
        ln[i] = now
      end
    end
    return { current = on, states = st, lines = ln, target = Target() }
  end,
  guides = function()
    local out, seen = {}, {}
    for _, tab in ipairs(Tabs()) do
      local g = tab.guide
      if not seen[g.title] then
        seen[g.title] = true
        out[#out + 1] = { id = g.title, title = Title(g), group = Group(g) }
      end
    end
    return out
  end,
  can = function(c)
    local z = Z()
    if c == "guide" then return #Tabs() > 0 end
    local name = ({ prev = "PreviousStep", ["next"] = "SkipStep", ["goto"] = "FocusStep" })[c]
    return name ~= nil and type(z[name]) == "function"
  end,
  -- No skip: Zygor's Next is its SkipStep. The last word of the two calls says that a player asked, as its own buttons do.
  commands = {
    prev = function() return Z():PreviousStep(false, true) end,
    next = function() return Z():SkipStep(false, false, true) end,
    ["goto"] = function(n) return Z():FocusStep(n) end,
    guide = function(id)
      for _, tab in ipairs(Tabs()) do
        if tab.guide.title == id then return tab:ActivateGuide("twinmap") end
      end
    end,
  },
})
