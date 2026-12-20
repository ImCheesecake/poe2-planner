-- What PoB2 finds in LuaJIT and plain Lua 5.2 doesn't have. host.c brings the bit library.
jit = { opt = { start = function() end }, version = "Lua 5.2" }
package.loaded.bit, package.loaded.jit = bit, jit

-- PoB2 uses lua-utf8 for text boxes, which nobody sees here, and to put separators in numbers, which are plain characters.
package.loaded["lua-utf8"] = setmetatable({}, { __index = string })

-- The scripts answer by printing a line that starts with this. Everything else is what PoB2 tells its own console.
local ANSWER, loud = "@@ANSWER ", os.getenv("POE2_LOUD")
function print(text)
	if type(text) == "string" and text:sub(1, #ANSWER) == ANSWER then giveAnswer(text:sub(#ANSWER + 1))
	elseif loud then io.stderr:write(tostring(text), "\n") end
end

-- Reading the next question waits in the page, not in here.
local page = {}
function page:lines()
	return function() return coroutine.yield() end
end
io.stdin = page

-- Gives the page a turn ten times a second, and says whether it wants the question that is running to stop.
local turn = 0
function pageStops()
	if os.clock() - turn < 0.1 then return false end
	local said = coroutine.yield()
	turn = os.clock()
	return said == "stop"
end
