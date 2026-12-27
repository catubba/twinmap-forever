-- What the character is on, in and seen in, for the app to show it on its 3D view: it goes with the position (Strip.lua),
-- as these change at once with it, and what is worn as the game shows it goes with the sheet (Sheet.lua). Which move it
-- makes the app tells by itself, from the position: the game hides the speed in a fight. Measured in the game, build
-- 1.60.1.71619: the journal of mounts is told in a fight too, and takes 1 ms to go through; the auras are not.
local _, ns = ...
local Try, Num = ns.Try, ns.Num

local AGAIN = 1    -- seconds after which a mount the journal did not tell is looked for again
local LOADS = 0.6  -- seconds a model of the character takes to be there
local TRIES = 3    -- times a model that tells nothing is asked again

-- The look of the mount in use, a row of the game's CreatureDisplayInfo: of all the mounts of the journal, the one that is active.
local function Active()
  local journal = C_MountJournal
  local ids = journal and Try(journal.GetMountIDs)
  for _, id in ipairs(type(ids) == "table" and ids or {}) do
    local _, _, _, active = Try(journal.GetMountInfoByID, id)
    if not ns.IsSecret(active) and active == true then return Num((Try(journal.GetMountInfoExtraByID, id))) end
  end
end

local ride, rideAt -- the look, and when it is to be looked for again

-- A model of the character out of sight, of the kind asked for: made the first time it is needed.
local function Hidden(kind)
  local made = Try(CreateFrame, kind, nil, UIParent)
  if not made then return end
  Try(made.SetSize, made, 1, 1)
  Try(made.SetPoint, made, "TOPLEFT", UIParent, "BOTTOMRIGHT", 10, -10)
  Try(made.Show, made)
  return made
end

-- The form: the game's number of it, and what the game shows of it, as its number alone does not tell the look of every
-- people's. { id } at once, then { id, look, file }, 0 for what the game does not tell. The stances have no look of their own.
local STANCES = { [17] = true, [18] = true, [19] = true, [28] = true, [30] = true }
local form, formDue, formTries, body

local function Form(now)
  local id = Num(Try(GetShapeshiftFormID))
  if not id or STANCES[id] then form = nil return end
  if not form or form[1] ~= id then
    form, formDue, formTries = { id }, now + LOADS, 1
    body = body or Hidden("PlayerModel")
    if body then Try(body.SetUnit, body, "player") end
  elseif formDue and now >= formDue then
    local look, file = body and Num(Try(body.GetDisplayInfo, body)) or 0, body and Num(Try(body.GetModelFileID, body)) or 0
    if look == 0 and file == 0 and formTries < TRIES then
      formDue, formTries = now + LOADS, formTries + 1
    else
      form, formDue = { id, look, file }, nil
    end
  end
  return form
end

-- Adds to the position: swim, taxi, ride, form.
function ns.Going(out)
  local now = GetTime()
  if Try(IsSwimming, "player") == true then out.swim = true end
  if Try(UnitOnTaxi, "player") == true then out.taxi = true end
  if out.mount then
    if not ride and now >= (rideAt or 0) then ride, rideAt = Active(), now + AGAIN end
    out.ride = ride
  else
    ride, rideAt = nil, nil
  end
  out.form = Form(now)
end

-- What the character is seen in: { { slot, item, look }, ... }, the look of each piece worn as the wardrobe has it (a row of
-- the game's ItemModifiedAppearance), beside the item it is of. nil until the game has told it. Read again when what is worn
-- changes, and when the game says the character looks otherwise.
local dresser, shown, wornAs, shownDue, shownTries

local function Read(gear)
  local list, out = Try(dresser.GetItemTransmogInfoList, dresser), {}
  for _, piece in ipairs(type(list) == "table" and gear or {}) do
    local seen = list[piece[1]]
    local look = type(seen) == "table" and Num(seen.appearanceID) or 0
    if look > 0 then out[#out + 1] = { piece[1], piece[2], look } end
  end
  return #out > 0 and out or nil
end

function ns.Shown(gear)
  local now, as = GetTime(), {}
  for i, piece in ipairs(gear) do as[i] = piece[1] .. ":" .. piece[2] end
  as = table.concat(as, " ")
  if as ~= wornAs then wornAs, shownDue, shownTries = as, now, 0 end
  if not shownDue or now < shownDue then return shown end
  if shownTries == 0 or shownTries % 2 == 0 then
    -- asked of the game, and read once the model is there
    dresser = dresser or Hidden("DressUpModel")
    if not dresser then shownDue = nil return shown end
    Try(dresser.SetUnit, dresser, "player")
    shownDue, shownTries = now + LOADS, shownTries + 1
    return shown
  end
  local read = Read(gear)
  shownTries = shownTries + 1
  if read then
    shown, shownDue = read, nil
  elseif shownTries >= 2 * TRIES then
    shownDue = nil -- one that is told nothing keeps what it was seen in; the app goes by the items where they are others
  else
    shownDue = now + AGAIN
  end
  return shown
end

local frame = CreateFrame("Frame")
for _, event in ipairs({ "PLAYER_MOUNT_DISPLAY_CHANGED", "UNIT_MODEL_CHANGED" }) do pcall(frame.RegisterEvent, frame, event) end
frame:SetScript("OnEvent", function(_, event, unit)
  if event == "PLAYER_MOUNT_DISPLAY_CHANGED" then
    ride, rideAt = nil, nil -- from one mount to another without getting off
  elseif not ns.IsSecret(unit) and unit == "player" and wornAs then
    shownDue, shownTries = GetTime() + AGAIN, 0
  end
end)
